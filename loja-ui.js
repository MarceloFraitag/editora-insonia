/* Cabeçalho ligado à loja (WooCommerce).
   Com a loja conectada (loja-config.js) a conta e a sacola passam a ser as do WooCommerce: o ícone de conta leva a "Minha conta"
   da loja e, com a pré-venda aberta, a sacola leva ao carrinho da loja. A sacola demonstrativa (script.js) nunca roda em
   paralelo com o carrinho real: só um dos dois responde ao clique.
   Sem loja conectada, nada muda no cabeçalho. */
(() => {
  'use strict';

  const loja = window.InsoniaLoja;
  if (!loja) return;

  const accountLinks = [...document.querySelectorAll('.nav-account, .account-shortcut')];
  const cartButton = document.querySelector('#open-cart');
  const originalHref = new Map(accountLinks.map((link) => [link, link.getAttribute('href')]));

  function apply(state) {
    const account = state.links?.account;
    accountLinks.forEach((link) => link.setAttribute('href', account || originalHref.get(link)));
    if (cartButton) cartButton.dataset.shopCart = state.links?.cart && state.connected ? state.links.cart : '';
  }

  // Captura antes do script.js: com loja conectada a sacola demonstrativa não abre; o clique leva ao carrinho real.
  cartButton?.addEventListener('click', (event) => {
    const target = cartButton.dataset.shopCart;
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    location.assign(target);
  }, true);

  loja.onChange(apply);
  apply(loja.state);
})();
