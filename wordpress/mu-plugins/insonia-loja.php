<?php
/**
 * Plugin Name: Insônia — Loja (pré-venda, estado público, frete e cadastro)
 * Description: Camada fina sobre o WooCommerce para a Editora Insônia: (1) estado público e verdadeiro da loja
 *              (GET /wp-json/insonia/v1/loja), (2) bloqueio, no servidor, de carrinho e checkout dos produtos em
 *              pré-venda antes da abertura e enquanto a operação não estiver configurada, (3) consulta de frete
 *              feita pelos métodos de entrega reais do WooCommerce (GET /wp-json/insonia/v1/frete),
 *              (4) cadastro de cliente com nome e confirmação de senha, confirmação de e-mail e recuperação de senha
 *              sem revelar se o e-mail existe.
 * Version:     0.1.0 (minuta técnica: validada só em ambiente local de teste; ver docs/TESTES.md)
 * Requires PHP: 7.4
 *
 * Instalação: copie este arquivo para wp-content/mu-plugins/ (must-use). Nenhum dado de pagamento passa por aqui.
 *
 * Configuração (wp-config.php, por ambiente: homologação e produção NUNCA compartilham valores):
 *   define( 'INSONIA_LOJA_ABERTURA', '2026-12-10T10:00:00-03:00' ); // início da pré-venda (ISO 8601 com fuso)
 *   define( 'INSONIA_LOJA_VENDAS_LIBERADAS', false );               // chave manual: só true depois da validação do checkout
 *   define( 'INSONIA_LOJA_ORIGENS', array( 'https://www.exemplo.com.br' ) ); // sites autorizados a consultar a API (CORS); aceita também texto separado por vírgulas
 *   define( 'INSONIA_LOJA_CATEGORIA', 'pre-venda' );                // slug da categoria dos produtos em pré-venda
 *   define( 'INSONIA_LOJA_EXIGIR_EMAIL_CONFIRMADO', false );        // true: o checkout exige e-mail confirmado
 *   define( 'INSONIA_LOJA_SITE', 'https://www.exemplo.com.br' );    // site institucional (links das políticas)
 */

defined( 'ABSPATH' ) || exit;

final class Insonia_Loja {

	const META_VERIFICADO = 'insonia_email_verificado'; // '1' confirmado, '0' pendente, ausente = conta anterior ao plugin
	const META_HASH       = 'insonia_verificacao_hash';
	const META_EXPIRA     = 'insonia_verificacao_expira';

	/** @var array|null Cache do estado dentro da requisição. */
	private static $estado = null;

	/**
	 * Registra todos os ganchos do plugin. Os grupos abaixo são independentes: bloqueio de venda, trava de checkout,
	 * cadastro, confirmação de e-mail e recuperação de senha. Para desligar um grupo, comente apenas as linhas dele.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'rotas' ) );
		add_action( 'rest_api_init', array( __CLASS__, 'cors' ), 20 );

		// Bloqueio no servidor: independe do relógio e do código do navegador.
		add_filter( 'woocommerce_is_purchasable', array( __CLASS__, 'comprar_permitido' ), 20, 2 );
		add_action( 'woocommerce_check_cart_items', array( __CLASS__, 'validar_carrinho' ) );
		add_action( 'woocommerce_after_checkout_validation', array( __CLASS__, 'validar_checkout' ), 10, 2 );

		// Idempotência: dois envios simultâneos do mesmo checkout não podem gerar dois pedidos (duplo clique, retentativa de rede).
		add_filter( 'rest_pre_dispatch', array( __CLASS__, 'travar_checkout_rest' ), 5, 3 );
		add_action( 'woocommerce_checkout_process', array( __CLASS__, 'travar_checkout_classico' ), 1 );

		// Cadastro: a senha é escolhida pelo cliente (nunca enviada por e-mail).
		add_filter( 'pre_option_woocommerce_registration_generate_password', static function () { return 'no'; } );
		add_action( 'woocommerce_register_form_start', array( __CLASS__, 'campo_nome' ) );
		add_action( 'woocommerce_register_form', array( __CLASS__, 'campos_senha_e_aviso' ) );
		add_filter( 'woocommerce_process_registration_errors', array( __CLASS__, 'validar_cadastro' ), 10, 4 );
		add_action( 'woocommerce_created_customer', array( __CLASS__, 'pos_cadastro' ), 10, 1 );

		// Confirmação de e-mail.
		add_action( 'template_redirect', array( __CLASS__, 'tratar_confirmacao' ) );
		add_action( 'woocommerce_account_dashboard', array( __CLASS__, 'painel_confirmacao' ) );
		add_action( 'init', array( __CLASS__, 'tratar_reenvio' ) );

		// Recuperação de senha: a mesma resposta exista ou não a conta.
		add_action( 'lostpassword_post', array( __CLASS__, 'recuperar_senha_neutro' ), 5, 2 );
	}

	/* ------------------------------------------------------------------ configuração */

	/**
	 * Lê uma constante de configuração do wp-config.php (valores por ambiente; nunca guarde segredos neste arquivo).
	 *
	 * @param string $nome   Nome da constante (ex.: INSONIA_LOJA_ABERTURA).
	 * @param mixed  $padrao Valor usado quando a constante não existe.
	 * @return mixed
	 */
	private static function cfg( $nome, $padrao ) {
		return defined( $nome ) ? constant( $nome ) : $padrao;
	}

	/**
	 * Momento de abertura da pré-venda como timestamp UNIX. Deve coincidir com `preSale.opensAt` em catalog.js
	 * (10/12/2026 10h de Brasília); o site usa a data do servidor quando conectado.
	 *
	 * @return int|null Null se a data for inválida: nesse caso a loja permanece fechada (falha segura).
	 */
	private static function abertura_ts() {
		$ts = strtotime( (string) self::cfg( 'INSONIA_LOJA_ABERTURA', '2026-12-10T10:00:00-03:00' ) );
		return $ts ? (int) $ts : null; // data inválida: a loja permanece fechada (falha segura)
	}

	/**
	 * Slug da categoria WooCommerce que identifica os produtos em pré-venda (os únicos sujeitos ao bloqueio).
	 *
	 * @return string
	 */
	private static function categoria() {
		return (string) self::cfg( 'INSONIA_LOJA_CATEGORIA', 'pre-venda' );
	}

	/**
	 * Indica se o produto pertence à categoria de pré-venda. Variações herdam a categoria do produto pai.
	 *
	 * @param WC_Product|int $produto Produto ou ID.
	 * @return bool
	 */
	private static function em_pre_venda( $produto ) {
		$id = $produto instanceof WC_Product ? ( $produto->get_parent_id() ?: $produto->get_id() ) : (int) $produto;
		return $id && has_term( self::categoria(), 'product_cat', $id );
	}

	/* ------------------------------------------------------------------ estado da loja */

	/**
	 * Estado da loja, calculado uma única vez por requisição. É a ÚNICA fonte de verdade da abertura:
	 * alimenta a API pública (site), o bloqueio de carrinho/checkout e a trava de compra.
	 *
	 * A venda só abre quando TODAS as condições valem: a data chegou (relógio do servidor), a chave manual
	 * INSONIA_LOJA_VENDAS_LIBERADAS foi ligada, existe meio de pagamento ativo e existe método de entrega ativo.
	 * Qualquer falha mantém a loja fechada. Fases: 'scheduled' (antes da data), 'open', 'unavailable'
	 * (data chegou, mas a operação não está pronta; nunca "aberta").
	 *
	 * @return array{agora:int,abertura:?int,chegou:bool,situacao:string,aberta:bool,entrega:bool,motivos:string[]}
	 *         `motivos` lista por que a loja está fechada; só administradores a veem na API (diagnostics).
	 */
	public static function estado() {
		if ( null !== self::$estado ) {
			return self::$estado;
		}
		$abertura  = self::abertura_ts();
		$agora     = time();
		$chegou    = null !== $abertura && $agora >= $abertura;
		$liberada  = (bool) self::cfg( 'INSONIA_LOJA_VENDAS_LIBERADAS', false );
		$pagamento = self::tem_pagamento();
		$entrega   = self::tem_entrega();

		$motivos = array();
		if ( null === $abertura ) { $motivos[] = 'abertura_invalida'; }
		elseif ( ! $chegou ) { $motivos[] = 'antes_da_abertura'; }
		if ( ! $liberada ) { $motivos[] = 'chave_manual_desligada'; }
		if ( ! $pagamento ) { $motivos[] = 'sem_meio_de_pagamento'; }
		if ( ! $entrega ) { $motivos[] = 'sem_metodo_de_entrega'; }

		if ( $chegou && ! $motivos ) {
			$situacao = 'open';
		} elseif ( ! $chegou && null !== $abertura ) {
			$situacao = 'scheduled';
		} else {
			$situacao = 'unavailable';
		}
		// Chegou a data mas a operação não está pronta: indisponível (nunca "aberta").
		if ( $chegou && $motivos ) {
			$situacao = 'unavailable';
		}

		self::$estado = array(
			'agora'     => $agora,
			'abertura'  => $abertura,
			'chegou'    => $chegou,
			'situacao'  => $situacao,
			'aberta'    => 'open' === $situacao,
			'entrega'   => $entrega,
			'motivos'   => $motivos,
		);
		return self::$estado;
	}

	/**
	 * Há ao menos um meio de pagamento habilitado no WooCommerce? Sem isso a loja não abre.
	 * Dependência externa: o gateway (Pix/cartão) precisa ser instalado e configurado em sandbox, depois em produção.
	 *
	 * @return bool
	 */
	private static function tem_pagamento() {
		if ( ! function_exists( 'WC' ) || ! WC()->payment_gateways() ) {
			return false;
		}
		foreach ( WC()->payment_gateways()->payment_gateways() as $gateway ) {
			if ( 'yes' === $gateway->enabled ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Há ao menos um método de entrega habilitado em alguma zona (inclusive "resto do mundo")? Sem isso a loja não abre.
	 * Dependência externa: método real (ex.: plugin do Melhor Envio) configurado pela editora.
	 *
	 * @return bool
	 */
	private static function tem_entrega() {
		if ( ! class_exists( 'WC_Shipping_Zones' ) ) {
			return false;
		}
		$zonas   = WC_Shipping_Zones::get_zones();
		$zonas[] = array( 'zone_id' => 0 ); // "resto do mundo"
		foreach ( $zonas as $z ) {
			$zona = new WC_Shipping_Zone( $z['zone_id'] );
			foreach ( $zona->get_shipping_methods( true ) as $metodo ) { // true: só os habilitados
				if ( 'yes' === $metodo->enabled ) {
					return true;
				}
			}
		}
		return false;
	}

	/* ------------------------------------------------------------------ bloqueio no servidor */

	/**
	 * Filtro `woocommerce_is_purchasable`: torna produtos de pré-venda não comprados enquanto a loja não estiver 'open'.
	 * É a barreira principal; vale para carrinho, API do carrinho e checkout, independentemente do navegador.
	 *
	 * @param bool                $permitido Valor atual.
	 * @param WC_Product|int      $produto   Produto avaliado.
	 * @return bool
	 */
	public static function comprar_permitido( $permitido, $produto ) {
		if ( $permitido && self::em_pre_venda( $produto ) && ! self::estado()['aberta'] ) {
			return false;
		}
		return $permitido;
	}

	/**
	 * Mensagem mostrada ao cliente quando a compra é recusada (data de abertura em horário de Brasília, quando conhecida).
	 *
	 * @return string
	 */
	private static function mensagem_fechada() {
		$e = self::estado();
		if ( 'scheduled' === $e['situacao'] && $e['abertura'] ) {
			return sprintf( 'A pré-venda ainda não abriu. As compras começam em %s (horário de Brasília).', wp_date( 'd/m/Y \à\s H\hi', $e['abertura'], new DateTimeZone( 'America/Sao_Paulo' ) ) );
		}
		return 'As compras de pré-venda não estão disponíveis neste momento. Tente novamente mais tarde.';
	}

	/**
	 * Ação `woocommerce_check_cart_items`: se o carrinho já contém item de pré-venda e a loja não está aberta
	 * (ex.: item adicionado antes de fechar), mostra erro e impede avançar.
	 *
	 * @return void
	 */
	public static function validar_carrinho() {
		if ( ! WC()->cart || self::estado()['aberta'] ) {
			return;
		}
		foreach ( WC()->cart->get_cart() as $item ) {
			if ( self::em_pre_venda( $item['product_id'] ) ) {
				wc_add_notice( self::mensagem_fechada(), 'error' );
				return;
			}
		}
	}

	/**
	 * Ação `woocommerce_after_checkout_validation`: última barreira antes de criar o pedido. Recusa pré-venda fora do estado
	 * 'open' e, se INSONIA_LOJA_EXIGIR_EMAIL_CONFIRMADO estiver ligada, exige e-mail confirmado (deixe desligada até validar a entrega de e-mail).
	 *
	 * @param array     $dados Dados do checkout.
	 * @param WP_Error  $erros Erros acumulados (recebe a recusa).
	 * @return void
	 */
	public static function validar_checkout( $dados, $erros ) {
		if ( ! WC()->cart ) {
			return;
		}
		if ( ! self::estado()['aberta'] ) {
			foreach ( WC()->cart->get_cart() as $item ) {
				if ( self::em_pre_venda( $item['product_id'] ) ) {
					$erros->add( 'insonia_fechada', self::mensagem_fechada() );
					return;
				}
			}
		}
		if ( self::cfg( 'INSONIA_LOJA_EXIGIR_EMAIL_CONFIRMADO', false ) && is_user_logged_in() && ! self::verificado( get_current_user_id() ) ) {
			$erros->add( 'insonia_email', 'Confirme seu e-mail antes de finalizar o pedido. Reenvie o link em Minha conta.' );
		}
	}

	/* ------------------------------------------------------------------ trava de checkout (idempotência) */

	/**
	 * Identifica "o mesmo carrinho" para a trava, em ordem de preferência: Cart-Token (checkout em blocos), cookie de sessão
	 * do WooCommerce, usuário logado, IP. Atrás de proxy/CDN o IP pode ser o do proxy: configure o servidor para repassar o IP real.
	 *
	 * @return string
	 */
	private static function identidade_checkout() {
		if ( ! empty( $_SERVER['HTTP_CART_TOKEN'] ) ) {
			return 'ct:' . sanitize_text_field( wp_unslash( $_SERVER['HTTP_CART_TOKEN'] ) );
		}
		foreach ( $_COOKIE as $nome => $valor ) { // phpcs:ignore WordPress.Security.NonceVerification
			if ( 0 === strpos( (string) $nome, 'wp_woocommerce_session_' ) ) {
				return 'ck:' . sanitize_text_field( wp_unslash( (string) $valor ) );
			}
		}
		if ( is_user_logged_in() ) {
			return 'us:' . get_current_user_id();
		}
		return 'ip:' . ( isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : 'x' );
	}

	/**
	 * Trava atômica por carrinho contra PEDIDO DUPLICADO (duplo clique, nova tentativa de rede, duas abas). Sem ela, dois
	 * envios simultâneos criaram dois pedidos nos testes. `INSERT IGNORE` em wp_options tem chave única em option_name: só uma
	 * requisição "ganha". A trava é liberada ao fim da requisição (shutdown) e expira em 60 s se o processo cair.
	 * Não substitui a idempotência do gateway de pagamento.
	 *
	 * @return bool True se esta requisição obteve a trava; false se outra já está processando.
	 */
	private static function pegar_trava_checkout() {
		global $wpdb;
		$nome  = 'insonia_trava_' . md5( self::identidade_checkout() );
		$agora = time();
		$atual = $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s", $nome ) );
		if ( null !== $atual && $agora - (int) $atual > 60 ) {
			$wpdb->delete( $wpdb->options, array( 'option_name' => $nome ) );
		}
		$ganhou = $wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, %s, 'no')", $nome, (string) $agora ) );
		if ( ! $ganhou ) {
			return false;
		}
		register_shutdown_function( static function () use ( $nome ) {
			global $wpdb;
			$wpdb->delete( $wpdb->options, array( 'option_name' => $nome ) );
		} );
		return true;
	}

	/**
	 * Filtro `rest_pre_dispatch`: aplica a trava ao POST /wc/store/v1/checkout (checkout em blocos). O segundo envio recebe 409.
	 *
	 * @param mixed           $resultado Resultado anterior (null = seguir).
	 * @param WP_REST_Server  $servidor  Servidor REST.
	 * @param WP_REST_Request $req       Requisição.
	 * @return mixed|WP_Error
	 */
	public static function travar_checkout_rest( $resultado, $servidor, $req ) {
		if ( null === $resultado && 'POST' === $req->get_method() && '/wc/store/v1/checkout' === rtrim( $req->get_route(), '/' ) && ! self::pegar_trava_checkout() ) {
			return new WP_Error( 'insonia_checkout_em_andamento', 'Seu pedido já está sendo processado. Aguarde alguns segundos e confira em Minha conta antes de tentar de novo.', array( 'status' => 409 ) );
		}
		return $resultado;
	}

	/**
	 * Ação `woocommerce_checkout_process`: mesma trava para o checkout clássico (shortcode); o segundo envio vira aviso de erro.
	 *
	 * @return void
	 */
	public static function travar_checkout_classico() {
		if ( ! self::pegar_trava_checkout() ) {
			wc_add_notice( 'Seu pedido já está sendo processado. Aguarde alguns segundos e confira em Minha conta antes de tentar de novo.', 'error' );
		}
	}

	/* ------------------------------------------------------------------ API pública */

	/**
	 * Registra a API pública (somente leitura, sem dados pessoais): GET /wp-json/insonia/v1/loja e /frete.
	 *
	 * @return void
	 */
	public static function rotas() {
		register_rest_route( 'insonia/v1', '/loja', array(
			'methods'             => 'GET',
			'callback'            => array( __CLASS__, 'api_loja' ),
			'permission_callback' => '__return_true',
		) );
		register_rest_route( 'insonia/v1', '/frete', array(
			'methods'             => 'GET',
			'callback'            => array( __CLASS__, 'api_frete' ),
			'permission_callback' => '__return_true',
			'args'                => array(
				'produto' => array( 'required' => true, 'sanitize_callback' => 'sanitize_title' ),
				'cep'     => array( 'required' => true, 'sanitize_callback' => 'sanitize_text_field' ),
				'qtd'     => array( 'default' => 1, 'sanitize_callback' => 'absint' ),
				'uf'      => array( 'default' => '', 'sanitize_callback' => 'sanitize_text_field' ),
			),
		) );
	}

	/**
	 * Marca a resposta como não armazenável. O site NÃO usa `cache: no-store` no fetch (isso geraria preflight CORS);
	 * o cabeçalho do servidor cumpre esse papel.
	 *
	 * @param WP_REST_Response $resposta Resposta.
	 * @return WP_REST_Response
	 */
	private static function sem_cache( $resposta ) {
		$resposta->header( 'Cache-Control', 'no-store, max-age=0' );
		return $resposta;
	}

	/**
	 * GET /insonia/v1/loja: estado público consumido por loja.js (fase, hora do servidor, links e produtos da pré-venda).
	 * `priceCents` serve só para exibição; o valor cobrado é sempre recalculado no pedido. Máximo de 50 produtos.
	 *
	 * @return WP_REST_Response
	 */
	public static function api_loja() {
		$e = self::estado();
		$produtos = array();
		$consulta = new WP_Query( array(
			'post_type'      => 'product',
			'post_status'    => 'publish',
			'posts_per_page' => 50,
			'fields'         => 'ids',
			'no_found_rows'  => true,
			'tax_query'      => array( array( 'taxonomy' => 'product_cat', 'field' => 'slug', 'terms' => self::categoria() ) ),
		) );
		foreach ( $consulta->posts as $id ) {
			$p = wc_get_product( $id );
			if ( ! $p ) { continue; }
			$preco = '' !== $p->get_price() ? (int) round( (float) $p->get_price() * 100 ) : null;
			$produtos[ $p->get_slug() ] = array(
				'id'          => $p->get_id(),
				'priceCents'  => $preco, // só para exibição; o valor cobrado é sempre o do pedido, calculado no servidor
				'inStock'     => $p->is_in_stock(),
				'purchasable' => $p->is_purchasable() && $p->is_in_stock(),
				'buyUrl'      => $p->is_purchasable() ? add_query_arg( 'add-to-cart', $p->get_id(), wc_get_cart_url() ) : null,
			);
		}
		$dados = array(
			'serverTime'  => gmdate( 'c', $e['agora'] ),
			'serverTimeMs' => $e['agora'] * 1000,
			'preSale'     => array(
				'opensAt' => $e['abertura'] ? gmdate( 'c', $e['abertura'] ) : null,
				'reached' => $e['chegou'],
			),
			'sales'       => array( 'state' => $e['situacao'], 'open' => $e['aberta'] ),
			'shipping'    => array( 'quote' => $e['entrega'] ),
			'links'       => array(
				'cart'     => wc_get_cart_url(),
				'checkout' => wc_get_checkout_url(),
				'account'  => wc_get_page_permalink( 'myaccount' ),
			),
			'products'    => (object) $produtos,
		);
		// Só quem administra a loja vê o motivo detalhado.
		if ( current_user_can( 'manage_woocommerce' ) ) {
			$dados['diagnostics'] = $e['motivos'];
		}
		return self::sem_cache( rest_ensure_response( $dados ) );
	}

	/**
	 * Limite simples de requisições por IP usando transients.
	 *
	 * @param string $chave  Nome do limite (separa contadores).
	 * @param int    $max    Máximo de chamadas na janela.
	 * @param int    $janela Janela em segundos.
	 * @return bool False quando o limite foi atingido.
	 */
	private static function limite( $chave, $max, $janela ) {
		$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : 'x';
		$k   = 'insonia_rl_' . $chave . '_' . md5( $ip );
		$n   = (int) get_transient( $k );
		if ( $n >= $max ) {
			return false;
		}
		set_transient( $k, $n + 1, $janela );
		return true;
	}

	/**
	 * GET /insonia/v1/frete?produto=&cep=&qtd=&uf=: cota o frete pelos métodos de entrega REAIS do WooCommerce montando um
	 * pacote fictício de um produto. Não calcula valores nem inventa prazo: `eta` só vem se o método informar (meta delivery_time etc.).
	 * Limites: 20 consultas/min por IP (429), CEP de 8 dígitos (400), produto publicado (404), quantidade 1–5.
	 * O frete final é sempre o do carrinho/checkout.
	 *
	 * @param WP_REST_Request $req Parâmetros validados em rotas().
	 * @return WP_REST_Response|WP_Error
	 */
	public static function api_frete( WP_REST_Request $req ) {
		if ( ! self::limite( 'frete', 20, MINUTE_IN_SECONDS ) ) {
			return new WP_Error( 'limite', 'Muitas consultas. Aguarde um minuto e tente de novo.', array( 'status' => 429 ) );
		}
		$cep = preg_replace( '/\D/', '', (string) $req['cep'] );
		if ( 8 !== strlen( $cep ) ) {
			return new WP_Error( 'cep_invalido', 'Informe um CEP com 8 números.', array( 'status' => 400 ) );
		}
		$post = get_page_by_path( (string) $req['produto'], OBJECT, 'product' );
		$prod = $post ? wc_get_product( $post->ID ) : null;
		if ( ! $prod || 'publish' !== $post->post_status ) {
			return new WP_Error( 'produto', 'Produto não encontrado.', array( 'status' => 404 ) );
		}
		$qtd = max( 1, min( 5, (int) $req['qtd'] ) );
		$uf  = strtoupper( preg_replace( '/[^A-Za-z]/', '', (string) $req['uf'] ) );
		$uf  = 2 === strlen( $uf ) ? $uf : '';

		if ( null === WC()->cart ) {
			wc_load_cart();
		}
		$preco = (float) $prod->get_price();
		$pacote = array(
			'contents'        => array( 'insonia' => array(
				'key' => 'insonia', 'product_id' => $prod->get_id(), 'variation_id' => 0, 'variation' => array(),
				'quantity' => $qtd, 'data' => $prod, 'data_hash' => wc_get_cart_item_data_hash( $prod ),
				'line_tax_data' => array( 'subtotal' => array(), 'total' => array() ),
				'line_subtotal' => $preco * $qtd, 'line_subtotal_tax' => 0, 'line_total' => $preco * $qtd, 'line_tax' => 0,
			) ),
			'contents_cost'   => $preco * $qtd,
			'applied_coupons' => array(),
			'user'            => array( 'ID' => get_current_user_id() ),
			'destination'     => array( 'country' => 'BR', 'state' => $uf, 'postcode' => $cep, 'city' => '', 'address' => '', 'address_1' => '', 'address_2' => '' ),
			'cart_subtotal'   => $preco * $qtd,
		);
		$calculado = WC_Shipping::instance()->calculate_shipping_for_package( $pacote );
		$opcoes    = array();
		foreach ( (array) ( $calculado['rates'] ?? array() ) as $taxa ) {
			$meta = $taxa->get_meta_data();
			$prazo = '';
			foreach ( array( 'delivery_time', '_delivery_time', 'delivery_days', 'prazo' ) as $k ) {
				if ( ! empty( $meta[ $k ] ) && is_scalar( $meta[ $k ] ) ) { $prazo = sanitize_text_field( (string) $meta[ $k ] ); break; }
			}
			$opcoes[] = array(
				'id'         => $taxa->get_id(),
				'label'      => wp_strip_all_tags( $taxa->get_label() ),
				'costCents'  => (int) round( (float) $taxa->get_cost() * 100 ),
				'eta'        => $prazo !== '' ? $prazo : null, // só quando o método de entrega informa o prazo
			);
		}
		$dados = array(
			'status'  => $opcoes ? 'ok' : 'sem_opcoes',
			'options' => $opcoes,
		);
		return self::sem_cache( rest_ensure_response( $dados ) );
	}

	/**
	 * CORS restrito. Substitui o padrão do WordPress (que aceita qualquer origem) por uma lista branca em
	 * INSONIA_LOJA_ORIGENS (array ou texto separado por vírgula). Origem fora da lista não recebe cabeçalhos CORS.
	 * Deve conter o domínio do SITE (GitHub Pages ou o domínio final), sem barra final.
	 *
	 * @return void
	 */
	public static function cors() {
		remove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );
		add_filter( 'rest_pre_serve_request', static function ( $servido ) {
			$origem  = isset( $_SERVER['HTTP_ORIGIN'] ) ? esc_url_raw( wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) : '';
			$origem  = rtrim( $origem, '/' );
			$lista   = self::cfg( 'INSONIA_LOJA_ORIGENS', array() );
			$lista   = is_string( $lista ) ? preg_split( '/[\s,]+/', $lista, -1, PREG_SPLIT_NO_EMPTY ) : (array) $lista;
			$aceitas = array_map( static function ( $o ) { return rtrim( (string) $o, '/' ); }, $lista );
			if ( $origem && in_array( $origem, $aceitas, true ) ) {
				header( 'Access-Control-Allow-Origin: ' . $origem );
				header( 'Access-Control-Allow-Methods: GET, POST, OPTIONS' );
				header( 'Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce, Nonce, Cart-Token' );
				header( 'Access-Control-Allow-Credentials: true' );
				header( 'Vary: Origin', false );
			}
			return $servido;
		} );
	}

	/* ------------------------------------------------------------------ cadastro */

	/**
	 * Campo "Nome completo" no cadastro de Minha conta (o WooCommerce só pede e-mail e senha).
	 *
	 * @return void
	 */
	public static function campo_nome() {
		$valor = isset( $_POST['insonia_nome'] ) ? sanitize_text_field( wp_unslash( $_POST['insonia_nome'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		echo '<p class="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">'
			. '<label for="insonia_nome">Nome completo&nbsp;<span class="required" aria-hidden="true">*</span></label>'
			. '<input type="text" class="woocommerce-Input woocommerce-Input--text input-text" name="insonia_nome" id="insonia_nome" autocomplete="name" required value="' . esc_attr( $valor ) . '" /></p>';
	}

	/**
	 * Campo "Confirme a senha" e aviso com links das políticas (hospedadas no site, via INSONIA_LOJA_SITE).
	 *
	 * @return void
	 */
	public static function campos_senha_e_aviso() {
		$site = rtrim( (string) self::cfg( 'INSONIA_LOJA_SITE', '' ), '/' );
		echo '<p class="woocommerce-form-row woocommerce-form-row--wide form-row form-row-wide">'
			. '<label for="insonia_senha2">Confirme a senha&nbsp;<span class="required" aria-hidden="true">*</span></label>'
			. '<input type="password" class="woocommerce-Input woocommerce-Input--text input-text" name="insonia_senha2" id="insonia_senha2" autocomplete="new-password" required /></p>';
		if ( $site ) {
			echo '<p class="woocommerce-privacy-policy-text">Ao criar sua conta, você declara que leu a '
				. '<a href="' . esc_url( $site . '/politica-de-privacidade.html' ) . '" target="_blank" rel="noopener">Política de Privacidade</a> e os '
				. '<a href="' . esc_url( $site . '/termos-de-uso.html' ) . '" target="_blank" rel="noopener">Termos de Uso</a>.</p>';
		}
	}

	/**
	 * Filtro `woocommerce_process_registration_errors`: valida nome (≥ 2 caracteres), senha (≥ 8) e confirmação, no servidor.
	 * O mesmo vale no navegador, mas só esta checagem é confiável. O nonce é verificado pelo WooCommerce antes.
	 *
	 * @param WP_Error $erros   Erros acumulados.
	 * @param string   $usuario Nome de usuário.
	 * @param string   $senha   Senha informada.
	 * @param string   $email   E-mail.
	 * @return WP_Error
	 */
	public static function validar_cadastro( $erros, $usuario, $senha, $email ) {
		// phpcs:disable WordPress.Security.NonceVerification -- o nonce do formulário é validado pelo WooCommerce antes deste filtro.
		$nome   = isset( $_POST['insonia_nome'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['insonia_nome'] ) ) ) : '';
		$senha2 = isset( $_POST['insonia_senha2'] ) ? (string) wp_unslash( $_POST['insonia_senha2'] ) : '';
		// phpcs:enable
		if ( mb_strlen( $nome ) < 2 ) {
			$erros->add( 'insonia_nome', 'Informe seu nome completo.' );
		}
		if ( strlen( (string) $senha ) < 8 ) {
			$erros->add( 'insonia_senha', 'A senha precisa ter pelo menos 8 caracteres.' );
		}
		if ( $senha2 !== (string) $senha ) {
			$erros->add( 'insonia_senha2', 'As senhas não coincidem.' );
		}
		return $erros;
	}

	/**
	 * Ação `woocommerce_created_customer`: grava nome/sobrenome, marca o e-mail como pendente ('0') e envia o link de confirmação.
	 *
	 * @param int $id ID do cliente criado.
	 * @return void
	 */
	public static function pos_cadastro( $id ) {
		// phpcs:ignore WordPress.Security.NonceVerification
		$nome = isset( $_POST['insonia_nome'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['insonia_nome'] ) ) ) : '';
		if ( $nome ) {
			$partes = preg_split( '/\s+/', $nome, 2 );
			wp_update_user( array( 'ID' => $id, 'display_name' => $nome, 'first_name' => $partes[0], 'last_name' => $partes[1] ?? '' ) );
			update_user_meta( $id, 'billing_first_name', $partes[0] );
			update_user_meta( $id, 'billing_last_name', $partes[1] ?? '' );
		}
		update_user_meta( $id, self::META_VERIFICADO, '0' );
		self::enviar_confirmacao( $id, true );
	}

	/* ------------------------------------------------------------------ confirmação de e-mail */

	/**
	 * E-mail do usuário confirmado? Contas anteriores ao plugin (sem a meta) contam como confirmadas, para não bloqueá-las.
	 *
	 * @param int $id ID do usuário.
	 * @return bool
	 */
	public static function verificado( $id ) {
		$v = get_user_meta( $id, self::META_VERIFICADO, true );
		return '0' !== $v; // ausente = conta anterior ao plugin (não bloqueia)
	}

	/**
	 * Gera o link de confirmação (token aleatório de 64 hex; só o HMAC-SHA256 fica no banco; vale 2 dias e uma vez) e o envia.
	 * Máximo de 1 envio a cada 2 minutos por conta. Dependência externa: a entrega real exige SMTP/serviço transacional com SPF/DKIM.
	 *
	 * @param int  $id             ID do usuário.
	 * @param bool $ignorar_limite True no primeiro envio, logo após o cadastro.
	 * @return true|string True enviado; 'aguarde' (limite); 'falha' (wp_mail falhou).
	 */
	public static function enviar_confirmacao( $id, $ignorar_limite = false ) {
		$usuario = get_userdata( $id );
		if ( ! $usuario ) {
			return false;
		}
		$chave = 'insonia_conf_' . (int) $id;
		if ( ! $ignorar_limite && get_transient( $chave ) ) {
			return 'aguarde';
		}
		set_transient( $chave, 1, 2 * MINUTE_IN_SECONDS );

		$token = bin2hex( random_bytes( 32 ) );
		update_user_meta( $id, self::META_HASH, hash_hmac( 'sha256', $token, wp_salt( 'auth' ) ) );
		update_user_meta( $id, self::META_EXPIRA, time() + 2 * DAY_IN_SECONDS );
		$link = add_query_arg( array( 'insonia_confirmar' => (int) $id, 't' => $token ), wc_get_page_permalink( 'myaccount' ) );

		$texto = "Olá, {$usuario->display_name}!\n\n"
			. "Para confirmar o seu e-mail na Editora Insônia, abra o link abaixo (ele vale por 2 dias):\n\n{$link}\n\n"
			. "Se você não criou uma conta, ignore esta mensagem.";
		$enviado = wp_mail( $usuario->user_email, 'Confirme seu e-mail — Editora Insônia', $texto );
		return $enviado ? true : 'falha';
	}

	/**
	 * Ação `template_redirect`: trata o link ?insonia_confirmar=ID&t=TOKEN. O token comparado em tempo constante é a
	 * autenticação (por isso não há nonce). Token inválido, expirado ou já usado mostra o mesmo erro; depois redireciona para Minha conta.
	 *
	 * @return void
	 */
	public static function tratar_confirmacao() {
		// phpcs:disable WordPress.Security.NonceVerification -- o token assinado (HMAC) é a autenticação deste link.
		if ( empty( $_GET['insonia_confirmar'] ) || empty( $_GET['t'] ) ) {
			return;
		}
		$id    = absint( $_GET['insonia_confirmar'] );
		$token = sanitize_text_field( wp_unslash( $_GET['t'] ) );
		// phpcs:enable
		$hash   = (string) get_user_meta( $id, self::META_HASH, true );
		$expira = (int) get_user_meta( $id, self::META_EXPIRA, true );
		$ok     = $hash && $expira >= time() && hash_equals( $hash, hash_hmac( 'sha256', $token, wp_salt( 'auth' ) ) );
		if ( $ok ) {
			update_user_meta( $id, self::META_VERIFICADO, '1' );
			delete_user_meta( $id, self::META_HASH );
			delete_user_meta( $id, self::META_EXPIRA );
			wc_add_notice( 'E-mail confirmado. Obrigado!', 'success' );
		} else {
			wc_add_notice( 'Este link de confirmação é inválido ou expirou. Entre na sua conta e peça um novo.', 'error' );
		}
		wp_safe_redirect( wc_get_page_permalink( 'myaccount' ) );
		exit;
	}

	/**
	 * Mostra em Minha conta se o e-mail está confirmado e, se não, o botão de reenvio (com nonce).
	 *
	 * @return void
	 */
	public static function painel_confirmacao() {
		$id = get_current_user_id();
		if ( ! $id ) { return; }
		if ( self::verificado( $id ) ) {
			echo '<p class="insonia-email-status">E-mail confirmado.</p>';
			return;
		}
		echo '<div class="woocommerce-info insonia-email-status"><p>Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada e o spam.</p>'
			. '<form method="post">' . wp_nonce_field( 'insonia_reenviar', '_insonia_nonce', true, false )
			. '<button type="submit" class="button" name="insonia_reenviar" value="1">Reenviar e-mail de confirmação</button></form></div>';
	}

	/**
	 * Ação `init`: processa o botão "Reenviar e-mail de confirmação" (exige login e nonce) e informa o resultado.
	 *
	 * @return void
	 */
	public static function tratar_reenvio() {
		if ( empty( $_POST['insonia_reenviar'] ) || ! is_user_logged_in() ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		if ( ! isset( $_POST['_insonia_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['_insonia_nonce'] ) ), 'insonia_reenviar' ) ) {
			return;
		}
		$res = self::enviar_confirmacao( get_current_user_id() );
		if ( true === $res ) {
			wc_add_notice( 'E-mail de confirmação reenviado. Verifique também o spam.', 'success' );
		} elseif ( 'aguarde' === $res ) {
			wc_add_notice( 'Aguarde dois minutos antes de pedir um novo e-mail.', 'notice' );
		} else {
			wc_add_notice( 'Não foi possível enviar o e-mail agora. Tente novamente mais tarde.', 'error' );
		}
	}

	/* ------------------------------------------------------------------ recuperação de senha */

	/**
	 * Ação `lostpassword_post`: evita enumeração de contas. Se o e-mail não existe, redireciona para a mesma tela
	 * "link enviado" da conta existente (o WooCommerce mostraria um erro). Nenhum e-mail é enviado nesse caso.
	 *
	 * @param WP_Error      $erros   Erros da requisição.
	 * @param WP_User|false $usuario Usuário encontrado ou false.
	 * @return void
	 */
	public static function recuperar_senha_neutro( $erros, $usuario ) {
		if ( $usuario || ! function_exists( 'wc_get_account_endpoint_url' ) || empty( $_POST['wc_reset_password'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		wp_safe_redirect( add_query_arg( 'reset-link-sent', 'true', wc_get_account_endpoint_url( 'lost-password' ) ) );
		exit;
	}
}

Insonia_Loja::init();
