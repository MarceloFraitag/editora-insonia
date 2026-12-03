/* Área do leitor (conta.html): navegação entre as telas de login, cadastro e recuperação de senha.
   Somente interface. Este script não autentica, não cria sessão, não envia dados e não grava nada
   (nem localStorage, nem sessionStorage, nem cookies). Na migração para WordPress, os formulários passam
   a usar o login, o registro e a recuperação de senha do próprio WordPress. */
(() => {
  'use strict';

  const labels = { 'entrar': 'Entrar', 'criar-conta': 'Criar conta', 'recuperar-senha': 'Recuperar senha' };
  const views = [...document.querySelectorAll('[data-view]')];
  const breadcrumb = document.querySelector('#breadcrumb-current');
  const baseTitle = 'Área do leitor — Editora Insônia';
  const UNAVAILABLE = 'Esta funcionalidade ainda não está disponível. Nenhum dado foi enviado ou armazenado.';
  if (!views.length) return;

  function reset(view) {
    const form = view.querySelector('form');
    form?.reset();
    form?.querySelectorAll('.field-input').forEach((input) => input.setCustomValidity(''));
    form?.querySelectorAll('.field-toggle').forEach((toggle) => setVisible(toggle, false));
    view.querySelectorAll('.account-notice').forEach((notice) => { notice.hidden = true; notice.textContent = ''; });
  }

  function show(name, { focus = false } = {}) {
    const key = labels[name] ? name : 'entrar';
    views.forEach((view) => {
      const active = view.dataset.view === key;
      if (!active && !view.hidden) reset(view);
      view.hidden = !active;
    });
    if (breadcrumb) breadcrumb.innerHTML = `<span aria-current="page">${labels[key]}</span>`;
    document.title = key === 'entrar' ? baseTitle : `${labels[key]} — ${baseTitle}`;
    if (focus) document.querySelector(`#title-${key}`)?.focus({ preventScroll: false });
  }

  function setVisible(toggle, visible) {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!input) return;
    input.type = visible ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(visible));
    toggle.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
    toggle.classList.toggle('is-visible', visible);
  }

  document.querySelectorAll('.field-toggle').forEach((toggle) => {
    toggle.addEventListener('click', () => setVisible(toggle, toggle.getAttribute('aria-pressed') !== 'true'));
  });

  document.querySelectorAll('[data-account-form]').forEach((form) => {
    const password = form.querySelector('#cadastro-senha');
    const confirm = form.querySelector('#cadastro-confirma');
    if (password && confirm) {
      const compare = () => confirm.setCustomValidity(confirm.value && confirm.value !== password.value ? 'As senhas não coincidem.' : '');
      password.addEventListener('input', compare);
      confirm.addEventListener('input', compare);
    }
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const notice = form.querySelector('.account-notice');
      if (!form.checkValidity()) { form.reportValidity(); return; }
      // Nada é lido, enviado ou guardado: as senhas digitadas são apagadas e o leitor é avisado.
      form.querySelectorAll('input[type="password"], .field-input[type="text"][autocomplete*="password"]').forEach((input) => { input.value = ''; });
      if (notice) { notice.textContent = UNAVAILABLE; notice.hidden = false; }
    });
  });

  // Acesso com Google: apenas a interface. Não há OAuth, chave ou token; o clique só informa a indisponibilidade.
  // Na integração real (OAuth 2.0 / OpenID Connect), este botão passa a iniciar o fluxo do provedor no WordPress.
  document.querySelectorAll('[data-google-signin]').forEach((button) => {
    button.addEventListener('click', () => {
      const notice = button.closest('.account-social')?.querySelector('[data-google-notice]');
      if (notice) { notice.textContent = UNAVAILABLE; notice.hidden = false; }
    });
  });

  window.addEventListener('hashchange', () => show(location.hash.slice(1), { focus: true }));
  show(location.hash.slice(1));
})();
