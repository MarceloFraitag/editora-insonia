/* Página de produto reutilizável: produto.html?livro=slug
   Todos os dados vêm de catalog.js (livros, autoras e INSOMNIA_SITE).
   Funciona em hospedagem estática (GitHub Pages) porque o livro é escolhido pela query string. */
(() => {
  'use strict';

  const products = Array.isArray(window.INSOMNIA_CATALOG) ? window.INSOMNIA_CATALOG : [];
  const authors = window.INSOMNIA_AUTHORS || {};
  const site = window.INSOMNIA_SITE || { url: '', name: 'Editora Insônia' };
  const store = window.insomniaStore;
  const root = document.querySelector('#product-root');
  const breadcrumbCurrent = document.querySelector('#breadcrumb-current');
  if (!root) return;

  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const productUrl = (product) => `produto.html?livro=${encodeURIComponent(product.slug)}`;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');
  const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' });

  const bySlug = (value) => products.find((item) => item.slug === value);
  const genresOf = (item) => (item.genres?.length ? item.genres : [item.category].filter(Boolean));

  const slug = new URLSearchParams(location.search).get('livro');
  const product = products.find((item) => item.slug === slug);

  function setMeta(selector, attribute, value) {
    document.querySelector(selector)?.setAttribute(attribute, value);
  }

  // Para kits, o livro de origem entra na trilha: Início > Catálogo > Livro > Kit.
  function setBreadcrumb(label, parent) {
    if (!breadcrumbCurrent) return;
    breadcrumbCurrent.querySelector('[data-breadcrumb-parent]')?.remove();
    if (parent) {
      const item = document.createElement('li');
      item.className = 'breadcrumb-item';
      item.dataset.breadcrumbParent = '';
      item.innerHTML = `<a href="${productUrl(parent)}">${escape(parent.title)}</a>`;
      breadcrumbCurrent.before(item);
    }
    breadcrumbCurrent.innerHTML = `<span aria-current="page">${escape(label)}</span>`;
  }

  function describe(item) {
    const lead = [item.description, item.tagline].find((text) => text && text.trim());
    return `${item.title}, de ${item.author}${genresOf(item).length ? `: ${genresOf(item).join(', ').toLowerCase()}` : ''}.${lead ? ` ${lead}` : ''}`;
  }

  function parentOf(item) { return item.kit ? bySlug(item.kit.bookSlug) : null; }

  function absolute(path) { return `${site.url}/${path.replace(/^\//, '')}`; }

  // BreadcrumbList e Book só são emitidos com o endereço definitivo em INSOMNIA_SITE.url.
  function addStructuredData(item) {
    if (!site.url) return;
    const author = authors[item.authorId];
    const data = [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: absolute('index.html') },
          { '@type': 'ListItem', position: 2, name: 'Catálogo', item: absolute('index.html#catalogo') },
          ...(parentOf(item) ? [{ '@type': 'ListItem', position: 3, name: parentOf(item).title, item: absolute(productUrl(parentOf(item))) }] : []),
          { '@type': 'ListItem', position: parentOf(item) ? 4 : 3, name: item.title, item: absolute(productUrl(item)) }
        ]
      },
      {
        '@context': 'https://schema.org',
        '@type': item.kit ? 'Product' : 'Book',
        name: item.title,
        url: absolute(productUrl(item)),
        author: { '@type': 'Person', name: author?.name || item.author },
        publisher: { '@type': 'Organization', name: site.name },
        ...(genresOf(item).length ? { genre: genresOf(item) } : {}),
        ...(item.images?.[0] ? { image: absolute(item.images[0].src) } : {}),
        ...(item.description ? { description: item.description } : {})
        // offers fica de fora até haver preço e disponibilidade oficiais.
      }
    ];
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    document.head.append(script);
  }

  function renderNotFound() {
    document.title = `Livro não encontrado — ${site.name}`;
    setMeta('meta[name="description"]', 'content', 'O livro procurado não foi encontrado no catálogo da Editora Insônia.');
    setBreadcrumb('Livro não encontrado');
    const available = products.filter((item) => item.listed !== false);
    root.innerHTML = `
      <section class="product-page product-not-found section-wrap" aria-labelledby="not-found-title">
        <p class="eyebrow">Página não encontrada</p>
        <h1 id="not-found-title" class="product-title">Livro não encontrado</h1>
        <p class="product-lead">Não encontramos esse livro no catálogo. O endereço pode ter mudado ou estar incorreto.</p>
        <div class="product-actions-row">
          <a class="button button-primary" href="index.html#catalogo">Voltar ao catálogo <span aria-hidden="true">↗</span></a>
          <a class="text-link" href="index.html#inicio">Ir para o início <span aria-hidden="true">→</span></a>
        </div>
        ${available.length ? `<ul class="not-found-list" aria-label="Livros do catálogo">${available.map((item) => `<li><a class="text-link" href="${productUrl(item)}">${escape(item.title)}</a></li>`).join('')}</ul>` : ''}
      </section>`;
  }

  function imageMarkup(image, className, { eager = false, sizes = '' } = {}) {
    const srcset = image.srcset ? ` srcset="${escape(image.srcset)}" sizes="${escape(sizes)}"` : '';
    return `<img class="${className}" src="${escape(image.src)}"${srcset} width="${image.width}" height="${image.height}" alt="${escape(image.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  }

  function galleryMarkup(item) {
    const images = item.images || [];
    if (!images.length) return '';
    const [first] = images;
    const thumbs = images.length > 1 ? `<ul class="gallery-thumbs" aria-label="Imagens do livro">${images.map((image, index) => `
        <li><button class="gallery-thumb" type="button" data-thumb="${index}" aria-pressed="${index === 0}" aria-label="Ver imagem ${index + 1} de ${images.length}: ${escape(image.alt)}">
          <img src="${escape(image.src)}" width="${image.width}" height="${image.height}" alt="" loading="lazy" decoding="async">
        </button></li>`).join('')}</ul>` : '';
    return `
      <div class="product-gallery" data-gallery>
        <button class="gallery-stage" type="button" data-gallery-open aria-haspopup="dialog">
          ${imageMarkup(first, 'gallery-image', { eager: true, sizes: '(max-width:900px) 70vw, 460px' })}
          <span class="sr-only">Ampliar imagem</span>
          <span class="gallery-zoom" aria-hidden="true">Ampliar</span>
        </button>
        ${thumbs}
      </div>`;
  }

  // Estado de compra de um item em pré-venda, a partir do que a loja confirma (InsoniaLoja, loja.js). Nada é liberado
  // pelo relógio do aparelho: só a resposta do servidor da loja abre a compra.
  /**
   * @param {object} item Produto de catalog.js (o slug precisa existir também na loja).
   * @returns {{kind:'open'|'closed'|'scheduled'|'unavailable', text:string, state:string, url?:string, button?:string}}
   *   'open' só com loja conectada, venda aberta e produto comprável; 'closed' = esgotado/indisponível; 'scheduled' = antes da abertura;
   *   'unavailable' = data chegou, mas a loja não liberou ou não respondeu.
   */
  function saleStateOf(item) {
    const loja = window.InsoniaLoja;
    const shop = loja?.state;
    const offer = shop?.products?.[item.slug];
    if (shop?.canBuy && offer?.purchasable && offer.buyUrl) {
      return { kind: 'open', text: 'Pré-venda aberta. A compra é concluída na loja, com pagamento e entrega calculados no pedido.', state: 'available', url: offer.buyUrl, priceCents: offer.priceCents };
    }
    if (shop?.canBuy && offer && !offer.purchasable) {
      return { kind: 'closed', text: offer.inStock === false ? 'Esgotado no momento.' : 'Indisponível no momento.', state: 'soon', button: offer.inStock === false ? 'Esgotado' : 'Indisponível no momento' };
    }
    if (shop?.phase === 'scheduled') {
      const when = loja.formatOpening({ year: true });
      return { kind: 'scheduled', text: when ? `As compras abrem em ${when}.` : 'As compras ainda não abriram.', state: 'soon', button: when ? `Compra a partir de ${when.replace(', às ', ' às ')}` : 'Compra ainda indisponível' };
    }
    return { kind: 'unavailable', text: 'A data de abertura chegou, mas as compras por este site ainda não estão liberadas.', state: 'soon', button: 'Compra indisponível no momento' };
  }

  /** Texto e estado de disponibilidade do item (demonstração, pré-venda conforme a loja, ou aguardando chegada). */
  function availabilityOf(item) {
    if (item.purchasableInDemo) return { text: 'Disponível na sacola demonstrativa.', state: 'available' };
    if (item.preSale) return saleStateOf(item);
    return { text: 'Aguardando chegada. Preço, estoque e disponibilidade aguardam confirmação da editora.', state: 'soon' };
  }

  // Botão principal: link para a loja só com compra confirmada; nos demais estados, botão desativado com o motivo.
  function primaryActionMarkup(item) {
    const sale = saleStateOf(item);
    if (sale.kind === 'open') return `<a class="button button-primary product-buy-button" href="${escape(sale.url)}" data-buy-primary>Comprar <span aria-hidden="true">↗</span></a>`;
    return `<button class="button button-primary product-buy-button" type="button" disabled data-buy-primary>${escape(sale.button)}</button>`;
  }

  // Atualiza preço, aviso e botão quando o estado da loja muda (sem recriar o resto da página).
  function refreshBuy(item) {
    const area = root.querySelector('.product-buy');
    if (!area || item.purchasableInDemo || !item.preSale) return;
    const sale = saleStateOf(item);
    const price = area.querySelector('.product-price');
    const cents = item.priceCents ?? sale.priceCents ?? null;
    if (price) {
      price.textContent = cents === null ? 'A confirmar' : store.formatPrice(cents);
      price.classList.toggle('is-pending', cents === null);
    }
    const note = area.querySelector('.product-availability');
    if (note) {
      note.className = `product-availability is-${sale.state}`;
      note.lastChild.textContent = sale.text;
    }
    const current = area.querySelector('[data-buy-primary]');
    if (current) current.outerHTML = primaryActionMarkup(item);
  }

  function presaleMarkup(item) {
    if (!item.preSale) return '';
    return `
      <section class="product-presale" data-countdown data-countdown-product="${escape(item.slug)}" aria-labelledby="presale-title">
        <h2 class="presale-title" id="presale-title">Pré-venda</h2>
        <p class="presale-date">A partir de <time></time><span class="presale-pending" data-countdown-pending>Horário a confirmar pela editora</span></p>
        <div class="launch-timer" role="timer" aria-label="Tempo até a abertura da pré-venda" hidden>
          <div class="launch-unit"><span class="launch-number" data-countdown-unit="days">00</span><span class="launch-label">dias</span></div>
          <div class="launch-unit"><span class="launch-number" data-countdown-unit="hours">00</span><span class="launch-label">horas</span></div>
          <div class="launch-unit"><span class="launch-number" data-countdown-unit="minutes">00</span><span class="launch-label">minutos</span></div>
          <div class="launch-unit"><span class="launch-number" data-countdown-unit="seconds">00</span><span class="launch-label">segundos</span></div>
        </div>
        <p class="launch-status" role="status" data-countdown-status></p>
        <a class="text-link presale-guide-link" href="#como-funciona-pre-venda">Como funciona a pré-venda <span aria-hidden="true">↓</span></a>
      </section>`;
  }

  // Kit: dados da edição e relação completa dos brindes (kit.perks em catalog.js).
  function kitMarkup(item) {
    if (!item.kit) return '';
    const facts = [['Livro', item.kit.bookTitle], ['Acabamento', item.binding], ['Corte', item.edge]].filter(([, value]) => value);
    return `
      <section class="kit-contents" aria-labelledby="kit-contents-title">
        <h2 class="kit-contents-title" id="kit-contents-title">O que acompanha o kit</h2>
        <dl class="kit-facts">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
        <h3 class="kit-perks-title">Brindes</h3>
        <ul class="kit-perks">${item.kit.perks.map((perk) => `<li>${escape(perk)}</li>`).join('')}</ul>
      </section>`;
  }

  // Escolha de edição: o livro e os kits ligados a ele se apontam entre si.
  function editionsMarkup(item) {
    const book = item.kit ? bySlug(item.kit.bookSlug) : item;
    const kits = (book?.editions || []).map(bySlug).filter(Boolean);
    if (!kits.length) return '';
    const entries = [...(item.kit ? [book] : []), ...kits];
    return `
      <nav class="product-editions" aria-labelledby="editions-title">
        <h2 class="product-minor-title" id="editions-title">Edições de ${escape(book.title)}</h2>
        <ul class="editions-list">${entries.map((entry) => {
          const current = entry.id === item.id;
          const label = entry.kit ? entry.title : `${entry.title} · livro`;
          return `<li>${current ? `<span class="edition-link is-current" aria-current="page">${escape(label)}</span>` : `<a class="edition-link" href="${productUrl(entry)}">${escape(label)}</a>`}</li>`;
        }).join('')}</ul>
      </nav>`;
  }

  function buyMarkup(item) {
    const availability = availabilityOf(item);
    const shopCents = item.preSale ? saleStateOf(item).priceCents ?? null : null;
    const shownCents = item.priceCents ?? shopCents;
    const hasPrice = shownCents !== null && shownCents !== undefined;
    const price = hasPrice
      ? `<strong class="product-price">${escape(store.formatPrice(shownCents))}</strong>${item.priceIsExample ? '<small class="product-price-note">Preço ilustrativo</small>' : ''}`
      : '<strong class="product-price is-pending">A confirmar</strong>';
    // Só purchasableInDemo com preço recebe botão ativo.
    const canBuy = item.purchasableInDemo && item.priceCents !== null && item.priceCents !== undefined;
    const purchase = canBuy ? `
        <div class="quantity-controls product-quantity" role="group" aria-label="Quantidade de ${escape(item.title)}">
          <button type="button" data-qty="-1" aria-label="Diminuir quantidade">−</button>
          <output aria-label="Quantidade" data-qty-output>1</output>
          <button type="button" data-qty="1" aria-label="Aumentar quantidade">+</button>
        </div>
        <button class="button button-primary product-buy-button" type="button" data-add-to-cart>Adicionar à sacola <span aria-hidden="true">↗</span></button>`
      : item.preSale ? primaryActionMarkup(item)
      : '<button class="button button-primary product-buy-button" type="button" disabled data-buy-primary>Indisponível no momento</button>';
    return `
      <div class="product-buy">
        <div class="product-price-row"><span class="product-price-label">${item.kit ? 'Valor sem frete' : 'Preço'}</span>${price}</div>
        <p class="product-availability is-${availability.state}"><span class="availability-dot" aria-hidden="true"></span>${escape(availability.text)}</p>
        <div class="product-actions-row">
          ${purchase}
          <button class="button button-outline product-favorite" type="button" data-action="favorite" data-id="${escape(item.id)}" aria-pressed="false"></button>
        </div>
      </div>`;
  }

  function summaryMarkup(item) {
    const series = [item.series, item.volume].filter(Boolean).join(' · ');
    return `
      <div class="product-summary">
        ${series ? `<p class="product-eyebrow eyebrow">${escape(series)}</p>` : ''}
        ${item.badge ? `<p class="product-badge">${escape(item.badge)}</p>` : ''}
        <h1 class="product-title" id="product-title">${escape(item.title)}</h1>
        <p class="product-byline">por <a class="editorial-name" href="#sobre-autora" data-tab-link="author">${escape(item.author)}</a>${genresOf(item).map((genre) => `<span class="product-genre">${escape(genre)}</span>`).join('')}</p>
        ${item.description ? `<p class="product-lead">${escape(item.description)}</p>` : ''}
        ${kitMarkup(item)}
        ${presaleMarkup(item)}
        ${buyMarkup(item)}
        <div class="product-shipping" data-shipping-mount></div>
        ${editionsMarkup(item)}
      </div>`;
  }

  // Detalhes da edição: usa item.features (catalog.js) quando existir; senão deriva só do que já está cadastrado
  // (acabamento, corte e brindes do kit). Nada é inventado: sem dados confirmados, a seção não aparece.
  // Ícones: assets/icons/edicao/<icon>.svg (ver assets/icons/edicao/LEIAME.md).
  function featuresOf(item) {
    if (Array.isArray(item.features)) return item.features;
    const list = [];
    if (item.binding) list.push({ icon: 'book', label: 'Acabamento', title: item.binding });
    if (item.edge) list.push({ icon: 'eye', label: 'Corte', title: item.edge });
    if (item.kit?.perks?.length) list.push({ icon: 'spell-book', label: 'Acompanha', title: 'Brindes do kit', text: 'Veja a relação completa em “O que acompanha o kit”.' });
    return list;
  }

  function featuresMarkup(item) {
    const features = featuresOf(item).filter((feature) => feature?.title);
    if (!features.length) return '';
    return `
      <section class="edition-details" aria-labelledby="edition-details-title">
        <h2 class="edition-details-title" id="edition-details-title">Detalhes da edição</h2>
        <ul class="edition-features">${features.map((feature) => `
          <li class="edition-feature">
            ${feature.icon ? `<span class="edition-icon" data-icon="${escape(feature.icon)}" aria-hidden="true"></span>` : ''}
            ${feature.label ? `<span class="edition-feature-label">${escape(feature.label)}</span>` : ''}
            <h3 class="edition-feature-title">${escape(feature.title)}</h3>
            ${feature.text ? `<p class="edition-feature-text">${escape(feature.text)}</p>` : ''}
          </li>`).join('')}</ul>
      </section>`;
  }

  function synopsisMarkup(item) {
    const paragraphs = item.synopsis ? String(item.synopsis).split(/\n{2,}/).map((text) => `<p>${escape(text)}</p>`).join('') : '';
    const tropes = item.tropes?.length ? `<ul class="trope-list" aria-label="Temas do livro">${item.tropes.map((trope) => `<li>${escape(trope)}</li>`).join('')}</ul>` : '';
    return paragraphs
      ? `<div class="product-prose">${paragraphs}</div>${tropes}`
      : `<p class="pending-note">A sinopse oficial completa será divulgada pela editora.</p>${tropes}`;
  }

  // data-author liga o emblema ao enquadramento individual de styles.css (.author-emblem[data-author="..."]).
  function emblemMarkup(author, authorId) {
    if (author?.icon) {
      const { webp, src, width, height } = author.icon;
      return `<span class="author-emblem"${authorId ? ` data-author="${escape(authorId)}"` : ''}><picture>${webp ? `<source srcset="${escape(webp)}" type="image/webp">` : ''}<img src="${escape(src)}" width="${width}" height="${height}" alt="" loading="lazy" decoding="async"></picture></span>`;
    }
    return '<span class="author-emblem is-placeholder"></span>';
  }

  function authorMarkup(item) {
    const author = authors[item.authorId];
    const name = author?.name || item.author;
    const others = products.filter((other) => other.authorId === item.authorId && other.id !== item.id && other.listed !== false);
    return `
      <div class="product-author-box">
        <span class="author-frame" aria-hidden="true">${emblemMarkup(author, item.authorId)}</span>
        <div class="product-author-text">
          <h3 class="product-subtitle">${escape(name)}</h3>
          ${author?.bio?.length ? [].concat(author.bio).map((text) => `<p>${escape(text)}</p>`).join('') : '<p class="pending-note">Biografia oficial em breve.</p>'}
          ${author?.icon?.credit ? `<p class="author-credit">Ícone: ${escape(author.icon.credit)}.</p>` : ''}
          <p class="product-author-links">
            ${author?.instagram ? `<a class="text-link" href="${escape(author.instagram)}" aria-label="Instagram de ${escape(name)}">Instagram <span aria-hidden="true">↗</span></a>` : ''}
            <a class="text-link" href="index.html#autoras">Conheça nossas autoras <span aria-hidden="true">→</span></a>
          </p>
          ${others.length ? `<h4 class="product-minor-title">Outros livros de ${escape(name)}</h4><ul class="author-books">${others.map((other) => `<li><a class="text-link" href="${productUrl(other)}">${escape(other.title)}</a></li>`).join('')}</ul>` : ''}
        </div>
      </div>`;
  }

  // "10/12/2026 às 10h", sempre no horário de Brasília (independe do fuso e do relógio do aparelho).
  function preSaleLabel(item) {
    const opens = Date.parse(item.preSale?.opensAt);
    if (!Number.isFinite(opens) || item.preSale?.timeConfirmed === false) return null;
    const parts = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(opens)).map((part) => [part.type, part.value]));
    const time = parts.minute === '00' ? `${Number(parts.hour)}h` : `${Number(parts.hour)}h${parts.minute}`;
    return `${parts.day}/${parts.month}/${parts.year} às ${time}`;
  }

  // Ficha técnica: só entram as linhas com dado confirmado em catalog.js (nada de "A confirmar" em linha vazia).
  // As pendências de cada edição estão em docs/FICHAS-TECNICAS.md.
  function specsMarkup(item) {
    const known = (value) => (value === null || value === undefined || value === '' ? null : value);
    const rows = [
      ['Título', item.kit?.bookTitle || item.title],
      ['Edição', known(item.kit?.edition)],
      ['Autora', item.author],
      ['Editora', site.name],
      ['Gêneros', genresOf(item).join(', ') || null],
      ['ISBN', known(item.isbn)],
      ['Número de páginas', known(item.pages)],
      ['Formato', item.kit ? 'Kit com livro físico e brindes' : 'Livro físico'],
      ['Dimensões', known(item.size)],
      ['Acabamento', known(item.binding)],
      ['Corte', known(item.edge)],
      ['Idioma', known(item.language)],
      ['Pré-venda', preSaleLabel(item)],
      ['Data de lançamento', item.preSale ? null : known(item.launch)]
    ].filter(([, value]) => value);
    return `<dl class="spec-list">${rows.map(([name, value]) => `<div class="spec-row"><dt>${name}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
  }

  function tabsMarkup(item) {
    const tabs = [
      { id: 'sinopse', label: 'Sinopse', body: synopsisMarkup(item) },
      { id: 'sobre-autora', label: 'Sobre a autora', body: authorMarkup(item) },
      { id: 'ficha-tecnica', label: 'Ficha técnica', body: specsMarkup(item) }
    ];
    return `
      <section class="product-info" aria-label="Informações do livro">
        <div class="tab-list" role="tablist" aria-label="Informações complementares">
          ${tabs.map((tab, index) => `<button class="tab" type="button" role="tab" id="tab-${tab.id}" data-tab="${tab.id}" aria-controls="panel-${tab.id}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${tab.label}</button>`).join('')}
        </div>
        ${tabs.map((tab, index) => `<div class="tab-panel" role="tabpanel" id="panel-${tab.id}" aria-labelledby="tab-${tab.id}" tabindex="0"${index === 0 ? '' : ' hidden'}>${tab.body}</div>`).join('')}
      </section>`;
  }

  function setupTabs() {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const select = (tab, { focus = false } = {}) => {
      tabs.forEach((other) => {
        const active = other === tab;
        other.setAttribute('aria-selected', String(active));
        other.tabIndex = active ? 0 : -1;
        root.querySelector(`#${other.getAttribute('aria-controls')}`).hidden = !active;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (event) => {
        const last = tabs.length - 1;
        const target = { ArrowRight: tabs[index === last ? 0 : index + 1], ArrowLeft: tabs[index === 0 ? last : index - 1], Home: tabs[0], End: tabs[last] }[event.key];
        if (!target) return;
        event.preventDefault();
        select(target, { focus: true });
      });
    });
    const openById = (id) => {
      const tab = tabs.find((item) => item.dataset.tab === id);
      if (!tab) return false;
      select(tab);
      tab.closest('.product-info').scrollIntoView({ block: 'start', behavior: scrollBehavior() });
      return true;
    };
    // O nome da autora e links #sinopse, #sobre-autora e #ficha-tecnica abrem a aba correspondente.
    root.addEventListener('click', (event) => {
      if (!event.target.closest('[data-tab-link]')) return;
      event.preventDefault();
      openById('sobre-autora');
      history.replaceState(null, '', '#sobre-autora');
    });
    openById(location.hash.slice(1));
  }

  function setupGallery(item) {
    const gallery = root.querySelector('[data-gallery]');
    if (!gallery) return;
    const images = item.images;
    const stage = gallery.querySelector('.gallery-stage');
    const stageImage = gallery.querySelector('.gallery-image');
    const thumbs = [...gallery.querySelectorAll('[data-thumb]')];
    let current = 0;

    function show(index) {
      current = (index + images.length) % images.length;
      const image = images[current];
      stageImage.src = image.src;
      if (image.srcset) stageImage.srcset = image.srcset; else stageImage.removeAttribute('srcset');
      stageImage.width = image.width;
      stageImage.height = image.height;
      stageImage.alt = image.alt;
      thumbs.forEach((thumb, i) => thumb.setAttribute('aria-pressed', String(i === current)));
    }
    thumbs.forEach((thumb) => thumb.addEventListener('click', () => show(Number(thumb.dataset.thumb))));

    // Ampliação em <dialog> modal: foco preso, Escape e retorno do foco são nativos.
    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', `Imagem ampliada: ${item.title}`);
    const multiple = images.length > 1;
    dialog.innerHTML = `
      <button class="lightbox-close icon-button" type="button" aria-label="Fechar imagem ampliada">×</button>
      <figure class="lightbox-figure"><img class="lightbox-image" alt=""><figcaption class="lightbox-caption"></figcaption></figure>
      ${multiple ? '<button class="lightbox-nav lightbox-prev" type="button" aria-label="Imagem anterior">‹</button><button class="lightbox-nav lightbox-next" type="button" aria-label="Próxima imagem">›</button>' : ''}`;
    document.body.append(dialog);
    const big = dialog.querySelector('.lightbox-image');
    const caption = dialog.querySelector('.lightbox-caption');

    function fill() {
      const image = images[current];
      big.src = image.src;
      big.width = image.width;
      big.height = image.height;
      big.alt = image.alt;
      caption.textContent = multiple ? `${current + 1} de ${images.length}. ${image.alt}` : image.alt;
    }
    stage.addEventListener('click', () => { fill(); dialog.showModal(); document.body.classList.add('is-locked'); });
    dialog.addEventListener('close', () => document.body.classList.remove('is-locked'));
    dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    if (multiple) {
      const step = (delta) => { show(current + delta); fill(); };
      dialog.querySelector('.lightbox-prev').addEventListener('click', () => step(-1));
      dialog.querySelector('.lightbox-next').addEventListener('click', () => step(1));
      dialog.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') step(-1);
        else if (event.key === 'ArrowRight') step(1);
      });
    }
  }

  // Favoritos e sacola continuam gerenciados por script.js; aqui só refletimos o estado no botão.
  function setupStore(item) {
    const favorite = root.querySelector('.product-favorite');
    const paint = () => {
      const saved = store.isFavorite(item.id);
      favorite.setAttribute('aria-pressed', String(saved));
      favorite.innerHTML = `<span aria-hidden="true">${saved ? '♥' : '♡'}</span> ${saved ? 'Nos favoritos' : 'Favoritar'}`;
      favorite.setAttribute('aria-label', `${saved ? 'Remover' : 'Adicionar'} ${item.title} ${saved ? 'dos' : 'aos'} favoritos`);
    };
    paint();
    document.addEventListener('insomnia:statechange', paint);

    const add = root.querySelector('[data-add-to-cart]');
    if (add) {
      const output = root.querySelector('[data-qty-output]');
      let quantity = 1;
      root.querySelectorAll('[data-qty]').forEach((button) => button.addEventListener('click', () => {
        quantity = Math.min(99, Math.max(1, quantity + Number(button.dataset.qty)));
        output.textContent = String(quantity);
      }));
      add.addEventListener('click', () => store.addItem(item.id, add, quantity));
    }
  }

  function renderProduct(item) {
    document.title = `${item.title}${item.author ? ` — ${item.author}` : ''} | ${site.name}`;
    const description = describe(item);
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', document.title);
    setMeta('meta[property="og:description"]', 'content', description);
    setBreadcrumb(item.title, parentOf(item));

    root.innerHTML = `
      <article class="product-page section-wrap" aria-labelledby="product-title" data-product="${escape(item.slug)}">
        <div class="product-main">
          ${galleryMarkup(item)}
          ${summaryMarkup(item)}
        </div>
        ${featuresMarkup(item)}
        ${tabsMarkup(item)}
        ${item.preSale ? '<section class="product-presale-guide" id="como-funciona-pre-venda" data-presale-guide></section>' : ''}
      </article>`;

    const page = root.querySelector('.product-page');
    if (item.kit?.frame) page.dataset.edition = item.kit.frame;
    if (item.tone?.accent) page.style.setProperty('--product-accent', item.tone.accent);
    if (item.tone?.glow) page.style.setProperty('--product-glow', item.tone.glow);

    window.InsoniaFrete?.mount(root.querySelector('[data-shipping-mount]'), { slug: item.slug });
    window.addEventListener('insonia:loja', () => refreshBuy(item));
    window.InsoniaPreVenda?.mount(root.querySelector('[data-presale-guide]'));
    setupGallery(item);
    setupTabs();
    setupStore(item);
    addStructuredData(item);
  }

  if (product) renderProduct(product); else renderNotFound();
})();
