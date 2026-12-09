/* Estado público da loja: uma única fonte para o banner de "Pré-venda aberta", a contagem regressiva, o FAQ, o botão
   de compra e o frete.

   Regras:
   - Quem decide se a venda está aberta é o servidor da loja (WooCommerce, via plugin insonia-loja.php), nunca o relógio
     do aparelho. Sem resposta válida do servidor, o estado nunca é "open" (falha segura).
   - O relógio usado por todos é o do servidor: now() = Date.now() + diferença medida na última resposta. Sem servidor
     conectado, usa-se o relógio do aparelho só para a contagem informativa.
   - Fases: 'scheduled' (antes da abertura), 'open' (compra liberada), 'unavailable' (a data chegou, mas a operação não está
     liberada ou a loja não respondeu).
   Quem precisar reagir escuta o evento 'insonia:loja' ou usa InsoniaLoja.onChange(). */
(() => {
  'use strict';

  const config = window.INSOMNIA_LOJA || {};
  const catalog = Array.isArray(window.INSOMNIA_CATALOG) ? window.INSOMNIA_CATALOG : [];
  const MAX_DELAY = 2 ** 31 - 1;
  const PHASES = ['scheduled', 'open', 'unavailable'];

  let apiOrigin = '';
  let apiBase = '';
  try {
    const url = new URL(String(config.apiBase || ''));
    // Em produção a API precisa de HTTPS; http só é aceito para o próprio computador (testes locais).
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol === 'https:' || (url.protocol === 'http:' && local)) {
      apiOrigin = url.origin;
      apiBase = url.href.replace(/\/+$/, '');
    }
  } catch { /* sem API configurada */ }

  // Abertura segundo o catálogo (mesma data que alimenta a contagem). O servidor, quando conectado, tem a palavra final.
  const catalogOpens = Math.min(...catalog.map((book) => Date.parse(book.preSale?.opensAt)).filter(Number.isFinite));

  const state = {
    connected: false,
    error: false,
    loaded: !apiBase, // sem API não há o que carregar
    phase: 'scheduled',
    canBuy: false,
    shippingQuote: false,
    opensAt: Number.isFinite(catalogOpens) ? catalogOpens : null,
    offset: 0,
    source: 'device',
    products: {},
    links: {}
  };

  const listeners = new Set();
  const now = () => Date.now() + state.offset;

  /**
   * Sem servidor conectado, deduz a fase só para fins informativos: antes da data 'scheduled', depois 'unavailable'.
   * Nunca produz 'open' nem libera compra (falha segura). Com servidor conectado, a fase vem da resposta.
   */
  function derive() {
    if (!state.connected) {
      state.phase = state.opensAt !== null && now() < state.opensAt ? 'scheduled' : 'unavailable';
      if (state.opensAt === null) state.phase = 'unavailable';
      state.canBuy = false;
      state.shippingQuote = false;
    }
  }

  /** Avisa os ouvintes (onChange) e dispara o evento 'insonia:loja' com uma cópia do estado. Um ouvinte com erro não afeta os demais. */
  function notify() {
    derive();
    const snapshot = api.state;
    listeners.forEach((listener) => { try { listener(snapshot); } catch { /* um ouvinte com erro não derruba os outros */ } });
    window.dispatchEvent(new CustomEvent('insonia:loja', { detail: snapshot }));
  }

  // Só links da própria loja (mesma origem da API) são aceitos; qualquer outro endereço vindo da resposta é ignorado.
  /**
   * @param {string} value Endereço vindo da API.
   * @returns {string|null} URL absoluta se for da mesma origem da API; senão null (protege contra resposta adulterada).
   */
  function safeLink(value) {
    try {
      const url = new URL(String(value), apiOrigin);
      return url.origin === apiOrigin ? url.href : null;
    } catch { return null; }
  }

  /**
   * Valida e incorpora a resposta de GET /loja. Lança erro se a fase ou serverTimeMs forem inválidos (o chamador então fecha a loja).
   * @param {object} data Resposta JSON da API (ver api_loja em insonia-loja.php).
   * @param {number} sentAt Date.now() antes do pedido.
   * @param {number} receivedAt Date.now() após a resposta; a hora do servidor é comparada com o ponto médio para medir a diferença de relógio.
   */
  function accept(data, sentAt, receivedAt) {
    const phase = data?.sales?.state;
    const serverMs = Number(data?.serverTimeMs);
    if (!PHASES.includes(phase) || !Number.isFinite(serverMs)) throw new Error('resposta inválida');
    state.offset = serverMs - (sentAt + receivedAt) / 2;
    state.connected = true;
    state.error = false;
    state.source = 'server';
    const opens = Date.parse(data?.preSale?.opensAt);
    if (Number.isFinite(opens)) state.opensAt = opens;
    state.phase = phase;
    state.canBuy = phase === 'open' && data.sales.open === true;
    state.shippingQuote = data?.shipping?.quote === true;
    state.links = Object.fromEntries(Object.entries(data.links || {}).map(([key, link]) => [key, safeLink(link)]));
    state.products = Object.fromEntries(Object.entries(data.products || {}).map(([slug, item]) => [slug, {
      purchasable: item?.purchasable === true,
      inStock: item?.inStock !== false,
      priceCents: Number.isInteger(item?.priceCents) ? item.priceCents : null,
      buyUrl: item?.purchasable === true ? safeLink(item.buyUrl) : null
    }]));
    if (state.canBuy && !Object.values(state.products).some((item) => item.purchasable && item.buyUrl)) state.canBuy = false;
  }

  let timer = 0;
  let failures = 0;
  let inflight = null;

  /**
   * Agenda a próxima consulta: perto da abertura (até 10 min, com atraso aleatório para não sobrecarregar o servidor no minuto da abertura),
   * a cada 2 min depois, e com espera crescente (até 5 min) em caso de falha. Sem API, só agenda a virada da fase informativa.
   */
  function plan() {
    window.clearTimeout(timer);
    // Sem servidor conectado (sem API ou com falha) a fase muda sozinha quando a data chegar pelo relógio do aparelho.
    const untilOpening = state.opensAt !== null ? state.opensAt - now() + 50 : Infinity;
    if (!apiBase) {
      if (!state.connected && untilOpening > 0 && Number.isFinite(untilOpening)) timer = window.setTimeout(notify, Math.min(untilOpening, MAX_DELAY));
      return;
    }
    let delay;
    if (state.error) {
      delay = Math.min(300000, 15000 * 2 ** Math.min(failures, 5));
      if (untilOpening > 0) delay = Math.min(delay, untilOpening);
    } else if (state.phase === 'scheduled' && state.opensAt !== null) delay = Math.min(state.opensAt - now() + Math.random() * 2500, 600000);
    else delay = 120000;
    timer = window.setTimeout(state.error && delay === untilOpening ? () => { notify(); plan(); } : refresh, Math.min(Math.max(delay, 1000), MAX_DELAY));
  }

  /**
   * Consulta a API da loja (uma por vez). Qualquer falha (rede, HTTP, JSON inválido, tempo esgotado) marca a loja como não conectada:
   * nada é liberado sem resposta válida.
   * @returns {Promise<object>} Estado atual.
   */
  async function refresh() {
    if (!apiBase) { notify(); return state; }
    if (inflight) return inflight;
    inflight = (async () => {
      const controller = new AbortController();
      const abort = window.setTimeout(() => controller.abort(), Number(config.timeoutMs) || 6000);
      const sentAt = Date.now();
      try {
        // Sem "cache: no-store": esse modo faria o navegador pedir autorização extra (preflight) a cada consulta. A API já
        // responde com Cache-Control: no-store, então nada fica guardado.
        const response = await fetch(`${apiBase}/loja`, { credentials: 'omit', signal: controller.signal, headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`http ${response.status}`);
        accept(await response.json(), sentAt, Date.now());
        failures = 0;
      } catch {
        failures += 1;
        state.error = true;
        state.connected = false; // sem resposta válida nada é liberado
        state.source = 'device';
        state.offset = 0;
      } finally {
        window.clearTimeout(abort);
        state.loaded = true;
        inflight = null;
        notify();
        plan();
      }
      return state;
    })();
    return inflight;
  }

  // "10/12, às 10h" no horário de Brasília (texto do FAQ e dos botões; vem sempre da data do catálogo).
  function formatOpening({ year = false } = {}) {
    if (state.opensAt === null) return '';
    const parts = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(state.opensAt)).map((part) => [part.type, part.value]));
    const time = parts.minute === '00' ? `${Number(parts.hour)}h` : `${Number(parts.hour)}h${parts.minute}`;
    return `${parts.day}/${parts.month}${year ? `/${parts.year}` : ''}, às ${time}`;
  }

  const api = {
    get state() { return { ...state, products: { ...state.products }, links: { ...state.links } }; },
    now,
    refresh,
    formatOpening,
    onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    /** Alguma peça da pré-venda pode ser comprada agora (servidor confirmou)? */
    canBuyAny() { return state.canBuy; },
    /** Endereço de compra de um produto (slug do site = slug do produto no WooCommerce) ou null. */
    buyUrl(slug) { return state.canBuy ? state.products[slug]?.buyUrl || null : null; },
    link(name) { return state.links[name] || null; },
    apiBase() { return apiBase; }
  };

  Object.defineProperty(window, 'InsoniaLoja', { value: Object.freeze(api), enumerable: true });

  derive();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && apiBase) refresh(); });
  if (apiBase) refresh(); else { notify(); plan(); }
})();
