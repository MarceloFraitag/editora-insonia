# Editora Insônia

Prévia do catálogo de livros físicos da Editora Insônia, feita em HTML, CSS e JavaScript. A primeira dobra é a seção do próximo lançamento, *Não Descanse em Paz*, de Júlia Lopes, com contagem regressiva. Em seguida vêm a mensagem institucional sobre o banner estrelado oficial, com o destaque de Gargoyle Game em 2027, e o catálogo. O catálogo tem busca, filtros, favoritos, cartas de tarô interativas e uma sacola de demonstração.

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
| `frete.js` | Placeholder do cálculo de frete (futuro widget do Melhor Envio) |
| `countdown.js` | Contagem regressiva do lançamento. A data fica no `<time datetime>` da seção `#lancamento` em `index.html` |
| `autoras.js` | Seção de autoras recolhida, com abertura por botão, teclado e links internos |
| `efeitos.js` | Lanterna e brasas no banner, relógio da insônia, sinos e livro voando até a sacola |
| `assets/` | Artes de capa e cartas, logotipo, favicon em `brand/` e fontes locais em `fonts/` |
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

**Pré-venda:** `preSale: { opensAt, timeConfirmed }` é a única fonte da data. A página inicial e a página do produto usam o mesmo `countdown.js`, sem duplicar a lógica. Livros fora de `purchasableInDemo` nunca recebem botão de compra ativo.

**Breadcrumb:** Início › Catálogo › título do livro, em `<nav aria-label>` com `aria-current="page"` no último item. Não há categorias nem rotas de categoria; quando existirem, basta incluir o nível no `<ol>`. **Dados estruturados:** BreadcrumbList e Book são emitidos somente depois de preencher `INSOMNIA_SITE.url` em `catalog.js` com o endereço definitivo, e nunca incluem preço, avaliação ou disponibilidade. **SEO:** título e descrição são definidos por JavaScript a partir do cadastro. Para indexação confiável, a versão WordPress deve gerar esses campos no servidor.

**Frete (Melhor Envio):** o ponto de montagem é o elemento `[data-melhor-envio-mount]`, criado por `InsoniaFrete.mount()` em `frete.js`, e os estilos ficam na seção “Frete” de `produto.css`. Hoje há só o campo de CEP (máscara 00000-000), o botão “Calcular” e a área de resultados, sem chamadas de rede, credenciais ou valores simulados. Na integração oficial, substitua o conteúdo desse elemento pelo widget.

**Sacola e favoritos:** a página reutiliza `script.js` (cabeçalho, sacola, favoritos e tema). Os favoritos incluem livros fora da grade, e o atalho de favoritos do cabeçalho leva ao catálogo filtrado (`index.html?filtro=favoritos#catalogo`).

## Lançamento e contagem regressiva

A seção `#lancamento` ocupa a primeira dobra (a altura é calculada com `--chrome-height`, que soma o aviso e o cabeçalho, e a capa se ajusta à altura da janela) e usa a capa oficial `assets/NDEP-CAPA.webp` (1750 × 2527 px) e uma versão de 900 px para telas menores, sempre sem recorte e com a proporção original. A data da contagem fica somente em `preSale.opensAt` de *Não Descanse em Paz* em `catalog.js` (formato ISO com fuso), e hoje é 12/12/2026 às 00h00 de Brasília. Esse horário é provisório e aparece na página como “Horário a confirmar pela editora”. Ao terminar, o contador some e a mensagem definida em `FINISHED_MESSAGE`, no topo de `countdown.js`, ocupa o lugar. Nenhum valor negativo é exibido. A seção não tem link de compra, porque a editora ainda não informou nenhum.

## Autoras

A seção `#autoras` começa recolhida. O acionamento “Conheça nossas autoras”, um título clicável (e os links internos para `#autora` ou `#autoras`) revela três cartões na ordem Júlia Lopes, Raissa Sodré e Sabine Vecchi, e “Recolher autoras”, o botão do fim do painel ou Escape os fecham. Cada cartão abre a própria biografia em um painel abaixo da grade (no celular, logo abaixo do cartão); só uma fica aberta por vez, e Escape fecha primeiro a biografia e depois a seção.

Cada autora é um bloco `.author-card` em `index.html`, com o botão do cartão e a biografia (`.author-bio`). Para atualizar:

- **Biografia:** fica em `INSOMNIA_AUTHORS`, em `catalog.js` (campo `bio`, uma lista de parágrafos), e é a única fonte: `autoras.js` preenche os painéis da página inicial e `produto.js` usa os mesmos textos na aba “Sobre a autora”. Para uma autora nova, cadastre a entrada e inclua um `<div class="author-bio-text" data-author-bio="chave">` no seu bloco.
- **Ícone:** os emblemas de Júlia e Raissa são provisórios (o monograma da editora, em CSS). Para usar o ícone oficial, substitua `<span class="author-emblem is-placeholder"></span>` por `<span class="author-emblem"><img src="assets/autoras/nome.webp" alt="" width="…" height="…"></span>`. O quadro em arco recorta e enquadra a imagem, e o layout não muda. O ícone de Sabine é a ilustração de Maxine, arte de Rayssazzz.

## Visualização no celular

Em telas estreitas, o catálogo organiza os filtros em duas colunas. Os detalhes dos livros e o resumo do pedido mantêm o botão de fechar visível durante a rolagem, e o chat se ajusta à altura da tela.

## Tema, olho e corvos

No menu do topo, as letras giram no hover e revelam um nome sombrio (Catálogo vira Grimório, por exemplo). Os pares ficam no objeto `trocas` de `menu.js`; leitores de tela continuam lendo o nome original.

`efeitos.js` cuida do resto da atmosfera: na abertura, o ponteiro funciona como lanterna e brasas rosadas sobem do fundo. Entre meia-noite e 5h, o aviso do topo mostra a hora ("São 2h14. Só mais um capítulo?") e o olho pisca mais devagar, como quem está com sono. Ao abrir a ficha do Gargoyle Game, um sino distante dobra duas vezes (som sintetizado no navegador, sem arquivo). Ao adicionar um livro, a capa voa até a sacola deixando penas e o contador pulsa. Com movimento reduzido no sistema, a lanterna fica parada e as brasas e o voo não aparecem.

O botão de lua e sol alterna entre os temas escuro e claro. Fica no cabeçalho, ao lado de Favoritos e Sacola, em todas as larguras. O navegador guarda a preferência em `editora-insonia-theme` e mantém favoritos e sacola em `editora-insonia-v5-demo`.

O olho flutuante abre um chat de prévia. As respostas ficam na lista `respostas` de `chat.js` e não há atendimento real conectado.

Ao revelar uma carta, corvos saem de trás dela. O som começa desligado. O botão “Som dos corvos”, no catálogo, guarda a escolha em `editora-insonia-raven-sound`. Com o som habilitado, o navegador ainda exige um gesto para iniciar o áudio. O ganho é de 0,24, e disparos próximos são limitados. A preferência de movimento reduzido já desativa a revoada e a inclinação das cartas.

A sacola e o resumo do pedido são simulações. A etapa de compra está prevista para a integração com WooCommerce. Veja o [roteiro de integração](docs/INTEGRACAO-WOOCOMMERCE.md).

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
```

No navegador, confira a busca, os filtros, a virada das cartas e a sacola. Use Enter na capa do Hero, navegue com Tab na ficha e feche com Escape para conferir a devolução do foco. Teste também ficha → sacola → resumo e a remoção do último favorito. A sacola usa miniaturas sem interação. Recarregue a página para conferir as preferências de tema e áudio.

## Catálogo oculto temporariamente

A seção `#catalogo` da página inicial (os três cards da Trilogia Gargoyle) está oculta a pedido da editora. O HTML, o CSS, os scripts (`cards.js`, `script.js`, `corvos.js`) e as imagens continuam intactos; os livros seguem no destaque, na contagem regressiva, nas autoras e nas páginas de produto.

**Para reativar:** em `index.html`, remova o atributo `hidden` de `<section class="catalog-section section-wrap" id="catalogo" … hidden>`. Nada mais precisa mudar.

Enquanto oculta, os links internos para `#catalogo` (menu, botão “Explorar livros físicos”, rodapé, biografia de Sabine, chat e “Voltar ao catálogo” em `produto.html`) não têm destino visível.
