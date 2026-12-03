/* Área do leitor (conta.html): telas de login, cadastro, recuperação de senha e "Minha conta".
   A autenticação vem de window.InsoniaAuth (auth-firebase.js); aqui só há interface. Este script não
   lê nem guarda senhas além do envio, apaga os campos de senha após cada tentativa e não usa
   localStorage, sessionStorage ou cookies. */
(() => {
  'use strict';

  const auth = window.InsoniaAuth;
  const labels = { 'entrar': 'Entrar', 'criar-conta': 'Criar conta', 'recuperar-senha': 'Recuperar senha', 'minha-conta': 'Minha conta' };
  const views = [...document.querySelectorAll('[data-view]')];
  const breadcrumb = document.querySelector('#breadcrumb-current');
  const baseTitle = 'Área do leitor — Editora Insônia';
  const NOT_CONFIGURED = 'O acesso ainda não está configurado nesta prévia. Nenhum dado foi enviado ou armazenado.';
  const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });
  if (!views.length) return;

  let user = auth?.configured ? undefined : null; // undefined: aguardando o Firebase; null: sem sessão

  const $ = (selector, root = document) => root.querySelector(selector);
  const configured = () => Boolean(auth?.configured);

  function say(element, message, kind = 'info') {
    if (!element) return;
    element.textContent = message;
    element.dataset.kind = kind;
    element.hidden = !message;
  }

  function clearPasswords(root) {
    root.querySelectorAll('.field-input[autocomplete$="password"]').forEach((input) => { input.value = ''; input.setCustomValidity(''); });
  }

  function setVisible(toggle, visible) {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!input) return;
    input.type = visible ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(visible));
    toggle.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
    toggle.classList.toggle('is-visible', visible);
  }

  function reset(view) {
    const form = $('form', view);
    form?.reset();
    form?.querySelectorAll('.field-input').forEach((input) => input.setCustomValidity(''));
    view.querySelectorAll('.field-toggle').forEach((toggle) => setVisible(toggle, false));
    view.querySelectorAll('.account-notice').forEach((notice) => say(notice, ''));
  }

  function fillAccount() {
    const set = (key, value) => { const node = $(`[data-account="${key}"]`); if (node) node.textContent = value; };
    set('name', user?.name?.split(' ')[0] || 'leitor insone');
    set('fullname', user?.name || 'Não informado');
    set('email', user?.email || '');
    set('verified', user?.emailVerified ? 'Confirmado' : 'Pendente');
    set('provider', user?.provider || '');
    set('created', user?.createdAt ? dateFormat.format(user.createdAt) : '—');
    $('[data-account-verify]').hidden = !user || user.emailVerified;
  }

  let current = null;
  function route({ focus = false } = {}) {
    let name = labels[location.hash.slice(1)] ? location.hash.slice(1) : 'entrar';
    if (user === undefined && name === 'minha-conta') { views.forEach((view) => { view.hidden = true; }); return; }
    if (user && (name === 'entrar' || name === 'criar-conta')) name = 'minha-conta';
    if (!user && name === 'minha-conta') name = 'entrar';
    if (location.hash.slice(1) !== name) history.replaceState(null, '', `#${name}`);
    if (name === 'minha-conta') fillAccount();
    views.forEach((view) => {
      const active = view.dataset.view === name;
      if (!active && !view.hidden) reset(view);
      view.hidden = !active;
    });
    if (breadcrumb) breadcrumb.innerHTML = `<span aria-current="page">${labels[name]}</span>`;
    document.title = name === 'entrar' ? baseTitle : `${labels[name]} — ${baseTitle}`;
    if (focus && current !== name) $(`#title-${name}`)?.focus();
    current = name;
  }

  async function submit(button, notice, task, { success } = {}) {
    if (!configured()) { say(notice, NOT_CONFIGURED); return false; }
    button.disabled = true;
    say(notice, '');
    try { await task(); if (success) say(notice, success, 'success'); return true; }
    catch (error) { say(notice, error.message, 'error'); return false; }
    finally { button.disabled = false; }
  }

  document.querySelectorAll('.field-toggle').forEach((toggle) => {
    toggle.addEventListener('click', () => setVisible(toggle, toggle.getAttribute('aria-pressed') !== 'true'));
  });

  const value = (form, id) => form.querySelector(`#${id}`).value.trim();
  const handlers = {
    'entrar': (form, notice, button) => submit(button, notice, () => auth.signIn({
      email: value(form, 'login-email'), password: form.querySelector('#login-senha').value, remember: form.querySelector('#login-lembrar').checked
    })),
    'criar-conta': (form, notice, button) => submit(button, notice, () => auth.signUp({
      name: value(form, 'cadastro-nome'), email: value(form, 'cadastro-email'), password: form.querySelector('#cadastro-senha').value
    })),
    'recuperar-senha': (form, notice, button) => submit(button, notice, () => auth.resetPassword(value(form, 'recuperar-email')), {
      success: 'Se houver uma conta com este e-mail, enviaremos as instruções para criar uma nova senha.'
    })
  };

  document.querySelectorAll('[data-account-form]').forEach((form) => {
    const password = $('#cadastro-senha', form);
    const confirm = $('#cadastro-confirma', form);
    if (password && confirm) {
      const compare = () => confirm.setCustomValidity(confirm.value && confirm.value !== password.value ? 'As senhas não coincidem.' : '');
      password.addEventListener('input', compare);
      confirm.addEventListener('input', compare);
    }
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const kind = form.dataset.accountForm;
      const ok = await handlers[kind](form, $('.account-notice', form), $('.account-submit', form));
      clearPasswords(form);
      if (ok && kind === 'recuperar-senha') form.reset();
    });
  });

  // Acesso com Google (OAuth/OpenID Connect pelo Firebase). Nenhuma credencial do Google passa por este site.
  document.querySelectorAll('[data-google-signin]').forEach((button) => {
    button.addEventListener('click', () => {
      const notice = button.closest('.account-social')?.querySelector('[data-google-notice]');
      submit(button, notice, () => auth.signInWithGoogle());
    });
  });

  // Minha conta
  const accountNotice = $('[data-account-notice]');
  $('[data-account-resend]')?.addEventListener('click', (event) => submit(event.currentTarget, accountNotice, () => auth.resendVerification(), { success: 'E-mail de confirmação reenviado. Verifique também o spam.' }));
  $('[data-account-refresh]')?.addEventListener('click', (event) => submit(event.currentTarget, accountNotice, async () => {
    await auth.refresh();
    if (!user?.emailVerified) throw new Error('O e-mail ainda não foi confirmado.');
  }, { success: 'E-mail confirmado. Obrigado!' }));
  $('[data-account-logout]')?.addEventListener('click', (event) => submit(event.currentTarget, accountNotice, () => auth.signOut()));

  window.addEventListener('hashchange', () => route({ focus: true }));
  if (auth) {
    auth.onChange((next) => {
      const entering = user === null && next; // acabou de entrar
      user = next;
      route({ focus: Boolean(entering) });
      if (user) fillAccount();
    });
  } else { user = null; }
  route();
})();
