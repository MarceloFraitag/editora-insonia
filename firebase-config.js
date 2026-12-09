// Configuração do app web do Firebase (projeto único da Editora Insônia).
// Preencha com os valores de Configurações do projeto > Seus apps > App da Web, no console do Firebase.
// Esses valores identificam o projeto e não são segredos; a proteção vem das regras do Firebase
// e da lista de domínios autorizados (veja docs/FIREBASE-AUTH.md). Nunca coloque chaves privadas aqui.
// DESLIGADO por decisão de arquitetura (a conta é a do WooCommerce; veja docs/ARQUITETURA-COMERCIAL.md). Deixe vazio, salvo autorização.
// Enquanto estiver vazio, a Área do leitor sem loja conectada avisa que o acesso não está configurado.
window.INSOMNIA_FIREBASE = Object.freeze({
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: ''
});
