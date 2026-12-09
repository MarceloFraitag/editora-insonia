/* Perguntas frequentes: acordeão acessível.
   Cada pergunta é um <button aria-expanded aria-controls> dentro de um <h3>; a resposta é uma região ligada ao botão.
   Teclado: Enter e Espaço (nativos do botão) abrem e fecham; setas para cima e para baixo, Home e End movem o foco
   entre as perguntas. Vários itens podem ficar abertos ao mesmo tempo. Sem este script, as respostas ficam visíveis.

   Respostas condicionadas ao estado real da operação (InsoniaLoja, loja.js):
   - [data-faq-when="scheduled|open|unavailable"]: só a variante da fase atual fica visível;
   - [data-faq-ship="on|off"]: variante conforme o cálculo de frete esteja disponível ou não;
   - [data-opening]: recebe "10/12, às 10h" a partir da data do catálogo (mesma da contagem regressiva).
   Sem resposta da loja, vale a data: antes da abertura "scheduled"; depois dela, "unavailable" (nunca "open" sem confirmação). */
(() => {
  'use strict';

  const loja = window.InsoniaLoja;
  /** Mostra só a variante de resposta da fase atual da loja e preenche a data de abertura. Roda a cada mudança de estado. */
  function applyState() {
    if (!loja) return;
    const { phase, shippingQuote } = loja.state;
    const opening = loja.formatOpening();
    document.querySelectorAll('[data-faq-when]').forEach((node) => { node.hidden = node.dataset.faqWhen !== phase; });
    document.querySelectorAll('[data-faq-ship]').forEach((node) => { node.hidden = (node.dataset.faqShip === 'on') !== shippingQuote; });
    if (opening) document.querySelectorAll('[data-opening]').forEach((node) => { node.textContent = opening; });
  }
  applyState();
  window.addEventListener('insonia:loja', applyState);

  document.querySelectorAll('[data-faq]').forEach((list) => {
    const items = [...list.querySelectorAll('.faq-item')];
    const triggers = items.map((item) => item.querySelector('.faq-trigger')).filter(Boolean);
    if (!triggers.length) return;

    const set = (item, open) => {
      item.classList.toggle('is-open', open);
      item.querySelector('.faq-trigger').setAttribute('aria-expanded', String(open));
    };

    list.classList.add('is-ready');
    items.forEach((item) => set(item, false));

    list.addEventListener('click', (event) => {
      const trigger = event.target.closest('.faq-trigger');
      if (!trigger || !list.contains(trigger)) return;
      const item = trigger.closest('.faq-item');
      set(item, !item.classList.contains('is-open'));
    });

    list.addEventListener('keydown', (event) => {
      const index = triggers.indexOf(document.activeElement);
      if (index < 0) return;
      const target = {
        ArrowDown: triggers[(index + 1) % triggers.length],
        ArrowUp: triggers[(index - 1 + triggers.length) % triggers.length],
        Home: triggers[0],
        End: triggers[triggers.length - 1]
      }[event.key];
      if (!target) return;
      event.preventDefault();
      target.focus();
    });
  });
})();
