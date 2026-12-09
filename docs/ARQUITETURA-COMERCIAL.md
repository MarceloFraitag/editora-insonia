# Arquitetura comercial

Decisão e estado da operação de venda da Editora Insônia. Atualizado na consolidação de 08/12/2026.
**Nada aqui foi publicado em produção nem conectado a uma loja real.** Cada afirmação diz como foi verificada (ver `docs/TESTES.md`).

## 1. Decisão

**WordPress + WooCommerce é a arquitetura comercial definitiva.** O WooCommerce é a **única fonte de verdade** de:

| Assunto | Onde vive | Por quê |
| --- | --- | --- |
| Contas de cliente (cadastro, login, senha, e-mail confirmado) | WooCommerce (nativo) | Um só cadastro e um só histórico de pedidos. |
| Carrinho e checkout | WooCommerce (nativo) | Preço, estoque e frete são calculados no servidor. |
| Pedidos e status | WooCommerce | Painel único para a equipe. |
| Estoque | WooCommerce | Baixa no pedido; recusa acima do saldo. |
| Preço e frete | WooCommerce + método de entrega | O navegador nunca define valores. |

O **site estático** (este repositório, GitHub Pages) é a **vitrine**: apresenta a editora, os livros e os kits, e **consulta** o estado da loja. Ele **não** guarda conta, carrinho, pedido, preço de venda nem estoque reais.

Não existem dois sistemas de cliente, de autenticação, de pedido ou de estoque. Por isso:

- **Firebase Authentication fica desligado** (código mantido, `firebase-config.js` vazio). Ligá-lo criaria uma segunda base de clientes que não conversa com os pedidos do WooCommerce. Ver `docs/FIREBASE-AUTH.md`.
- A sacola demonstrativa do site (`script.js`) nunca roda em paralelo ao carrinho real: com a loja conectada, o clique na sacola leva ao carrinho do WooCommerce (`loja-ui.js`).
- Os botões de compra do site são links para a loja. Os cookies de sessão do WooCommerce **não** atravessam o domínio do GitHub Pages: compra, carrinho e conta acontecem no endereço da loja.

## 2. Peças

```
 Navegador ── site estático (GitHub Pages) ──GET /wp-json/insonia/v1/loja──▶ ┐
      │            loja.js / loja-ui.js / frete.js        (CORS só p/ origens autorizadas)
      │                                                                       │  WordPress + WooCommerce
      └── links de compra, carrinho, conta ─────────────────────────────────▶ │  + mu-plugin insonia-loja.php
                                                                              │  + gateway de pagamento (sandbox → produção)
                                                                              │  + método de entrega (ex.: Melhor Envio)
                                                                              ┘
```

| Peça | Arquivo | Função |
| --- | --- | --- |
| Configuração pública da loja | `loja-config.js` | Endereço da API (`apiBase`). Vazio = loja não conectada. Sem segredos. |
| Estado da loja | `loja.js` | Lê `/wp-json/insonia/v1/loja`; fases `scheduled`, `open`, `unavailable`; relógio do servidor. Falha segura. |
| Cabeçalho | `loja-ui.js` | Ícone de conta e sacola passam a apontar para a loja. |
| Compra e frete no produto | `produto.js`, `frete.js` | Botão e seletor de frete dirigidos pelo estado da loja. |
| Banner, contagem, FAQ | `banners.js`, `countdown.js`, `faq.js` | Reagem ao mesmo estado (evento `insonia:loja`). |
| Conta | `conta.html`, `conta.js` | Com a loja conectada, só a passagem para a conta da loja. |
| Plugin da loja | `wordpress/mu-plugins/insonia-loja.php` | Regras no servidor (ver §4). |

## 3. Estados da loja e a regra de abertura

A pré-venda de *Não Descanse em Paz* abre em **10/12/2026, às 10h (Brasília)**. A data é definida uma vez no catálogo (`preSale.opensAt` em `catalog.js`) e, no servidor, em `INSONIA_LOJA_ABERTURA`.

O estado público é **`open` somente quando todas as condições do servidor são verdadeiras**:

1. a data de abertura já passou **pelo relógio do servidor**;
2. a chave manual `INSONIA_LOJA_VENDAS_LIBERADAS` está `true` (só depois de validar o checkout);
3. há ao menos um **meio de pagamento ativo** no WooCommerce;
4. há ao menos um **método de entrega ativo**.

| Fase | Quando | Site | Servidor |
| --- | --- | --- | --- |
| `scheduled` | Antes da abertura | Contagem regressiva; sem compra | Carrinho e checkout recusados |
| `open` | Todas as condições acima | Banner “Pré-venda aberta”, botões de compra, frete | Compra permitida |
| `unavailable` | Data chegou, mas falta liberar (chave, pagamento ou entrega) ou a loja não respondeu | Aviso neutro, **sem** “Pré-venda aberta” | Compra recusada |

Falha segura: sem resposta válida do servidor, o site **nunca** mostra “aberta”, mesmo depois das 10h do dia 10. O relógio do aparelho só alimenta a contagem informativa. Banner, contagem, FAQ, botão de compra e frete leem o mesmo estado.

## 4. O que o mu-plugin faz (e o que não faz)

Faz, no servidor:

- Expõe `GET /wp-json/insonia/v1/loja` (estado, links da loja, produtos com preço em centavos, estoque e se podem ser comprados) e `GET /wp-json/insonia/v1/frete?produto=&cep=` (opções reais dos métodos de entrega; limite de 20 consultas por minuto por IP).
- Bloqueia carrinho e checkout dos produtos em pré-venda fora do estado `open` (`woocommerce_is_purchasable`, `woocommerce_check_cart_items`, `woocommerce_after_checkout_validation`).
- Impede pedido duplicado por envio simultâneo do checkout (trava atômica por carrinho, liberada ao fim da requisição e com expiração de segurança de 60 s; devolve 409 ao segundo envio). Não substitui a idempotência do gateway de pagamento.
- Aplica CORS **só** às origens listadas em `INSONIA_LOJA_ORIGENS`.
- Cadastro de cliente com nome completo e confirmação de senha, senha escolhida pelo cliente, e-mail de confirmação com token aleatório (só o hash fica no banco; vale por 2 dias e só uma vez), reenvio com intervalo de 2 minutos, e recuperação de senha com resposta idêntica exista ou não a conta.

Não faz: não processa pagamento, não vê dados de cartão, não calcula frete por conta própria, não inventa prazo de entrega, não contrata transportadora, não grava credenciais.

## 5. Pagamento

- O pagamento acontece no **gateway** instalado no WooCommerce (Pix/cartão, por exemplo), na página do próprio provedor ou em campos hospedados por ele. **Dados de cartão nunca passam pelo site estático nem pelo mu-plugin.**
- Chaves e segredos do gateway ficam **somente** no painel/`wp-config.php` da loja, nunca neste repositório.
- Confirmação de pagamento chega por **webhook assinado** do provedor ao WooCommerce (HTTPS, verificação de assinatura, idempotência). Até existir conta do provedor, esse trecho está **bloqueado por dependência externa**.
- Testes devem usar o **sandbox** do provedor. Nenhuma cobrança real foi ou será feita sem autorização.

## 6. Frete

- O WooCommerce cota o frete pelos **métodos de entrega configurados** (zonas de entrega, tabela, ou o plugin da transportadora/agregador, como o Melhor Envio). O plugin só **repassa** as opções reais ao seletor do produto.
- Sem método ativo, o seletor não mostra valores e a loja não abre (condição 4 do §3). **Nenhuma transportadora, valor ou prazo é inventado.**
- Peso, dimensões **com embalagem** e CEP de origem são dados de cadastro do produto/loja (ver `docs/CONFIGURACAO-EXTERNA.md`).
- O valor final do frete é sempre o recalculado pelo servidor no carrinho/checkout.

## 7. Estoque e pré-venda

- Estoque gerenciado por produto no WooCommerce; o servidor recusa quantidade acima do saldo e baixa o estoque ao criar o pedido.
- Kits têm brindes: cadastrar como produto próprio com os brindes na descrição (pôsteres A3 conforme o catálogo), para que o estoque do kit seja o do kit.
- Prazo da pré-venda: o texto do site fala em até 60 dias úteis para envio após o lançamento (conteúdo oficial em `INSOMNIA_PRESALE_GUIDE`). Qualquer outra promessa de prazo depende da Elena.

## 8. Contas

- Cadastro e login nativos do WooCommerce (página “Minha conta” da loja), com os campos extras do plugin: nome completo e confirmação de senha.
- Confirmação de e-mail por link; a exigência no checkout é opcional (`INSONIA_LOJA_EXIGIR_EMAIL_CONFIRMADO`) e fica desligada até a entrega de e-mail ser validada.
- Login com Google **não está implementado**: exigiria um plugin de login social no WordPress (decisão e contratação dependem de autorização).
- Entrega real de e-mail (SPF, DKIM, SMTP/serviço transacional) **depende de configuração externa** e não foi testada.

## 9. Segurança

Resumo; detalhes e checklist em `docs/SEGURANCA.md`.

- Preço, estoque, frete, totais e abertura são decididos no servidor.
- HTTPS obrigatório para a API em produção (o site recusa `http` fora de `localhost`).
- Links vindos da API só são aceitos se forem da mesma origem da API.
- CORS restrito; respostas com `Cache-Control: no-store`.
- Sem segredos no repositório nem no frontend; sem dados de cartão em lugar algum do site.

## 10. Status por funcionalidade

Legenda: **V** implementada e validada · **C** implementada, aguardando configuração · **P** parcialmente implementada · **B** bloqueada por dependência externa · **N** não implementada. “Como foi validada” segue a escala de `docs/TESTES.md`.

| Funcionalidade | Status | Como foi validada |
| --- | --- | --- |
| Estado público da loja (3 fases, falha segura) | V | WooCommerce local real (sandbox) + simulações no navegador |
| Bloqueio de compra no servidor | V | WooCommerce local real |
| Carrinho, preço do servidor, limite de estoque | V | WooCommerce local real |
| Pedido único em envio duplicado | V | WooCommerce local real (200 + 409) |
| Frete pelos métodos reais do WooCommerce | V para o mecanismo (método de teste); **C** para valores reais | WooCommerce local real |
| Cadastro, confirmação de e-mail, recuperação neutra | V na lógica; **B** na entrega do e-mail | WooCommerce local real; e-mails capturados, não enviados |
| Passagem do site para a conta da loja | V | Navegador com API simulada |
| Pagamento (gateway, webhook) | B | Só o método de teste “pagar na entrega” do WooCommerce foi usado |
| Melhor Envio / transportadora real | B | Não contratado |
| Login com Google | N | — |
| Hospedagem da loja WordPress | B | Não existe ainda |

## 11. Estratégia de publicação e reversão

1. Publicar o site (GitHub Pages) **sem** `apiBase`: nada muda para o visitante além dos ajustes já revisados.
2. Montar a loja em **homologação** (WordPress + WooCommerce em HTTPS), com o plugin, produtos, gateway em sandbox e método de entrega; apontar o `loja-config.js` de homologação para ela.
3. Rodar o roteiro de `docs/TESTES.md` contra essa loja (compra autorizada, recusada, cancelada, reembolso, e-mails, estoque, frete).
4. Só então criar o `loja-config.js` de produção e ligar `INSONIA_LOJA_VENDAS_LIBERADAS`.
5. Remover `noindex` das páginas no momento da abertura comercial (hoje todas têm `noindex`, correto para homologação).

Reversão: a chave `INSONIA_LOJA_VENDAS_LIBERADAS=false` fecha a venda imediatamente (estado `unavailable`, compra recusada no servidor, sem novo deploy do site). Para tirar o site do ar de venda, esvaziar `apiBase` em `loja-config.js`. Mudanças de código se revertem pelo Git (nenhum commit foi feito nesta consolidação).
