# Segurança — revisão e regras

Revisão feita na consolidação de 08/12/2026 sobre o código deste repositório e sobre o plugin `wordpress/mu-plugins/insonia-loja.php` rodando em um WordPress + WooCommerce **locais de teste**. **Não houve auditoria independente nem teste de intrusão**; a revisão abaixo não substitui isso antes da operação comercial.

## 1. Regras (valem para qualquer mudança futura)

1. **Preço, estoque, frete, totais, abertura da venda e pedidos são decididos no servidor** (WooCommerce). O navegador só exibe.
2. **Nenhum segredo** em repositório, frontend, HTML ou JavaScript: chaves de gateway, de transportadora, SMTP, tokens e senhas ficam no `wp-config.php`/painel da loja. `loja-config.js` e `firebase-config.js` são públicos por natureza.
3. **Nenhum dado de cartão** passa ou é guardado pelo site ou pelo plugin. Pagamento só no gateway, em sandbox até a liberação.
4. **HTTPS obrigatório** na loja e na API. O site recusa `apiBase` em `http` (exceto `localhost`/`127.0.0.1`, para testes).
5. **Falha segura:** sem resposta válida da loja, nada é liberado (“aberta” nunca aparece por engano).
6. Mensagens de erro de conta **não revelam** se um e-mail existe.
7. Ambientes de homologação e produção **não compartilham** loja, banco, chaves nem webhooks.

## 2. Verificado

| Controle | Onde | Como foi verificado |
| --- | --- | --- |
| Compra bloqueada no servidor fora do estado `open` | `comprar_permitido`, `validar_carrinho`, `validar_checkout` | WooCommerce local real: antes da data e com a chave desligada, `add-item` retorna 400 |
| Preço vem do servidor | WooCommerce | Real local: enviar `price:1` não altera o total (R$ 200,00) |
| Limite de estoque | WooCommerce | Real local: 50 > 5 recusado; após 1 venda, pedir 5 recusado, pedir 4 aceito |
| Pedido duplicado por envio simultâneo | trava atômica por carrinho | Real local: dois POSTs simultâneos → 200 e 409, um pedido (antes da trava foram criados dois; o teste achou e a correção foi validada) |
| CORS só para origens configuradas | `cors()` | Real local, no navegador: origem autorizada lê a API; outra é bloqueada |
| Links vindos da API só da mesma origem | `loja.js` (`safeLink`) | Teste simulado com resposta adulterada (link externo ignorado) |
| Consulta de frete: CEP validado, produto validado, limite de 20/min | `/frete` | Real local: 400, 404 e 429 |
| Confirmação de página de pedido exige a chave do pedido | WooCommerce | Real local: sem a chave, nenhum dado do pedido aparece |
| Cliente logado não vê pedido de outra pessoa | WooCommerce | Real local, no navegador |
| Cadastro: nome completo, senha ≥ 8, confirmação igual | `validar_cadastro` | Real local, no navegador |
| Token de e-mail: aleatório, só o hash (HMAC) fica salvo, vale 2 dias e uma vez; adulterado é recusado; reenvio a cada 2 min | `tratar_confirmacao` | Real local, no navegador (e-mail capturado, não enviado) |
| Recuperação de senha com a mesma resposta para e-mail existente ou não | `recuperar_senha_neutro` | Real local, no navegador |
| Sem injeção de HTML por dados da API | `frete.js` escapa rótulos, preços e prazos; conta/banners usam textos fixos | Revisão de código dos pontos `innerHTML` |
| Sem segredos no repositório | — | Busca por chaves, tokens e `.env` em todos os arquivos: nada encontrado (`firebase-config.js` está vazio) |
| Sem rastreadores nem cookies próprios no site | Política de Privacidade | Código inspecionado (único recurso externo carregado em páginas: nenhum; Instagram são links) |
| `rel="noopener noreferrer"` e `target="_blank"` em links externos | HTML/JS | Revisão de código |
| Sem armazenamento de credenciais no navegador (`conta.js`) | `conta.js` | Teste no navegador: `localStorage`, `sessionStorage` e cookies sem dados de conta |

## 3. Limitações e riscos conhecidos (não resolvidos aqui)

- **Plugin é minuta 0.1.0:** precisa de revisão por desenvolvedor WordPress e de testes de regressão a cada atualização do WooCommerce. Foi testado com WooCommerce 11.3.1 e WordPress 7.2 em **PHP WebAssembly com SQLite** (Playground), **não** com MySQL/MariaDB nem com servidor web real; a trava de checkout usa `INSERT IGNORE` na tabela `options`, validada só nesse ambiente.
- **Limite de requisições por IP** usa o endereço visto pelo PHP. Atrás de proxy/CDN, configure o servidor para repassar o IP real, senão todos parecerão o mesmo IP.
- **Cookies não atravessam domínios:** por isso compra, carrinho e conta acontecem no domínio da loja. Não tente compartilhar sessão entre o GitHub Pages e a loja.
- **Pagamento real, webhooks, 3-D Secure, Pix expirado e reembolso** não foram testados (sem conta de provedor).
- **Entrega real de e-mail** (SPF/DKIM) não foi testada.
- **Sem WAF, CAPTCHA ou proteção contra força bruta de login** além do que o WooCommerce/hospedagem oferecem: considerar um plugin de segurança e limite de tentativas de login.
- **GitHub Pages não permite cabeçalhos HTTP próprios:** não há `Content-Security-Policy`, `X-Frame-Options` nem `Referrer-Policy` por cabeçalho. Em hospedagem com controle de cabeçalhos, adicionar CSP restritiva (`default-src 'self'`; `connect-src` só para a loja), `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin` e HSTS.
- O link de confirmação de e-mail muda estado por GET (padrão do mercado) e traz o token na URL; ele é de uso único e expira, mas deve ser enviado só por e-mail de domínio autenticado.
- **LGPD:** as páginas legais são minutas; retenção, encarregado e prestadores estão pendentes de definição da Editora (`docs/PENDENCIAS-ELENA.md`).

## 4. Antes de abrir a venda

Revisar este documento com a loja de homologação pronta, executar o checklist de `docs/CONFIGURACAO-EXTERNA.md` (item 8), contratar ou fazer uma revisão de segurança independente do plugin e da configuração do WordPress, e registrar o resultado em `docs/TESTES.md`.
