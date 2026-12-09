/* Área do leitor (conta.html).
   Com a loja conectada (loja-config.js) a conta é a do WooCommerce: esta página só mostra a passagem para a loja.
   Sem loja configurada, restam as telas de login, cadastro, recuperação de senha e "Minha conta", que dependem da camada
   opcional window.InsoniaAuth (auth-firebase.js) e hoje avisam que o acesso não está configurado. Este script não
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
    root.querySelectorAll('.field-input[autocomplete$="password"]').forEach((input) => { input.value = ''; });
  }

  // O rótulo do botão troca entre "Mostrar senha" e "Ocultar senha"; por isso ele não usa aria-pressed.
  function setVisible(toggle, visible) {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!input) return;
    input.type = visible ? 'text' : 'password';
    toggle.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
    toggle.classList.toggle('is-visible', visible);
  }

  // Validação dos campos: mensagens em português ao lado de cada campo (a validação nativa do navegador está desligada).
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const emailRule = (v) => (!v ? 'Informe seu e-mail.' : EMAIL.test(v) ? '' : 'Informe um e-mail válido, como nome@exemplo.com.');
  const rules = {
    'login-email': emailRule,
    'login-senha': (v) => (v ? '' : 'Informe sua senha.'),
    'cadastro-nome': (v) => (v.trim().length < 2 ? 'Informe seu nome completo.' : ''),
    'cadastro-email': emailRule,
    'cadastro-senha': (v) => (!v ? 'Crie uma senha.' : v.length < 8 ? 'A senha precisa ter pelo menos 8 caracteres.' : ''),
    'cadastro-confirma': (v, form) => (!v ? 'Repita a senha para confirmar.' : v !== $('#cadastro-senha', form).value ? 'As senhas não coincidem.' : ''),
    'recuperar-email': emailRule
  };

  function showError(input, message) {
    const error = document.getElementById(`${input.id}-erro`);
    if (error) { error.textContent = message; error.hidden = !message; }
    if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  function validate(input) {
    const form = input.closest('form');
    const raw = input.type === 'email' ? input.value.trim() : input.value;
    const message = rules[input.id]?.(raw, form) || '';
    showError(input, message);
    return !message;
  }

  // Valida o formulário inteiro e devolve o primeiro campo inválido (ou null).
  function firstInvalid(form) {
    return [...form.querySelectorAll('.field-input')].filter((input) => !validate(input))[0] || null;
  }

  function clearErrors(root) {
    root.querySelectorAll('.field-input').forEach((input) => showError(input, ''));
  }

  function reset(view) {
    const form = $('form', view);
    form?.reset();
    if (form) clearErrors(form);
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

  // Passagem para a conta da loja (WooCommerce): com a loja conectada ela é a única conta; as telas abaixo ficam ocultas.
  //   'waiting' : a loja está configurada e ainda não respondeu (nada é mostrado, para não piscar o formulário errado)
  //   'link'    : loja conectada e com endereço de "Minha conta" -> botão para a loja
  //   'down'    : loja configurada, mas sem resposta válida -> aviso honesto e nova tentativa
  //   null      : loja não configurada -> telas desta página (acesso "ainda não configurado")
  const loja = window.InsoniaLoja;
  const handoff = $('[data-account-handoff]');
  const handoffMode = () => {
    if (!loja || !handoff || !loja.apiBase()) return null;
    const state = loja.state;
    if (!state.loaded) return 'waiting';
    return state.connected && state.links.account ? 'link' : 'down';
  };
  function renderHandoff(mode) {
    const link = $('[data-handoff-link]', handoff);
    const retry = $('[data-handoff-retry]', handoff);
    const notice = $('[data-handoff-notice]', handoff);
    const title = $('[data-handoff-title]', handoff);
    const lead = $('[data-handoff-lead]', handoff);
    link.hidden = mode !== 'link';
    retry.hidden = mode !== 'down';
    notice.hidden = mode !== 'link';
    if (mode === 'link') link.setAttribute('href', loja.link('account'));
    if (mode === 'down') {
      title.textContent = 'Não foi possível falar com a loja agora.';
      lead.textContent = 'A conta de cliente fica na loja oficial, que não respondeu neste momento. Tente novamente em instantes. Nenhum dado foi enviado.';
    } else {
      title.textContent = 'Sua conta fica na loja oficial.';
      lead.textContent = 'Cadastro, login, recuperação de senha, pedidos e dados de entrega ficam na conta da loja. Assim existe um só cadastro e um só histórico de pedidos.';
    }
  }

  let current = null;
  function route({ focus = false } = {}) {
    const mode = handoffMode();
    if (mode) {
      views.forEach((view) => { view.hidden = true; });
      handoff.hidden = mode === 'waiting';
      if (mode !== 'waiting') {
        renderHandoff(mode);
        if (breadcrumb) breadcrumb.innerHTML = '<span aria-current="page">Conta na loja</span>';
        document.title = `Conta na loja — ${baseTitle}`;
        if (focus && current !== 'loja') $('#title-loja')?.focus();
        current = 'loja';
      }
      return;
    }
    if (handoff) handoff.hidden = true;
    current = current === 'loja' ? null : current;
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
    toggle.addEventListener('click', () => setVisible(toggle, !toggle.classList.contains('is-visible')));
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
    // Depois de uma mensagem de erro, o campo é revalidado enquanto o leitor digita; sem erro, só ao sair do campo preenchido.
    form.addEventListener('input', (event) => {
      const input = event.target.closest('.field-input');
      if (!input) return;
      if (input.hasAttribute('aria-invalid')) validate(input);
      const confirm = $('#cadastro-confirma', form);
      if (input.id === 'cadastro-senha' && confirm?.value) validate(confirm);
    });
    form.addEventListener('focusout', (event) => {
      const input = event.target.closest?.('.field-input');
      if (event.relatedTarget?.closest?.('.field-toggle')) return; // mostrar a senha não conta como "terminei de digitar"
      if (input && input.value) validate(input);
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const invalid = firstInvalid(form);
      if (invalid) { invalid.focus(); return; }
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

  $('[data-handoff-retry]')?.addEventListener('click', (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    Promise.resolve(loja?.refresh()).finally(() => { button.disabled = false; });
  });
  loja?.onChange(() => route({ focus: false }));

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
