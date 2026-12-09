// Dados centrais do site: configuração, autoras e livros (também usados pela página de produto).
// Para cadastrar um livro novo, copie um item de INSOMNIA_CATALOG e preencha os campos; os campos
// sem informação confirmada ficam como null e a página não exibe a linha (a ficha só mostra dados confirmados). Veja o README.

// Endereço definitivo do site (sem barra final). Enquanto estiver vazio, a página de produto não
// emite os dados estruturados (BreadcrumbList e Book), que exigem URLs absolutas.
window.INSOMNIA_SITE = Object.freeze({ url: '', name: 'Editora Insônia' });

// Identificação do fornecedor e canais de atendimento. SÓ a Editora pode preencher estes campos (nada é inventado):
// enquanto um campo for null, as páginas de política mostram "a informar pela Editora". Exigidos no comércio eletrônico
// (Decreto 7.962/2013, art. 2º) e na LGPD (art. 9º e 41). politicasAprovadasEm: data ISO (AAAA-MM-DD) da aprovação
// das políticas pela Editora; enquanto for null, as páginas se apresentam como minuta provisória.
window.INSOMNIA_FORNECEDOR = Object.freeze({
  razaoSocial: null,
  cnpj: null,
  endereco: null,
  emailAtendimento: null,
  horarioAtendimento: null,
  encarregadoNome: null,
  encarregadoContato: null,
  politicasAprovadasEm: null
});

// Autoras: única fonte das biografias oficiais (home e página de produto leem daqui).
// bio é uma lista de parágrafos, na ordem e com o texto fornecido pela editora.
// Imagem (icon) é opcional; sem ela, as páginas usam o monograma da editora. A arte da Júlia é a ilustração da capa
// oficial de Não Descanse em Paz (sem o título); o enquadramento no arco é feito em styles.css (.author-emblem[data-author]).
window.INSOMNIA_AUTHORS = Object.freeze({
  'julia-lopes': {
    name: 'Júlia Lopes',
    bio: [
      'Júlia Lopes descobriu cedo que inventar histórias era mais divertido do que viver a realidade. Afinal, ceifadores, demônios e vampiros só existem dentro das páginas. Aos onze anos, ela já escrevia fanfics de Supernatural com Dean Winchester e, até hoje, suas histórias têm alguma referência à série. Mais que tudo, ela ama um enemies to lovers, mocinhas malucas e cenários góticos.'
    ],
    icon: { webp: 'assets/autoras/julia-lopes-capa-ilustracao.webp', src: 'assets/autoras/julia-lopes-capa-ilustracao.png', width: 632, height: 912 },
    instagram: 'https://www.instagram.com/autorajulialopes/'
  },
  'raissa-sodre': {
    name: 'Raissa Sodré',
    bio: [
      'Raissa Sodré é maranhense e apaixonada por romances desde a adolescência. Aos 13 anos, começou a escrever fanfics e encontrou nas palavras uma forma de dar vida aos sentimentos e criar seus próprios mundos.',
      'Quando não está escrevendo, provavelmente irá encontrá-la ouvindo BTS, maratonando animes ou explorando o universo geek.',
      'Fã de um bom clichê, ela transforma situações simples em histórias que encantam os leitores pela leveza da narrativa e pela intensidade das emoções.'
    ],
    icon: { webp: 'assets/autoras/raissa-sodre-ilustracao.webp', src: 'assets/autoras/raissa-sodre-ilustracao.png', width: 717, height: 912 },
    instagram: 'https://www.instagram.com/raissasodreautora/'
  },
  'sabine-vecchi': {
    name: 'Sabine Vecchi',
    bio: [
      'Sabine Vecchi começou escrevendo fanfics - desde One Direction, passando por The Walking Dead, Criminal Minds e… a lista é interminável. Leitora desde que se entende por gente, usava personagens que ela tanto admirava para criar histórias que assombravam sua cabeça se não fossem escritas.',
      'Já escreveu histórias fofas e românticas, mas percebeu que gostava mesmo de criar mundos com personagens cinza e que precisam de muita terapia. No tempo livre gosta de jogar, cozinhar e ser o mais nerd possível aprendendo sobre tudo, criando vários hobbies sem se importar em ser boa neles.',
      'Viciada em escrever histórias que terminam em terapia, péssimas decisões e beijos às três da manhã.'
    ],
    icon: { webp: 'assets/maxine.webp', src: 'assets/Maxine.png', width: 1390, height: 1767, credit: 'Arte de Rayssazzz' },
    instagram: 'https://www.instagram.com/sabinevecchi/'
  }
});

// Como funciona a pré-venda: texto oficial da editora, usado pela página inicial e pelas páginas de produto
// (prevenda.js). O prazo de 60 dias úteis é o destaque da seção.
window.INSOMNIA_PRESALE_GUIDE = Object.freeze({
  title: 'Como funciona a pré-venda da Insônia?',
  lead: 'Sua próxima noite em claro começa aqui. 🌙',
  intro: 'Na pré-venda, você garante seu exemplar antes mesmo de ele ser produzido. Isso significa que a sua história ainda vai passar pela gráfica antes de chegar às suas mãos. Antes de garantir seu livro, confira como tudo funciona:',
  steps: [
    { icon: 'mail', title: 'Confira seus dados e escolha um e-mail que você acompanha.', text: 'É por ele que vamos enviar as informações sobre o seu pedido. Na hora da compra, confira também seu nome, endereço completo e demais dados.' },
    { icon: 'calendar', title: 'Fique de olho na previsão do seu pedido.', text: 'Após finalizar a compra, você receberá a previsão de entrega. Confira também as datas de início e encerramento da pré-venda na página do produto.' },
    {
      icon: 'hourglass',
      title: 'A contagem começa quando a pré-venda termina.',
      text: 'Os envios começam 60 dias úteis após o encerramento da pré-venda, independentemente do dia em que você fez a compra. Sábados, domingos e feriados não entram nessa conta.',
      note: 'Lembre-se: esse é o prazo para o início dos envios. Depois da postagem, ainda é necessário considerar o tempo de transporte até o seu endereço.',
      highlight: { value: '60', unit: 'dias úteis', caption: 'após o encerramento da pré-venda, para o início dos envios' }
    },
    { icon: 'truck', title: 'Livro a caminho? O rastreio chega por e-mail.', text: 'Assim que seu pedido for enviado, você receberá o código de rastreamento para acompanhar cada etapa até a entrega.' }
  ],
  closing: 'Depois, é escolher um cantinho para ler e se preparar pra perder o sono junto com a IN!'
});

// Abertura oficial da pré-venda: 10/12/2026, às 10h de Brasília. Única configuração da data NO SITE: a home, as páginas
// de produto e os kits leem daqui. ATENÇÃO: a loja tem a sua própria data (INSONIA_LOJA_ABERTURA no wp-config.php, ver
// docs/CONFIGURACAO-EXTERNA.md); as duas devem ser iguais. Quem libera a compra é o servidor, não esta data. O prazo de envio (60 dias úteis) só conta a partir do encerramento, ainda não informado.
const PRESALE_OPENS_AT = '2026-12-10T10:00:00-03:00';

const NDEP_SYNOPSIS = 'Cassandra Villani sabe melhor do que ninguém o quanto uma obsessão pode custar. Apaixonada por um colega desde o início da faculdade, ela acredita que finalmente terá sua chance quando ele se senta ao seu lado em uma festa de república. Mas o que deveria ser a realização de um desejo antigo se transforma em humilhação pública — e algo dentro dela se rompe.\n\nImpulsiva, ferida e tomada por um sentimento que não reconhece em si mesma, Cassandra reage. O ataque é rápido. A fuga, desesperada. E, na manhã seguinte, ela tenta se convencer de que o pior já passou.\n\nAfinal, os mortos não podem se levantar de suas sepulturas.\n\nMas ele pode.\n\nSong Hyuk está de volta, disposto a derramar sangue, e parece tão obcecado por Cassandra quanto ela um dia foi por ele. Num jogo de gato e rato, até onde vai o limite entre vingança e amor quando nenhum dos dois sabe diferenciar uma coisa da outra?';

// Capa oficial de Não Descanse em Paz (assets/livros/). Usada pelo livro e pelos dois kits até a editora enviar as artes
// próprias dos cards (ver README, "Artes dos cards"). A capa traz a frase "Quantas vidas você tem para perder?".
const NDEP_COVER = Object.freeze({
  src: 'assets/livros/nao-descanse-em-paz-capa-1750.webp',
  srcset: 'assets/livros/nao-descanse-em-paz-capa-900.webp 900w, assets/livros/nao-descanse-em-paz-capa-1750.webp 1750w',
  width: 1750,
  height: 2527,
  alt: 'Capa de Não Descanse em Paz, de Júlia Lopes: uma mulher sentada sobre uma lápide acende um isqueiro em uma floresta vermelha. Sob o título, a frase “Quantas vidas você tem para perder?”.'
});

// Catálogo demo. Preços em centavos. listed: false tira o livro da grade, mas mantém a página.
window.INSOMNIA_CATALOG = Object.freeze([
  {
    id: 'gargoyle-love-fisico',
    slug: 'gargoyle-love',
    sku: 'DEMO-GL-FIS',
    title: 'Gargoyle Love',
    author: 'Sabine Vecchi',
    authorId: 'sabine-vecchi',
    images: [
      { src: 'assets/tarot-back.jpg', width: 680, height: 1135, alt: 'Verso do baralho da Trilogia Gargoyle, em preto e dourado.' },
      { src: 'assets/tarot-death.jpg', width: 736, height: 1228, alt: 'Carta A Morte, associada a Dylan.' }
    ],
    series: 'Trilogia Gargoyle',
    volume: 'Livro 2',
    category: 'Dark Romance',
    description: 'O jogo não acabou. E agora, o alvo sou eu.',
    details: 'Segundo volume da Trilogia Gargoyle. Uma história de rivalidade, suspense e segredos.',
    pages: '528',
    launch: '15/03/2027',
    size: '16 × 23 cm',
    priceCents: null,
    priceIsExample: false,
    purchasableInDemo: false,
    comingSoon: false,
    artwork: 'love',
    order: 1
  },
  {
    id: 'gargoyle-game-fisico',
    slug: 'gargoyle-game',
    sku: 'PENDENTE-GG-FIS',
    title: 'Gargoyle Game',
    author: 'Sabine Vecchi',
    authorId: 'sabine-vecchi',
    tone: { accent: '#d9a441', glow: '#6b4a12' },
    images: [
      { src: 'assets/gargoyle-game.webp', width: 720, height: 1035, alt: 'Capa de Gargoyle Game, com capacete dourado e taco de lacrosse.' },
      { src: 'assets/tarot-moon.jpg', width: 429, height: 716, alt: 'Carta A Lua, associada a Ricci.' }
    ],
    series: 'Trilogia Gargoyle',
    volume: 'Livro 1',
    category: 'Dark Romance',
    description: 'Em Blackmoor, Maxine O’Brien busca a verdade sobre a morte da irmã. Um namoro de fachada com Oliver Ricci pode protegê-la — ou aproximá-la do principal suspeito.',
    details: 'Entre os segredos de uma universidade onde sinos anunciam a morte de alunos, Maxine faz um acordo perigoso com Oliver: garantir seu acesso à morfina em troca de proteção contra os jogadores rivais. Astro do lacrosse e lutador clandestino, ele carrega o legado violento da família Ricci. Mas, quando a atração deixa de ser fingimento e as pistas apontam para ele, Maxine precisa descobrir se Oliver é seu aliado ou a ameaça que procura.',
    synopsis: 'Entre os segredos de uma universidade onde sinos anunciam a morte de alunos, Maxine faz um acordo perigoso com Oliver: garantir seu acesso à morfina em troca de proteção contra os jogadores rivais. Astro do lacrosse e lutador clandestino, ele carrega o legado violento da família Ricci. Mas, quando a atração deixa de ser fingimento e as pistas apontam para ele, Maxine precisa descobrir se Oliver é seu aliado ou a ameaça que procura.',
    tropes: [
      'Jogador de lacrosse × Estudante de medicina',
      'Enemies to lovers',
      'Dark romance',
      'New adult',
      'Toque nela e você morre',
      'Found family'
    ],
    pages: null,
    launch: null,
    size: null,
    priceCents: null,
    priceIsExample: false,
    purchasableInDemo: false,
    comingSoon: true,
    artwork: 'game',
    order: 2
  },
  {
    id: 'gargoyle-vol-3-fisico',
    slug: 'gargoyle-vol-3',
    sku: 'PENDENTE-G3-FIS',
    title: 'Trilogia Gargoyle — Vol. 3',
    author: 'Sabine Vecchi',
    authorId: 'sabine-vecchi',
    images: [
      { src: 'assets/tarot-back.jpg', width: 680, height: 1135, alt: 'Verso do baralho da Trilogia Gargoyle, em preto e dourado.' },
      { src: 'assets/tarot-hanged.jpg', width: 736, height: 1228, alt: 'Carta O Enforcado, associada a Mason.' }
    ],
    series: 'Trilogia Gargoyle',
    volume: 'Livro 3',
    category: 'Romance',
    description: 'O último movimento da trilogia.',
    details: 'Título definitivo, preço, edição e data de lançamento ainda não cadastrados.',
    pages: null,
    launch: null,
    size: null,
    priceCents: null,
    priceIsExample: false,
    purchasableInDemo: false,
    comingSoon: true,
    artwork: 'mystery',
    order: 3
  },
  {
    id: 'nao-descanse-em-paz-fisico',
    slug: 'nao-descanse-em-paz',
    sku: 'PENDENTE-NDEP-FIS',
    title: 'Não Descanse em Paz',
    author: 'Júlia Lopes',
    authorId: 'julia-lopes',
    series: null,
    volume: null,
    category: 'Dark Romance, Fantasia Sombria e Ficção',
    genres: ['Dark Romance', 'Fantasia Sombria', 'Ficção'],
    badge: 'Próximo lançamento · Pré-venda',
    tagline: 'Quantas vidas você tem para perder?',
    description: 'Quantas vidas você tem para perder?',
    details: '',
    synopsis: NDEP_SYNOPSIS,
    editions: ['kit-gumiho', 'kit-zumbi'],
    tone: { accent: '#f18bb0', glow: '#8f1530' },
    images: [NDEP_COVER],
    // Única fonte da data da pré-venda: usada pela página inicial e pela página do produto (ver PRESALE_OPENS_AT).
    preSale: { opensAt: PRESALE_OPENS_AT, timeConfirmed: true },
    // Ficha técnica oficial (editora, 08/12/2026). Sem data de lançamento: a data da pré-venda vem de preSale.opensAt.
    isbn: '978-65-02-02418-8',
    pages: '558',
    size: '16 × 23 cm',
    language: 'Português',
    launch: null,
    priceCents: null,
    priceIsExample: false,
    purchasableInDemo: false,
    comingSoon: true,
    listed: false,
    artwork: 'cover',
    order: 4
  },
  {
    id: 'kit-gumiho-fisico',
    slug: 'kit-gumiho',
    sku: 'PENDENTE-KIT-GUMIHO',
    title: 'Kit Gumiho — Edição de Luxo',
    author: 'Júlia Lopes',
    authorId: 'julia-lopes',
    series: null,
    volume: null,
    category: 'Dark Romance, Fantasia Sombria e Ficção',
    genres: ['Dark Romance', 'Fantasia Sombria', 'Ficção'],
    badge: 'Edição de luxo · Pré-venda',
    tagline: 'Quantas vidas você tem para perder?',
    description: 'Quantas vidas você tem para perder?',
    details: '',
    synopsis: NDEP_SYNOPSIS,
    // Kit de Não Descanse em Paz. A capa oficial do livro é a única imagem disponível; a arte oficial do
    // kit e dos brindes deve ser cadastrada em images quando a editora enviar.
    kit: {
      bookSlug: 'nao-descanse-em-paz',
      bookTitle: 'Não Descanse em Paz',
      edition: 'Edição de Luxo',
      frame: 'luxo',
      perks: [
      '2 pôsteres A3',
      '3 cards A6',
      '5 cartas de tarô personalizadas',
      '1 photocard Hyuk',
      '1 ímã de geladeira',
      '1 ecobag',
      '1 cartela de adesivos',
      '1 marcador em formato de caixão',
      '1 marcador ilustrado frente e verso'
      ]
    },
    binding: 'Capa dura',
    edge: 'Pintura trilateral',
    language: 'Português',
    // Páginas, dimensões e ISBN desta edição: sem confirmação da editora (ver docs/FICHAS-TECNICAS.md). Não copie os do livro.
    tone: { accent: '#d9a441', glow: '#5a1030' },
    images: [NDEP_COVER],
    // Mesma data do livro (PRESALE_OPENS_AT). A data NÃO habilita compra: o botão só vira link quando a loja (WooCommerce) confirma
    // a abertura (loja.js). priceCents fica null de propósito: o preço vem da loja. O produto da loja deve ter este mesmo slug.
    preSale: { opensAt: PRESALE_OPENS_AT, timeConfirmed: true },
    pages: null,
    launch: null,
    size: null,
    priceCents: null,
    priceIsExample: false,
    purchasableInDemo: false,
    comingSoon: true,
    listed: false,
    artwork: 'cover',
    order: 5
  },
  {
    id: 'kit-zumbi-fisico',
    slug: 'kit-zumbi',
    sku: 'PENDENTE-KIT-ZUMBI',
    title: 'Kit Zumbi — Edição Brochura',
    author: 'Júlia Lopes',
    authorId: 'julia-lopes',
    series: null,
    volume: null,
    category: 'Dark Romance, Fantasia Sombria e Ficção',
    genres: ['Dark Romance', 'Fantasia Sombria', 'Ficção'],
    badge: 'Edição brochura · Pré-venda',
    tagline: 'Quantas vidas você tem para perder?',
    description: 'Quantas vidas você tem para perder?',
    details: '',
    synopsis: NDEP_SYNOPSIS,
    // Kit de Não Descanse em Paz. A capa oficial do livro é a única imagem disponível; a arte oficial do
    // kit e dos brindes deve ser cadastrada em images quando a editora enviar.
    kit: {
      bookSlug: 'nao-descanse-em-paz',
      bookTitle: 'Não Descanse em Paz',
      edition: 'Edição Brochura',
      frame: 'brochura',
      perks: [
      '1 pôster A3',
      '3 cards A6',
      'Photocard Hyuk',
      'Marcador ilustrado frente e verso'
      ]
    },
    binding: 'Capa brochura',
    edge: 'Sem pintura',
    language: 'Português',
    // Páginas, dimensões e ISBN desta edição: sem confirmação da editora (ver docs/FICHAS-TECNICAS.md). Não copie os do livro.
    tone: { accent: '#f18bb0', glow: '#8f1530' },
    images: [NDEP_COVER],
    // Mesma data do livro (PRESALE_OPENS_AT). A data NÃO habilita compra: o botão só vira link quando a loja (WooCommerce) confirma
    // a abertura (loja.js). priceCents fica null de propósito: o preço vem da loja. O produto da loja deve ter este mesmo slug.
    preSale: { opensAt: PRESALE_OPENS_AT, timeConfirmed: true },
    pages: null,
    launch: null,
    size: null,
    priceCents: null,
    priceIsExample: false,
    purchasableInDemo: false,
    comingSoon: true,
    listed: false,
    artwork: 'cover',
    order: 6
  }
]);
