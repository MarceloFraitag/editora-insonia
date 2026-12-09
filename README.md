# Editora Insônia

Prévia da loja da Editora Insônia, feita em HTML, CSS e JavaScript. A home abre com os banners oficiais da pré-venda de *Não Descanse em Paz*, de Júlia Lopes, seguidos da seção do próximo lançamento (com contagem regressiva) e da mensagem institucional sobre o banner estrelado oficial. O catálogo (hoje oculto) tem busca, filtros, favoritos, cartas de tarô interativas e uma sacola de demonstração.

## Para quem continua o projeto

Ordem de leitura: [docs/ARQUITETURA-COMERCIAL.md](docs/ARQUITETURA-COMERCIAL.md) (decisão e estados da loja) → [docs/CONFIGURACAO-EXTERNA.md](docs/CONFIGURACAO-EXTERNA.md) (o que falta fora do código) → [docs/PENDENCIAS-ELENA.md](docs/PENDENCIAS-ELENA.md) → [docs/SEGURANCA.md](docs/SEGURANCA.md) → [docs/TESTES.md](docs/TESTES.md). Os arquivos de código têm um comentário de abertura com regras e dependências; `wordpress/mu-plugins/insonia-loja.php` tem PHPDoc em todas as funções.

Pontos de configuração para produção (nada disso está ligado hoje):

| Onde | O quê |
| --- | --- |
| `loja-config.js` | `apiBase` da loja (vazio = loja não conectada; a venda nunca abre) |
| `wp-config.php` da loja | `INSONIA_LOJA_ABERTURA` (igual a `PRESALE_OPENS_AT` de `catalog.js`), `INSONIA_LOJA_VENDAS_LIBERADAS` (chave manual, começa `false`), `INSONIA_LOJA_ORIGENS`, `INSONIA_LOJA_SITE`, `INSONIA_LOJA_CATEGORIA`, `INSONIA_LOJA_EXIGIR_EMAIL_CONFIRMADO` |
| `catalog.js` | `INSOMNIA_FORNECEDOR` (dados da Editora), `INSOMNIA_SITE.url`, SKUs reais, fichas técnicas |
| WooCommerce | produtos com o mesmo slug do site, preço, estoque, peso/dimensões, gateway, método de entrega, e-mail transacional |
| HTML | remover `noindex`, revisar canonical e imagem de compartilhamento |

## Rodar localmente

O projeto roda sem instalar dependências ou gerar um build. Sirva a pasta por HTTP para que a revoada possa carregar o áudio. Na raiz, execute:

```sh
python -m http.server 8000
```

Abra [localhost:8000](http://localhost:8000).

## Onde editar

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Abertura, seção de lançamento, textos da editora e estrutura da página |
| `styles.css` | Layout, temas, responsividade e animações |
| `catalog.js` | Livros, sinopses, temas, preços e disponibilidade |
| `script.js` | Busca, filtros, cartas, favoritos, sacola e troca de tema |
| `olho.js` | Olho 3D da bolha de atendimento, que segue o ponteiro |
| `chat.js` | Chat de prévia aberto pelo olho, com respostas prontas |
| `corvos.js` | Revoada de corvos e som ao revelar uma carta |
| `cards.js` | Inclinação 3D das cartas e brilho dos cards |
| `menu.js` | Troca animada dos nomes do menu no hover |
| `produto.html`, `produto.js`, `produto.css` | Página individual de livro (template único) e seus estilos |
| `frete.js` | Seletor de frete por CEP: valida o CEP e mostra **só** as opções que a loja (WooCommerce) devolver; sem loja conectada, avisa que a consulta não está disponível |
| `loja-config.js`, `loja.js`, `loja-ui.js` | Camada da loja: endereço público da API (`apiBase`), estado verdadeiro da pré-venda (`scheduled`/`open`/`unavailable`, falha segura) e cabeçalho ligado à conta e ao carrinho da loja. Ver `docs/ARQUITETURA-COMERCIAL.md` |
| `wordpress/mu-plugins/insonia-loja.php` | Plugin da loja para o WordPress/WooCommerce (estado público, bloqueio de compra no servidor, frete, cadastro e confirmação de e-mail). **Não roda neste site**; é instalado na loja |
| `banners.js` | Banners da pré-venda: liberação do banner “Pré-venda aberta” só a partir de `preSale.opensAt`, carrossel por rolagem, setas e pontos |
| `faq.js` | Acordeão das perguntas frequentes (botões, `aria-expanded`, teclado) |
| `politicas.css`, `politicas.js`, `termos-de-uso.html`, `politica-de-entrega.html`, `politica-de-trocas-e-devolucoes.html`, `politica-de-pagamento.html`, `politica-de-privacidade.html` | As cinco páginas legais do rodapé (minutas provisórias completas; campos “a informar pela Editora” preenchidos por `INSOMNIA_FORNECEDOR`) |
| `conta.html`, `conta.js`, `conta.css` | Área do leitor: com a loja conectada, passagem para a conta do WooCommerce; sem loja, telas de acesso que avisam “não configurado” |
| `auth-firebase.js`, `firebase-config.js` | Camada **opcional e desligada** de autenticação (Firebase). Não faz parte da arquitetura definitiva; ver `docs/FIREBASE-AUTH.md` |
| `docs/` | Arquitetura comercial, configuração externa, pendências da Elena, fichas técnicas, segurança e testes |
| `countdown.js` | Contagem regressiva do lançamento. A data fica no `<time datetime>` da seção `#lancamento` em `index.html` |
| `autoras.js` | Seção de autoras recolhida, com abertura por botão, teclado e links internos |
| `efeitos.js` | Lanterna e brasas no banner, relógio da insônia, sinos e livro voando até a sacola |
| `assets/` | Artes de capa e cartas, logotipo, favicon em `brand/`, fontes locais em `fonts/`, `banners/` (banners 1830 × 575 em 3 larguras), `livros/` (capa oficial, tipografia e mockup do e-book de *Não Descanse em Paz*) e `fundos/` (fundo roxo institucional) |
| `originais/` | Arquivos originais enviados pela editora, sem edição (não são usados pelo site) |
| `CHANGELOG.md` | Histórico das versões |

Em `catalog.js`, use `description` para a chamada do card, `details` para a sinopse da ficha e `tropes` para os temas do livro. Os preços ficam em `priceCents`: `6990` equivale a R$ 69,90 e `null` exibe “Preço a confirmar”. Preserve o `id` de cada livro para manter a associação com favoritos e sacola.

O campo `artwork` escolhe as imagens da frente e do verso:

| Valor | Frente | Carta revelada |
|---|---|---|
| `game` | Capa de Gargoyle Game | A Lua |
| `love` | Verso do baralho | A Morte |
| `mystery` | Verso do baralho | O Enforcado |

Passe o mouse para revelar a carta. Clique, toque, Enter ou Espaço alternam o estado fixado. O recorte das margens das cartas fica em `.tarot-face.is-tarot img`.

A capa de Gargoyle Game em WebP de 720 px é reaproveitada pelo catálogo e pela ficha, e o JPG original permanece como alternativa. A prévia usa `noindex`; revise essa configuração e a URL de compartilhamento quando o domínio oficial for definido.

## Página de produto

Há um único template, `produto.html`, que serve todos os livros pelo endereço `produto.html?livro=slug` (por exemplo, `produto.html?livro=nao-descanse-em-paz`). A query string funciona em qualquer hospedagem estática, inclusive GitHub Pages, e o slug é o campo `slug` do livro em `catalog.js`. Slug inexistente ou ausente mostra a mensagem “Livro não encontrado”, com o breadcrumb e links para os livros do catálogo.

**Cadastrar um livro:** copie um item de `INSOMNIA_CATALOG` em `catalog.js` e preencha `id`, `slug`, `title`, `author`, `authorId` (chave de `INSOMNIA_AUTHORS`), `category` e `images` (lista de `{ src, width, height, alt }`; a primeira é a capa e, com mais de uma, aparecem miniaturas). Os demais campos são opcionais, e o que faltar aparece como “A confirmar”: `description` (chamada), `synopsis` (sinopse completa, parágrafos separados por linha em branco), `tropes`, `pages`, `size`, `launch`, `isbn`, `binding`, `language`, `priceCents`. `tone: { accent, glow }` dá detalhes de cor inspirados na capa. `listed: false` mantém o livro fora da grade do catálogo (como *Não Descanse em Paz*), mas com página própria. Para novas autoras, acrescente uma entrada em `INSOMNIA_AUTHORS`.

**Pré-venda:** `preSale: { opensAt, timeConfirmed }` é a única fonte da data. A página inicial e a página do produto usam o mesmo `countdown.js`, sem duplicar a lógica. O botão de compra só é um link ativo quando a **loja** confirma que a venda está aberta (`InsoniaLoja`); sem loja conectada, ou fora desse estado, o botão fica desabilitado e informa o motivo.

**Breadcrumb:** Início › Catálogo › título do livro, em `<nav aria-label>` com `aria-current="page"` no último item. Não há categorias nem rotas de categoria; quando existirem, basta incluir o nível no `<ol>`. **Dados estruturados:** BreadcrumbList e Book são emitidos somente depois de preencher `INSOMNIA_SITE.url` em `catalog.js` com o endereço definitivo, e nunca incluem preço, avaliação ou disponibilidade. **SEO:** título e descrição são definidos por JavaScript a partir do cadastro. Para indexação confiável, a versão WordPress deve gerar esses campos no servidor.

**Frete:** `InsoniaFrete.mount()` (`frete.js`) cria o campo de CEP (máscara 00000-000), o botão “Calcular” e a área de resultados; os estilos ficam na seção “Frete” de `produto.css`. Os valores **nunca** são calculados nem inventados no navegador: vêm de `GET /wp-json/insonia/v1/frete`, que consulta os métodos de entrega reais do WooCommerce (por exemplo, o plugin do Melhor Envio, quando for contratado e configurado). Sem loja conectada ou sem método de entrega, o componente só valida o CEP e avisa, com sinceridade, que a consulta não está disponível. O frete final é sempre o do carrinho/checkout da loja.

**Sacola e favoritos:** a página reutiliza `script.js` (cabeçalho, sacola, favoritos e tema). Os favoritos incluem livros fora da grade, e o atalho de favoritos do cabeçalho leva ao catálogo filtrado (`index.html?filtro=favoritos#catalogo`).

## Lançamento e contagem regressiva

A seção `#lancamento` usa a capa oficial `assets/livros/nao-descanse-em-paz-capa-1750.webp` (1750 × 2527 px) e uma versão de 900 px para telas menores, sempre sem recorte e com a proporção original. A data da contagem fica somente em `preSale.opensAt` de *Não Descanse em Paz* em `catalog.js` (formato ISO com fuso): 10/12/2026 às 10h de Brasília, horário confirmado. Ao terminar, o contador some e a mensagem definida em `FINISHED_MESSAGE`, no topo de `countdown.js`, ocupa o lugar. Nenhum valor negativo é exibido. A seção não tem link de compra próprio. Com a loja conectada, a contagem usa o **relógio do servidor da loja** (a diferença é medida a cada resposta); sem loja, usa o relógio do aparelho, só como informação.

## Banners da pré-venda

A faixa `#banners` (topo da home, `banners.js`) tem três artes de 1830 × 575 px, já com texto e botão: **Pré-venda de Não Descanse em Paz** (`produto.html?livro=nao-descanse-em-paz`), **Kit Gumiho** e **Kit Zumbi**. Cada arte é um único `<a>`; nada é sobreposto e a proporção nunca é cortada. Existem três larguras por arte (1830, 1200 e 800 px) em `assets/banners/`.

- O banner principal diz “Pré-venda aberta”: nasce com `hidden` e só aparece quando **duas coisas** são verdadeiras: chegou `preSale.opensAt` (10/12/2026, 10h, Brasília, a mesma data da contagem) **e** a loja confirmou, pelo servidor, que existe caminho de compra (`sales.state = open`). Sem loja conectada, sem resposta do servidor, sem data válida ou sem JavaScript, ele nunca aparece. O estado da loja é o mesmo para banner, contagem, FAQ, botão de compra e frete.
- Os banners dos kits aparecem sempre. Com mais de um banner liberado há setas, pontos e gesto de arrastar (rolagem com scroll-snap), sem troca automática.
- No celular a arte atual é mostrada inteira, em largura total (cerca de 390 × 123 px), então o texto embutido fica pequeno.

**Versão de celular (recomendada, ainda não enviada):**

| Item | Recomendação |
|---|---|
| Tamanho | **1200 × 900 px** (4:3); opcional 800 × 600 px |
| Área segura | 90% central: margem de 60 px nas laterais e 45 px em cima e embaixo (conteúdo e botão dentro de 1080 × 810 px). O navegador não corta a arte, mas o gesto de arrastar e as bordas arredondadas do aparelho “comem” as pontas |
| Texto | Corpo da chamada com **56 px ou mais** (≈ 18 px a 390 px de largura) e o botão com altura de pelo menos 120 px (≈ 40 px na tela) |
| Formato | WebP (qualidade ~85) e, se preciso, PNG; peso-alvo abaixo de 120 KB por arquivo |
| Como ligar | Trocar o `<img>` do banner por `<picture><source media="(max-width:640px)" srcset="assets/banners/nome-celular-1200.webp 1200w, assets/banners/nome-celular-800.webp 800w" sizes="100vw"><img …></picture>`. A regra `.banner-link picture img` em `styles.css` já ajusta a altura à proporção da arte de celular; sem `<picture>` nada muda |

## Artes dos cards (kits)

Os kits ainda usam a capa do livro. Para as artes próprias dos cards (Kit Gumiho e Kit Zumbi), medidas nos pontos em que a imagem aparece (galeria da página do produto: caixa de 540 × 714 px no desktop e 324 × 414 px a 360 px; “Outros livros”: caixa de 198 × 200 px; card do catálogo: 160 px de largura), sempre com a imagem inteira (sem recorte):

| Item | Recomendação |
|---|---|
| Tamanho | **1200 × 1500 px** (arquivo mestre) e, opcionalmente, 900 × 1125 px |
| Proporção | **4:5** (retrato) |
| Área segura | 90% central: margem de 60 px em cada lado (conteúdo importante dentro de 1080 × 1350 px). Evite texto menor que ~48 px na arte, pois o card “Outros livros” a exibe com ~156 px de largura |
| Formato | PNG com fundo transparente (a galeria põe um brilho na cor do kit atrás) ou JPG/WebP com fundo escuro (#170b1c); o site entrega em WebP |
| Versão para celular | Não precisa: um arquivo de 1200 px atende desktop e celular (3× a 400 px) |
| Cadastro | Trocar `images` do kit em `catalog.js`, com `src`, `srcset`, `width`, `height` e `alt` |

## Perguntas frequentes

A seção `#faq` (texto oficial fornecido pela editora) é um acordeão de botões (`faq.js`): `aria-expanded`/`aria-controls`, respostas como regiões, Enter e Espaço abrem e fecham, setas, Home e End movem o foco, e vários itens podem ficar abertos. As respostas fechadas ficam com `visibility:hidden`; sem JavaScript todas ficam visíveis. O ícone de mais/menos é um único SVG centralizado, igual ao das autoras.

## Seletor de opções de frete

`InsoniaFrete.renderOptions(alvo, opcoes, { onChange })` (em `frete.js`, estilos `.ship-*` em `produto.css`) desenha opções de entrega como botões de rádio nativos: círculo vazio quando não selecionada e círculo com bolinha quando selecionada, com foco visível e alvo de 56 px ou mais. A página do produto o usa para mostrar as opções devolvidas pela loja (`{ id, label, detail, price }`); **sem opções reais, nada é exibido** e nenhum valor ou transportadora é inventado.

## Rodapé e políticas

O grupo “Privacidade e Termos” liga às cinco páginas legais: Termos de Uso, Política de Entrega, de Trocas e Devoluções, de Pagamento e de Privacidade. Cada uma é uma **minuta provisória completa** (CDC, Decreto 7.962/2013 e LGPD como base), sem páginas vazias. Os dados do fornecedor (razão social, CNPJ, endereço, e-mail de atendimento, encarregado) e as decisões que só a Editora pode tomar aparecem como “a informar/definir pela Editora”; preencha `INSOMNIA_FORNECEDOR` em `catalog.js` e defina `politicasAprovadasEm` quando as políticas forem aprovadas (isso retira o aviso de minuta). Lista completa em `docs/PENDENCIAS-ELENA.md`. A Política de Privacidade descreve só o que o código do site faz hoje (sem rastreadores de terceiros); revise-a ao ligar analytics, pixels ou o gateway.

## CSS: chave solta corrigida

Havia uma `}` solta em `styles.css` (logo após o bloco `.launch`) que fazia o navegador descartar a regra seguinte (`main{background:var(--atmosphere),…}`), que nunca chegou a valer. A chave foi removida. A consequência visível é um **brilho muito discreto** no fundo da página, que passou a existir; foi revisado em claro e escuro e mantido. Se preferir o visual anterior, apague o gradiente `--atmosphere` dessa regra.

## Autoras

A seção `#autoras` começa recolhida. O acionamento “Conheça nossas autoras”, um título clicável (e os links internos para `#autora` ou `#autoras`) revela três cartões na ordem Júlia Lopes, Raissa Sodré e Sabine Vecchi, e “Recolher autoras”, o botão do fim do painel ou Escape os fecham. Cada cartão abre a própria biografia em um painel abaixo da grade (no celular, logo abaixo do cartão); só uma fica aberta por vez, e Escape fecha primeiro a biografia e depois a seção.

Cada autora é um bloco `.author-card` em `index.html`, com o botão do cartão e a biografia (`.author-bio`). Para atualizar:

- **Biografia:** fica em `INSOMNIA_AUTHORS`, em `catalog.js` (campo `bio`, uma lista de parágrafos), e é a única fonte: `autoras.js` preenche os painéis da página inicial e `produto.js` usa os mesmos textos na aba “Sobre a autora”. Para uma autora nova, cadastre a entrada e inclua um `<div class="author-bio-text" data-author-bio="chave">` no seu bloco.
- **Ícone:** os emblemas usam `<picture>` com WebP e PNG de reserva (`assets/autoras/`). A arte da Júlia é a ilustração da capa oficial de *Não Descanse em Paz* (sem o título); a da Raissa é a ilustração oficial dela. O quadro em arco recorta e enquadra a imagem (`--zoom`, `--ox`, `--oy` em `.author-emblem[data-author]`) e o layout não muda. O ícone de Sabine é a ilustração de Maxine, arte de Rayssazzz, com o crédito na biografia.
- **Instagram:** campo `instagram` da autora em `catalog.js` (link com `rel="noopener noreferrer"`, nova aba). Confirme com a Elena se os perfis são os oficiais.

## Visualização no celular

Em telas estreitas, o catálogo organiza os filtros em duas colunas. Os detalhes dos livros e o resumo do pedido mantêm o botão de fechar visível durante a rolagem, e o chat se ajusta à altura da tela.

## Tema, olho e corvos

No menu do topo, as letras giram no hover e revelam um nome sombrio (Catálogo vira Grimório, por exemplo). Os pares ficam no objeto `trocas` de `menu.js`; leitores de tela continuam lendo o nome original.

`efeitos.js` cuida do resto da atmosfera: na abertura, o ponteiro funciona como lanterna e brasas rosadas sobem do fundo. Entre meia-noite e 5h, o aviso do topo mostra a hora ("São 2h14. Só mais um capítulo?") e o olho pisca mais devagar, como quem está com sono. Ao abrir a ficha do Gargoyle Game, um sino distante dobra duas vezes (som sintetizado no navegador, sem arquivo). Ao adicionar um livro, a capa voa até a sacola deixando penas e o contador pulsa. Com movimento reduzido no sistema, a lanterna fica parada e as brasas e o voo não aparecem.

O botão de lua e sol alterna entre os temas escuro e claro. Fica no cabeçalho, ao lado de Favoritos e Sacola, em todas as larguras. O navegador guarda a preferência em `editora-insonia-theme` e mantém favoritos e sacola em `editora-insonia-v5-demo`.

O olho flutuante abre um chat de prévia. As respostas ficam na lista `respostas` de `chat.js` e não há atendimento real conectado.

Ao revelar uma carta, corvos saem de trás dela. O som começa desligado. O botão “Som dos corvos”, no catálogo, guarda a escolha em `editora-insonia-raven-sound`. Com o som habilitado, o navegador ainda exige um gesto para iniciar o áudio. O ganho é de 0,24, e disparos próximos são limitados. A preferência de movimento reduzido já desativa a revoada e a inclinação das cartas.

A sacola e o resumo do pedido do site são simulações de vitrine: com a loja conectada, a sacola leva ao carrinho real do WooCommerce. A decisão de arquitetura e o estado de cada funcionalidade estão em [docs/ARQUITETURA-COMERCIAL.md](docs/ARQUITETURA-COMERCIAL.md); o passo a passo externo, em [docs/CONFIGURACAO-EXTERNA.md](docs/CONFIGURACAO-EXTERNA.md); o roteiro técnico, em [docs/INTEGRACAO-WOOCOMMERCE.md](docs/INTEGRACAO-WOOCOMMERCE.md).

As artes foram fornecidas para o protótipo. O uso de capas, cartas, marca e conteúdo editorial depende das permissões dos titulares. O som da revoada veio do arquivo `freesound_community-raven-manymp3-14529.mp3` (freesound_community); confira a licença na origem antes de publicar a loja.

## Verificação

```sh
node --check catalog.js
node --check script.js
node --check olho.js
node --check chat.js
node --check corvos.js
node --check cards.js
node --check menu.js
node --check efeitos.js
node --check countdown.js
node --check autoras.js
node --check produto.js
node --check frete.js
node --check banners.js
node --check faq.js
node --check loja.js
node --check loja-ui.js
node --check loja-config.js
node --check politicas.js
node --check conta.js
node --check auth-firebase.js
```

O plugin PHP não pôde ser verificado com `php -l` nesta máquina (não há PHP instalado); foi **executado** em um WordPress + WooCommerce reais locais (ver `docs/TESTES.md`).

No navegador, confira a busca, os filtros, a virada das cartas e a sacola. Use Enter na capa do Hero, navegue com Tab na ficha e feche com Escape para conferir a devolução do foco. Teste também ficha → sacola → resumo e a remoção do último favorito. A sacola usa miniaturas sem interação. Recarregue a página para conferir as preferências de tema e áudio.

## Catálogo oculto temporariamente

A seção `#catalogo` da página inicial (os três cards da Trilogia Gargoyle) está oculta a pedido da editora. O HTML, o CSS, os scripts (`cards.js`, `script.js`, `corvos.js`) e as imagens continuam intactos; os livros seguem no destaque, na contagem regressiva, nas autoras e nas páginas de produto.

**Reabertura automática:** a seção tem `data-reveal-when-open`. Quando a loja confirma, pelo servidor, que a pré-venda está aberta, `script.js` remove o `hidden` sozinho (só revela; nunca volta a esconder). **Reabertura manual:** remova o atributo `hidden` de `<section class="catalog-section section-wrap" id="catalogo" … hidden data-reveal-when-open>`. Se não quiser a reabertura automática, apague também `data-reveal-when-open`.

Enquanto oculta, os links internos para `#catalogo` (menu, biografia de Sabine, chat e “Voltar ao catálogo” em `produto.html`) não têm destino visível.
