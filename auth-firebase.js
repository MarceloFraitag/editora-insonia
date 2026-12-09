/* Autenticação da Área do leitor com Firebase Authentication (e-mail e senha, Google).
   CAMADA OPCIONAL E DESLIGADA: a conta de cliente definitiva é a do WooCommerce (docs/ARQUITETURA-COMERCIAL.md); com firebase-config.js
   vazio este arquivo não faz nada e, com a loja conectada, conta.js nem usa estas telas. Não ligue junto com a conta da loja
   (seriam dois cadastros). Camada isolada: o restante do site usa só window.InsoniaAuth (veja docs/FIREBASE-AUTH.md).

   O SDK é carregado sob demanda, e só se firebase-config.js estiver preenchido. Este código não guarda
   senhas nem usa localStorage/sessionStorage: a sessão é gerenciada pelo próprio Firebase (persistência
   escolhida em signIn). Não há Firestore nem outro banco de dados. */
(() => {
  'use strict';

  const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const config = window.INSOMNIA_FIREBASE || {};
  const configured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

  const MESSAGES = {
    'auth/email-already-in-use': 'Este e-mail já está cadastrado. Tente entrar ou recuperar a senha.',
    'auth/weak-password': 'Escolha uma senha mais forte, com pelo menos 8 caracteres.',
    'auth/invalid-email': 'Informe um e-mail válido.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/user-disabled': 'Esta conta está desativada. Fale com a editora.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente novamente.',
    'auth/network-request-failed': 'Sem conexão. Verifique sua internet e tente novamente.',
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permita pop-ups e tente de novo.',
    'auth/popup-closed-by-user': 'O acesso com Google foi cancelado.',
    'auth/cancelled-popup-request': 'O acesso com Google foi cancelado.',
    'auth/account-exists-with-different-credential': 'Já existe uma conta com este e-mail usando outro método de acesso.',
    'auth/requires-recent-login': 'Por segurança, entre novamente para continuar.',
    'auth/unauthorized-domain': 'Este endereço ainda não está autorizado no Firebase.'
  };

  // Erro já traduzido, seguro para mostrar ao leitor.
  const friendly = (error) => Object.assign(new Error(MESSAGES[error?.code] || 'Não foi possível concluir. Tente novamente.'), { code: error?.code });

  const listeners = new Set();
  let sdkPromise = null;
  let state = { auth: null, sdk: null, user: configured ? undefined : null };

  const toUser = (user) => user && ({
    name: user.displayName || '',
    email: user.email || '',
    emailVerified: Boolean(user.emailVerified),
    provider: user.providerData?.some((p) => p.providerId === 'google.com') ? 'Google' : 'E-mail e senha',
    createdAt: user.metadata?.creationTime ? new Date(user.metadata.creationTime) : null
  });

  function emit() { const user = toUser(state.user); listeners.forEach((callback) => callback(user)); }

  function load() {
    if (!sdkPromise) {
      sdkPromise = Promise.all([import(`${SDK}firebase-app.js`), import(`${SDK}firebase-auth.js`)]).then(([app, auth]) => {
        const instance = auth.getAuth(app.initializeApp(config));
        instance.languageCode = 'pt-BR';
        state = { ...state, auth: instance, sdk: auth };
        auth.onAuthStateChanged(instance, (user) => { state.user = user; emit(); });
        return state;
      });
      sdkPromise.catch(() => { state.user = null; emit(); });
    }
    return sdkPromise;
  }

  async function run(action) {
    if (!configured) throw Object.assign(new Error('O acesso ainda não está configurado nesta prévia.'), { code: 'not-configured' });
    try { return await action(await load()); } catch (error) { throw friendly(error); }
  }

  const api = {
    configured,
    // callback(user): user é null (sem sessão) ou { name, email, emailVerified, provider, createdAt }.
    onChange(callback) {
      listeners.add(callback);
      if (state.user !== undefined) callback(toUser(state.user));
      return () => listeners.delete(callback);
    },
    signUp: ({ name, email, password }) => run(async ({ auth, sdk }) => {
      await sdk.setPersistence(auth, sdk.browserLocalPersistence);
      const { user } = await sdk.createUserWithEmailAndPassword(auth, email, password);
      await sdk.updateProfile(user, { displayName: name });
      await sdk.sendEmailVerification(user);
      state.user = user; emit();
    }),
    signIn: ({ email, password, remember }) => run(async ({ auth, sdk }) => {
      await sdk.setPersistence(auth, remember ? sdk.browserLocalPersistence : sdk.browserSessionPersistence);
      await sdk.signInWithEmailAndPassword(auth, email, password);
    }),
    signInWithGoogle: () => run(async ({ auth, sdk }) => {
      await sdk.setPersistence(auth, sdk.browserLocalPersistence);
      await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
    }),
    // Não informa se o e-mail existe: a tela mostra sempre a mesma mensagem.
    resetPassword: (email) => run(({ auth, sdk }) => sdk.sendPasswordResetEmail(auth, email)).catch((error) => {
      if (['auth/user-not-found', 'auth/invalid-credential'].includes(error.code)) return;
      throw error;
    }),
    resendVerification: () => run(({ auth, sdk }) => sdk.sendEmailVerification(auth.currentUser)),
    // Atualiza o estado da conta (por exemplo, depois de confirmar o e-mail em outra aba).
    refresh: () => run(async ({ auth }) => { await auth.currentUser?.reload(); state.user = auth.currentUser; emit(); }),
    signOut: () => run(({ auth, sdk }) => sdk.signOut(auth))
  };

  window.InsoniaAuth = Object.freeze(api);
  if (configured) load().catch(() => {});
})();
