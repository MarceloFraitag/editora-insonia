/* Seção de autoras: recolhida até que a pessoa peça para ver, com um cartão por autora
   e uma biografia por vez. As animações de altura são feitas em CSS (grid 0fr → 1fr) e o
   conteúdo recolhido fica com visibility:hidden, fora da tabulação e da leitura de tela. */
(() => {
  'use strict';

  const section = document.querySelector('#autoras');
  const toggle = document.querySelector('#authors-toggle');
  const collapse = document.querySelector('#authors-collapse');
  const panel = document.querySelector('#authors-panel');
  if (!section || !toggle || !collapse || !panel) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');
  const isOpen = () => section.classList.contains('is-open');

  // Biografias oficiais: vêm de INSOMNIA_AUTHORS (catalog.js), uma fonte única para o site.
  const authorData = window.INSOMNIA_AUTHORS || {};
  section.querySelectorAll('[data-author-bio]').forEach((slot) => {
    const paragraphs = authorData[slot.dataset.authorBio]?.bio;
    if (!Array.isArray(paragraphs) || !paragraphs.length) return;
    slot.replaceChildren(...paragraphs.map((text) => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      return paragraph;
    }));
  });

  const cardButtons = Array.from(section.querySelectorAll('.author-card-button'));
  const bioOf = (button) => document.getElementById(button.getAttribute('aria-controls'));

  function setBio(button, open) {
    const text = button.querySelector('.author-more-text');
    button.setAttribute('aria-expanded', String(open));
    bioOf(button)?.classList.toggle('is-open', open);
    if (text) text.textContent = open ? text.dataset.open : text.dataset.closed;
  }

  function selectAuthor(button) {
    const willOpen = button.getAttribute('aria-expanded') !== 'true';
    cardButtons.forEach((other) => setBio(other, other === button && willOpen));
    if (willOpen) bioOf(button)?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
  }

  function closeBios() { cardButtons.forEach((button) => setBio(button, false)); }

  function setOpen(open) {
    if (!open) closeBios();
    section.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  // Ao recolher pelo botão do fim do painel, o foco volta ao acionamento visível.
  function closeAndReturn() {
    setOpen(false);
    toggle.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
    toggle.focus({ preventScroll: true });
  }
  collapse.addEventListener('click', closeAndReturn);

  cardButtons.forEach((button) => button.addEventListener('click', () => selectAuthor(button)));

  panel.addEventListener('click', (event) => {
    const close = event.target.closest('[data-author-close]');
    if (!close) return;
    const button = cardButtons.find((item) => bioOf(item)?.contains(close));
    if (!button) return;
    setBio(button, false);
    button.focus();
  });

  // Escape fecha primeiro a biografia aberta e, em seguida, a seção inteira.
  panel.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen() || document.body.classList.contains('is-locked')) return;
    event.stopPropagation();
    const openButton = cardButtons.find((item) => item.getAttribute('aria-expanded') === 'true');
    if (openButton && bioOf(openButton).contains(document.activeElement)) {
      setBio(openButton, false);
      openButton.focus();
    } else {
      closeAndReturn();
    }
  });

  // Links internos para #autoras ou #autora abrem o painel antes da rolagem.
  function revealFromHash() {
    if (location.hash !== '#autoras' && location.hash !== '#autora') return false;
    setOpen(true);
    return true;
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href="#autoras"], a[href="#autora"]');
    if (!link) return;
    event.preventDefault();
    setOpen(true);
    history.pushState(null, '', '#autoras');
    section.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
  });

  window.addEventListener('hashchange', () => {
    if (revealFromHash()) section.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
  });
  revealFromHash();
})();
