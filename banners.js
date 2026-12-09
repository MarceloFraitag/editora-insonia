/* Banners oficiais da pré-venda (home).
   - Slides com data-banner-opens-product nascem com `hidden` e só aparecem quando a loja confirma que a compra está aberta
     (InsoniaLoja, loja.js): data chegou no relógio do SERVIDOR, chave de vendas ligada, pagamento e entrega configurados.
     Antes disso, ou sem resposta da loja, o banner "Pré-venda aberta" permanece oculto (falha segura), mesmo depois de
     10/12/2026 às 10h. Se a loja fechar de novo, o banner volta a ser ocultado.
   - Carrossel simples, sem rotação automática: rolagem horizontal com scroll-snap (gesto no celular), setas e pontos.
   A contagem regressiva (countdown.js) usa o mesmo relógio (InsoniaLoja.now()). */
(() => {
  'use strict';

  const root = document.querySelector('[data-banners]');
  const track = root?.querySelector('[data-banners-track]');
  if (!root || !track) return;

  const slides = [...track.querySelectorAll('.banner-slide')];
  const controls = root.querySelector('[data-banners-controls]');
  const dotsBox = root.querySelector('[data-banner-dots]');
  const prev = root.querySelector('[data-banner-prev]');
  const next = root.querySelector('[data-banner-next]');
  const loja = window.InsoniaLoja;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const visible = () => slides.filter((slide) => !slide.hidden);
  const gated = (slide) => slide.hasAttribute('data-banner-opens-product');

  let dots = [];
  let current = 0;

  function currentSlide() {
    const list = visible();
    return list[Math.min(current, list.length - 1)];
  }

  function paint() {
    dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === current)));
  }

  function build() {
    const list = visible();
    const many = list.length > 1;
    controls.hidden = !many;
    dotsBox.replaceChildren(...list.map((slide, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'banner-dot';
      dot.setAttribute('aria-label', `Ir para o banner ${index + 1} de ${list.length}: ${slide.getAttribute('aria-label')}`);
      dot.addEventListener('click', () => go(index));
      return dot;
    }));
    dots = [...dotsBox.children];
    current = Math.min(current, list.length - 1);
    paint();
  }

  function go(index, { instant = false } = {}) {
    const total = visible().length;
    if (!total) return;
    current = (index + total) % total;
    track.scrollTo({ left: current * track.clientWidth, behavior: instant || reducedMotion.matches ? 'auto' : 'smooth' });
    paint();
  }

  // A posição segue o gesto do leitor (rolagem por toque ou trackpad).
  let frame = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const index = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (index !== current && index < visible().length) { current = index; paint(); }
    });
  }, { passive: true });

  // Ao girar a tela ou redimensionar, o slide atual continua alinhado.
  new ResizeObserver(() => { track.scrollLeft = current * track.clientWidth; }).observe(track);

  prev?.addEventListener('click', () => go(current - 1));
  next?.addEventListener('click', () => go(current + 1));

  // Mostra os slides condicionados só com a compra confirmada pela loja; devolve true se algo mudou.
  function sync() {
    const open = loja?.state.canBuy === true;
    let changed = false;
    for (const slide of slides) {
      if (gated(slide) && slide.hidden === open) { slide.hidden = !open; changed = true; }
    }
    return changed;
  }

  // Enquanto o leitor não interagiu, o banner principal entra já à vista; depois disso, o slide atual não sai da tela.
  let touched = false;
  const touch = () => { touched = true; };
  track.addEventListener('pointerdown', touch, { passive: true });
  track.addEventListener('keydown', touch);
  controls?.addEventListener('click', touch);

  function reveal() {
    const keep = currentSlide();
    if (!sync()) return;
    build();
    go(touched ? Math.max(0, visible().indexOf(keep)) : 0, { instant: true });
  }

  sync();
  build();
  window.addEventListener('insonia:loja', reveal);
})();
