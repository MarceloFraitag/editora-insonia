// Dados centrais do site: configuração, autoras e livros (também usados pela página de produto).
// Para cadastrar um livro novo, copie um item de INSOMNIA_CATALOG e preencha os campos; os campos
// sem informação confirmada ficam como null e a página exibe "A confirmar". Veja o README.

// Endereço definitivo do site (sem barra final). Enquanto estiver vazio, a página de produto não
// emite os dados estruturados (BreadcrumbList e Book), que exigem URLs absolutas.
window.INSOMNIA_SITE = Object.freeze({ url: '', name: 'Editora Insônia' });

// Autoras: única fonte das biografias oficiais (home e página de produto leem daqui).
// bio é uma lista de parágrafos, na ordem e com o texto fornecido pela editora.
// Imagem (icon) é opcional; sem ela, as páginas usam o monograma da editora.
window.INSOMNIA_AUTHORS = Object.freeze({
  'julia-lopes': {
    name: 'Júlia Lopes',
    bio: [
      'Júlia Lopes descobriu cedo que inventar histórias era mais divertido do que viver a realidade. Afinal, ceifadores, demônios e vampiros só existem dentro das páginas. Aos onze anos, ela já escrevia fanfics de Supernatural com Dean Winchester e, até hoje, suas histórias têm alguma referência à série. Mais que tudo, ela ama um enemies to lovers, mocinhas malucas e cenários góticos.'
    ],
    icon: null,
    instagram: null
  },
  'raissa-sodre': {
    name: 'Raissa Sodré',
    bio: [
      'Raissa Sodré é maranhense e apaixonada por romances desde a adolescência. Aos 13 anos, começou a escrever fanfics e encontrou nas palavras uma forma de dar vida aos sentimentos e criar seus próprios mundos.',
      'Quando não está escrevendo, provavelmente irá encontrá-la ouvindo BTS, maratonando animes ou explorando o universo geek.',
      'Fã de um bom clichê, ela transforma situações simples em histórias que encantam os leitores pela leveza da narrativa e pela intensidade das emoções.'
    ],
    icon: null,
    instagram: null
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
    category: 'Romantasia dark',
    badge: 'Próximo lançamento · Pré-venda',
    tagline: 'Quantas vidas você tem para perder?',
    description: 'Quantas vidas você tem para perder?',
    details: '',
    synopsis: null,
    tone: { accent: '#f18bb0', glow: '#8f1530' },
    images: [
      {
        src: 'assets/NDEP-CAPA.webp',
        srcset: 'assets/NDEP-CAPA-900.webp 900w, assets/NDEP-CAPA.webp 1750w',
        width: 1750,
        height: 2527,
        alt: 'Capa de Não Descanse em Paz, de Júlia Lopes: uma mulher sentada sobre uma lápide acende um isqueiro em uma floresta vermelha.'
      }
    ],
    // Única fonte da data da pré-venda: usada pela página inicial e pela página do produto.
    // Horário provisório (00h00 de Brasília), sujeito à confirmação da editora.
    preSale: { opensAt: '2026-12-12T00:00:00-03:00', timeConfirmed: false },
    pages: null,
    launch: null,
    size: null,
    priceCents: null,
    priceIsExample: false,
    purchasableInDemo: false,
    comingSoon: true,
    listed: false,
    artwork: 'cover',
    order: 4
  }
]);
