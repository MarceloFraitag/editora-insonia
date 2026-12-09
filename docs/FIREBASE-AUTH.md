# Autenticação com Firebase (opcional e DESLIGADA)

> **Decisão de 08/12/2026:** a conta de cliente definitiva é a do **WooCommerce** (um só cadastro, um só histórico de pedidos). Por isso o Firebase **não está configurado** (`firebase-config.js` vazio) e **não deve ser ligado junto** com a conta da loja: criaria um segundo cadastro de clientes que não conversa com os pedidos. Com a loja conectada, `conta.html` mostra só a passagem para a conta da loja (e, com `firebase-config.js` vazio, o SDK do Firebase nem é carregado). Veja [ARQUITETURA-COMERCIAL.md](ARQUITETURA-COMERCIAL.md).
>
> **Diagnóstico do código:** `auth-firebase.js` (SDK 10.14.1 via gstatic, carregado só com a configuração preenchida) expõe `window.InsoniaAuth`; `conta.js` só usa essa interface. **Nunca foi executado contra um projeto Firebase real nem contra o emulador** nesta consolidação: o texto abaixo descreve o desenho, não uma validação. O envio real de e-mails de confirmação/recuperação dependeria do projeto Firebase (não existe) e não foi testado.
>
> Mantido como referência e como possível login complementar, mediante autorização. Para testar sem serviço real, use o Firebase Auth Emulator.


Se a camada fosse ligada, a Área do leitor (`conta.html`, sem loja conectada) usaria o Firebase Authentication em **um único projeto** da Editora Insônia, sem Firestore nem outro banco de dados. Há login e cadastro por e-mail e senha, acesso com Google, confirmação de e-mail, recuperação de senha, sessão persistente, logout e a tela “Minha conta” com os dados reais do leitor (nome, e-mail, status da confirmação, método de acesso e data de criação).

## Arquivos

| Arquivo | Função |
| --- | --- |
| `firebase-config.js` | Configuração do app web (vazia por padrão). |
| `auth-firebase.js` | Única camada que conhece o Firebase. Expõe `window.InsoniaAuth`. Carrega o SDK (10.14.1, via gstatic) só quando a configuração está preenchida. |
| `conta.js` | Interface: telas, validações e mensagens. Só usa `window.InsoniaAuth`. |
| `conta.html`, `conta.css` | Marcação e estilos. |

Sem `firebase-config.js` preenchido, as telas continuam visíveis e avisam que o acesso ainda não está configurado. Nada é enviado.

## Configuração no console do Firebase

1. Criar (ou abrir) o projeto da Editora Insônia e adicionar um **app da Web**. Copiar `apiKey`, `authDomain`, `projectId` e `appId` para `firebase-config.js`. Esses valores identificam o projeto e não são segredos.
2. **Authentication > Método de login**: ativar **E-mail/senha** e **Google** (informar o e-mail de suporte do projeto).
3. **Authentication > Configurações > Domínios autorizados**: incluir o domínio publicado (por exemplo `marcelofraitag.github.io`) e `localhost` para testes. Domínios fora da lista são recusados.
4. **Authentication > Modelos de e-mail**: definir o idioma como português (Brasil) e revisar os modelos de confirmação de e-mail e redefinição de senha (nome da editora, remetente, texto).
5. **Authentication > Configurações > Política de senha** (se disponível): exigir pelo menos 8 caracteres. A interface já exige 8.
6. Recomendado: restringir a chave de API por referenciador HTTP (Google Cloud > Credenciais) aos domínios do site, e ativar a proteção contra enumeração de e-mails.
7. Não criar Firestore nesta etapa.

Para testar localmente, sirva a pasta por HTTP (por exemplo `python -m http.server`) e abra `http://localhost:8000/conta.html`. O acesso com Google e o carregamento do SDK não funcionam com `file://`.

## Comportamento e segurança

- O site não grava senhas, tokens ou credenciais. Os campos de senha são apagados após cada tentativa. A sessão fica por conta do Firebase (IndexedDB do navegador).
- “Lembrar de mim” marcado: sessão persistente. Desmarcado: a sessão termina ao fechar a aba. Cadastro e Google usam sessão persistente.
- Mensagens de erro são traduzidas e genéricas: login com e-mail ou senha errados não revela se a conta existe, e a recuperação de senha sempre responde igual.
- Conta com e-mail não confirmado pode entrar, e a tela “Minha conta” mostra o aviso com “Reenviar e-mail” e “Já confirmei”. Quando houver compras, exija `emailVerified` antes de finalizar um pedido (no WooCommerce, equivalente à confirmação de e-mail do cliente).
- O acesso com Google usa OAuth 2.0/OpenID Connect pelo Firebase. Nenhuma credencial do Google passa pelo site.
- Qualquer regra de autorização por dado deve ficar no servidor (futuro WordPress). O Firebase Authentication só identifica o leitor.

## Contas de teste

Durante a validação, use contas de teste com e-mails que a equipe controle. **Antes de abrir o cadastro ao público, apague todas elas** em Authentication > Usuários e confirme que a lista está vazia.

## Migração para WordPress e WooCommerce

O restante do site depende só desta interface de `window.InsoniaAuth`:

- `configured` (booleano)
- `onChange(callback)` com `null` ou `{ name, email, emailVerified, provider, createdAt }`
- `signUp({ name, email, password })`, `signIn({ email, password, remember })`, `signInWithGoogle()`
- `resetPassword(email)`, `resendVerification()`, `refresh()`, `signOut()`

Para trocar o provedor, crie um novo arquivo (por exemplo `auth-wordpress.js`) que exponha o mesmo objeto, usando o login, o registro e a recuperação de senha do WordPress/WooCommerce (e um plugin de login social para o Google), e carregue-o no lugar de `auth-firebase.js`. `conta.js` e a interface não mudam.
