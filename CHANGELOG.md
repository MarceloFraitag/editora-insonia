# Histórico

## Consolidação final e preparação para operação comercial (08/12/2026)

**Arquitetura:** WordPress + WooCommerce é a fonte única de contas, carrinho, checkout, pedidos e estoque; o site continua sendo a vitrine. Firebase fica desligado. Detalhes em `docs/ARQUITETURA-COMERCIAL.md`.

- **Camada da loja** (`loja-config.js`, `loja.js`, `loja-ui.js`): estado público `scheduled`/`open`/`unavailable` vindo do servidor da loja, relógio do servidor, falha segura (sem resposta válida nada é liberado) e links só da mesma origem da API. Banner “Pré-venda aberta”, contagem, FAQ, botão de compra e frete leem o mesmo estado. O catálogo oculto reaparece sozinho quando a loja confirma a abertura (`data-reveal-when-open`).
- **Plugin da loja** (`wordpress/mu-plugins/insonia-loja.php`, minuta 0.1.0): API de estado e de frete; bloqueio de carrinho e checkout no servidor; trava contra pedido duplicado; CORS restrito; cadastro com nome e confirmação de senha; confirmação de e-mail por link de uso único; recuperação de senha sem revelar se a conta existe. Executado em WordPress 7.2 + WooCommerce 11.3.1 locais (ver `docs/TESTES.md`).
- **Produto:** botão de compra e disponibilidade dirigidos pelo estado da loja; preço vem da loja; frete consulta os métodos reais do WooCommerce, sem valores ou prazos inventados.
- **Conta:** `conta.html` faz a passagem para a conta da loja (com avisos honestos se a loja não responde); sem loja, mantém as telas com aviso de “não configurado”. Cabeçalho aponta para a conta e o carrinho da loja quando conectada.
- **Júlia Lopes:** emblema com a ilustração da capa oficial de *Não Descanse em Paz* (WebP + PNG); biografia em duas colunas no desktop e centralizada no celular; Instagram das autoras Júlia e Raissa.
- **Ficha técnica:** montada por um único código; linhas sem dado confirmado não aparecem; kits não herdam ISBN/páginas/dimensões do livro; pôsteres dos kits em A3. `docs/FICHAS-TECNICAS.md`.
- **Banners:** versão de celular opcional (`<picture>`), com especificação de tamanho e área segura no README; especificação das artes dos cards.
- **FAQ:** respostas com variantes por estado da loja (antes da abertura, aberta, indisponível), com a data vinda do catálogo.
- **Políticas:** cinco páginas completas e provisórias (Termos de Uso, Entrega, Trocas e Devoluções, Pagamento, Privacidade) com identificação do fornecedor em `INSOMNIA_FORNECEDOR` e campos “a informar/definir pela Editora”; substituem as páginas só com estrutura da atualização anterior. `docs/PENDENCIAS-ELENA.md`.
- **Correções:** ícones `eye.svg`, `book.svg` e `spell-book.svg` criados (404 resolvidos); `}` solta de `styles.css` removida (o fundo da página ganhou um brilho discreto que a regra descartada nunca aplicou); `.gitignore` passa a ignorar `originais/` e `revisao/`; descrições de `index.html` e `conta.html` atualizadas.
- **Documentação nova:** `docs/ARQUITETURA-COMERCIAL.md`, `docs/CONFIGURACAO-EXTERNA.md`, `docs/PENDENCIAS-ELENA.md`, `docs/FICHAS-TECNICAS.md`, `docs/SEGURANCA.md`, `docs/TESTES.md`; `docs/INTEGRACAO-WOOCOMMERCE.md` e `docs/FIREBASE-AUTH.md` atualizados.
- **Não feito (depende de terceiros):** pagamento real/sandbox, frete real, entrega de e-mail, login com Google, hospedagem da loja, preços e estoque, dados do fornecedor, aprovação jurídica das políticas.

## Atualizações da Elena para a pré-venda (08/12/2026)

- Banners oficiais da pré-venda (`banners.js`, `assets/banners/`): principal (“Pré-venda aberta”, só liberado a partir de `preSale.opensAt`), Kit Gumiho e Kit Zumbi, com carrossel por rolagem, setas e pontos. O destaque de Gargoyle Game e Sabine Vecchi saiu do hero; autora, catálogo e biografia seguem intactos.
- Capa oficial atualizada de *Não Descanse em Paz* (`assets/livros/`) em todos os locais; tipografia (PNG transparente) e mockup do e-book organizados e otimizados em `assets/livros/`, sem uso no site por enquanto. Fundo roxo em `assets/fundos/`. Originais preservados em `originais/`.
- Ficha técnica de *Não Descanse em Paz*: ISBN 978-65-02-02418-8, 558 páginas, 16 × 23 cm, português. “Data de lançamento” removida das páginas em pré-venda.
- FAQ substituído pelo texto oficial, em acordeão acessível (`faq.js`).
- Rodapé: grupo “Privacidade e Termos” (as páginas tinham só a estrutura; foram substituídas por minutas completas na consolidação acima), textos de 15/16/13 px e novo grid.
- Área do leitor: botão “Criar conta” no login, validação com mensagens por campo, olho de senha sem `aria-pressed` duplicado.
- Componente de seleção de frete (rádio com bolinha), ainda sem uso em tela.

## Ilustrações e Instagram das autoras

- Ilustrações oficiais de Júlia Lopes e Raissa Sodré em `assets/autoras/` (originais, sem edição). Enquadramento individual por `--zoom`/`--ox`/`--oy` em `styles.css` (`.author-emblem[data-author]`).
- Instagram ao fim de cada biografia (ícone + @usuário, nova aba, `rel="noopener noreferrer"`). Júlia e Raissa ficam só na home; Sabine mantém o perfil já cadastrado.

## Detalhes da edição

- Nova seção “Detalhes da edição” na página de produto, entre a área de compra e as abas. Três diferenciais em linha (empilhados no celular), ícone acima, sem cards. Dados: `features` opcional em `catalog.js` (`icon`, `label`, `title`, `text`); sem ele, deriva de `binding`, `edge` e `kit.perks`. Sem dados, a seção não aparece.
- Ícones em `assets/icons/edicao/` (`eye.svg`, `book.svg`, `spell-book.svg`): **pendentes**, ver `LEIAME.md` na pasta.

## Autenticação com Firebase

- Login e cadastro por e-mail e senha, acesso com Google, confirmação de e-mail, recuperação de senha, sessão persistente, logout e tela “Minha conta” com os dados reais da conta (`auth-firebase.js`, `firebase-config.js`, `conta.js`).
- Integração isolada em `window.InsoniaAuth`, pronta para ser trocada pelo WordPress/WooCommerce. Sem Firestore. Configuração e contas de teste em `docs/FIREBASE-AUTH.md`.
- Enquanto `firebase-config.js` estiver vazio, as telas avisam que o acesso ainda não está configurado.

## Nova data da pré-venda, nomenclatura e Área do leitor

- Abertura da pré-venda em 10/12/2026, às 10h de Brasília (`2026-12-10T10:00:00-03:00`), definida uma única vez em `PRESALE_OPENS_AT` (`catalog.js`) e lida pela home, pela página do livro e pelos kits. O aviso de horário provisório foi removido.
- A contagem encerrada mostra a mensagem final, sem valores negativos, e não habilita compra: as páginas de produto informam “Compra indisponível nesta prévia”, independentemente da data.
- “Explorar livros físicos” virou “Conhecer os lançamentos” (leva a `#lancamento`); “Livros físicos” no rodapé virou “Livros”; descrições e textos que sugeriam venda imediata foram revistos.
- Área do leitor (`conta.html`, `conta.js`, `conta.css`): login, cadastro e recuperação de senha, só como interface. Sem autenticação, sessão, armazenamento ou envio de dados; ao tentar enviar, o leitor é avisado de que a função ainda não está disponível. Acesso por ícone no cabeçalho e por item no menu mobile.

## Pré-venda, kits e frases institucionais

- Frases oficiais da editora distribuídas no hero (“O lar dos leitores mais insones”, “A noite é curta demais…”, “Pros leitores…”) e no manifesto (“Porque as melhores histórias não terminam às três da manhã.”).
- Seção “Como funciona a pré-venda da Insônia?” com quatro etapas numeradas e destaque de 60 dias úteis. Conteúdo em `INSOMNIA_PRESALE_GUIDE` (`catalog.js`), montado por `prevenda.js` na home e nas páginas de produto em pré-venda (com link a partir do bloco de pré-venda).
- *Não Descanse em Paz*: gêneros (Dark Romance, Fantasia Sombria, Ficção) e sinopse oficial.
- Kits Gumiho (luxo) e Zumbi (brochura) cadastrados em `catalog.js` (fora da grade, sem preço e sem compra), com brindes, acabamento, corte, breadcrumb com o livro, escolha de edição e diferenciação visual por `data-edition`.

## Acionamento das autoras

- Título “Autoras” e botão unificados em um único acionamento emoldurado: chamada “Por trás das histórias”, título “Conheça nossas autoras”, subtítulo e seta que gira ao abrir.

## Biografias oficiais das autoras

- Biografias oficiais de Júlia Lopes, Raissa Sodré e Sabine Vecchi cadastradas em `INSOMNIA_AUTHORS` (`catalog.js`), fonte única usada pela página inicial e pela aba “Sobre a autora” das páginas de livro.
- Painel de leitura com título e rótulo alinhados à esquerda, parágrafos íntegros e botão de fechar no fim do texto.

## Página individual de produto

- Template único `produto.html?livro=slug` (compatível com GitHub Pages), alimentado por `catalog.js`, com breadcrumb semântico, galeria com ampliação, informações de compra, abas (sinopse, autora e ficha técnica) e outros livros.
- *Não Descanse em Paz* cadastrado como primeiro livro de pré-venda, fora da grade do catálogo, com a contagem regressiva compartilhada com a página inicial; a data agora vem só de `preSale.opensAt`.
- Placeholder de frete (`frete.js`) com campo de CEP mascarado e ponto de montagem para o widget do Melhor Envio, sem chamadas externas.
- Cards e ficha do catálogo ligados às páginas de livro; favoritos e sacola preservados e compartilhados entre as páginas.

## Acabamento dos cartões das autoras

- Cartões cerca de 20% menores e centralizados (conjunto de até 980 px), com cantos suavizados e molduras mais visíveis nos dois temas.
- “Ler biografia” em pílula lavanda, toda a superfície do cartão clicável e hover com transição suave na borda, moldura interna e acionamento.

## Cartões das autoras

- Seção de autoras com acionamento centralizado “Conheça nossas autoras” e três cartões iguais (Júlia Lopes, Raissa Sodré e Sabine Vecchi) com moldura dupla, arco para o ícone, nome em Libre Baskerville, separador ornamental e botão de biografia.
- Biografia em painel editorial abaixo dos cartões (no celular, abaixo da autora escolhida), com uma aberta por vez, destaque do cartão selecionado e teclado completo.
- Emblema provisório com o monograma da editora para Júlia e Raissa, pronto para receber os ícones oficiais sem alterar o layout. Biografias de Júlia e Raissa ainda pendentes.

## Arquitetura da página

- A seção de lançamento de *Não Descanse em Paz* passou a ser a primeira dobra, com capa e contagem visíveis sem rolagem em resoluções desktop usuais.
- A mensagem “A noite é longa. As histórias também.” voltou ao hero, logo abaixo, com o destaque de Gargoyle Game (“Em 2027 na Insônia”) restaurado da implementação anterior.
- Seletor de tema novamente no cabeçalho, em todas as larguras.
- Rótulos com filete e hierarquia tipográfica do lançamento replicados nas demais seções, mantendo a paleta institucional.

## Refinamento visual e estrutural

- Paleta oficial centralizada em `--brand-*` e tokens semânticos `--color-*` para os dois temas: botões de ação em rosa, superfícies claras em lavanda, texto do tema claro em roxo profundo e lima apenas em foco, contadores e status. Contrastes conferidos para WCAG 2.2 AA.
- Tipografia da cliente: Libre Baskerville nos títulos e Poppins na interface, em WOFF2 locais, centralizadas em `--font-heading` e `--font-body`. Escala, entrelinhas e espaçamentos revistos; rótulos em caixa alta passaram para frase normal.
- Abertura mais leve: mensagem institucional centralizada sobre o banner oficial, sem a capa e a legenda de Gargoyle Game, com encontro suave com o cabeçalho e com a seção seguinte.
- Nova seção de lançamento de *Não Descanse em Paz*, de Júlia Lopes, com a capa oficial íntegra, paleta vinho e carmim da capa e contador sem cartões, de largura estável.
- Contagem regressiva reescrita: tique alinhado ao segundo, encerramento tratado sem valores negativos e data única no `<time datetime>`.
- Autoras recolhidas por padrão, com botão, teclado, Escape, links internos e movimento reduzido (`autoras.js`).
- Fundo refinado: véu de abertura e brasas mais suaves, lanterna mais leve e atmosfera discreta entre as seções.
- Catálogo preservado; ajustes apenas de tipografia e proporção dos títulos dos cards.

## Integração da homologação

- Menu animado, brasas, relógio da madrugada, sinos e voo até a sacola integrados aos componentes homologados.
- A lanterna de `efeitos.js` usa o banner oficial. A cópia isolada foi removida para evitar dois efeitos simultâneos.
- Áudio dos corvos, fichas, catálogo e tema responsivo mantidos conforme a homologação.

## Homologação editorial

- Hero alinhado às demais seções, com lua mais visível, capa maior no celular e acesso à ficha integrado.
- Marca, navegação, informações do catálogo, moldura da autora e estados de filtro e áudio refinados.
- Miniaturas estáticas na sacola e correções de foco em favoritos, quantidades e transições entre ficha, sacola e resumo.
- Removidos estilos sem referências das capas artificiais antigas.

## Refinamento editorial

- Banner estrelado com tratamento único de contraste, Hero mais compacto e capa plana com acesso à ficha.
- WebP compartilhado da capa de Gargoyle Game, etiquetas oficiais da campanha e uma ação de detalhes por livro.
- Card da trilogia visível no celular, Instagram da autora e comunicação de prévia revisada.
- Som dos corvos começa desligado, com preferência local e volume reduzido. A revoada e a renderização permanecem no mesmo código.
- Favicon com a marca oficial, metadados para compartilhamento e `noindex` durante a homologação.

## 6.4.2
- Menu do topo com letras que giram no hover e revelam nomes sombrios (`menu.js`).
- Lanterna e brasas no banner, relógio da insônia com olho sonolento de madrugada, sinos na ficha do Gargoyle Game e livro voando até a sacola (`efeitos.js`).
- Entre 851 e 1080 px de largura, Favoritos e Sacola aparecem só como ícone para o menu caber na barra.

## 6.4.1
- Abertura, navegação, filtros, ficha dos livros, sacola e chat ajustados para telas de celular.
- Removido o arquivo assets/eye-pointer.png.

## 6.4
- Menu, rótulos, selos e botões em Cinzel, para conversar com a logo.
- Botão de lua e sol no lugar do olho estático para trocar o tema.
- Olho 3D em WebGL no canto inferior direito, que segue o ponteiro, pisca e abre um chat de prévia com respostas prontas (`olho.js`, `chat.js`).
- Corvos em silhueta saem de trás das cartas ao revelar, com névoa, penas e som de revoada (`corvos.js`, `assets/corvos.mp3`).
- Cards do catálogo com moldura, brilho de vela, névoa, inclinação 3D da carta e botões com reflexo (`cards.js`).
- Manifesto, autora, passos da compra e perguntas com o mesmo acabamento.

## 6.3.1
- Ornamento do manifesto reposicionado no fluxo para evitar sobreposição com a frase no celular.

## 6.3
- README com execução, estrutura, manutenção, cartas, limitações e Git.
- Comentários curtos nas principais funções.
- Cabeçalhos e identificação da prévia atualizados.
- Arquivos de configuração Git para excluir temporários e padronizar texto.

## 6.1.1
- Ajuste adicional do enquadramento das cartas e borda preta residual.

## 6.1
- Capa oficial de Gargoyle Game no banner.
- Sinopse resumida e temas na ficha.
- Enquadramento CSS para ocultar margens brancas.

## 6.0
- Cartas fornecidas com virada por hover e toque.
- Capa oficial no card de Gargoyle Game.

## 5.0
- Base recebida: catálogo, busca, favoritos, sacola e checkout demonstrativos.
