# Configuração externa (o que precisa ser feito fora deste repositório)

Passo a passo para colocar a loja em operação. **Nada aqui foi contratado, ativado ou cobrado.** Cada item que gera custo ou exige conta depende de autorização da Elena/editora. Ordem recomendada: 1 → 9; só abra a venda depois do item 8.

Regras de ouro:

- **Homologação e produção nunca compartilham** loja, banco, chaves ou webhooks.
- **Nenhuma credencial entra no repositório nem no frontend.** Chaves ficam no `wp-config.php` da loja, no painel do provedor ou em variáveis do servidor.
- Dados de cartão **nunca** passam por este site nem pelo plugin: só pelo gateway.

## 1. Hospedagem e domínio da loja (WordPress)

- WordPress atual + WooCommerce atual, PHP 8.1 ou superior, **HTTPS válido** em todo o domínio, backups automáticos e atualizações de segurança.
- Subdomínio sugerido: `loja.<domínio da editora>` (o site continua no GitHub Pages ou migra depois; a loja é independente).
- Definir o domínio **antes** de configurar CORS e links (itens 3 e 9).

## 2. WooCommerce — configuração base

- Moeda BRL; país Brasil; fuso `America/Sao_Paulo`; idioma português (Brasil).
- Habilitar **registro na página “Minha conta”**; **desabilitar** “gerar senha automaticamente” (o plugin já força isso). Checkout como convidado: decisão da editora.
- Páginas: carrinho, finalização da compra, minha conta. Os endereços aparecem para o site em `links` da API.
- E-mails do WooCommerce: nome do remetente e rodapé da editora; revisar os textos de pedido recebido, processando, concluído, reembolsado.

## 3. Instalar o plugin da loja

1. Copiar `wordpress/mu-plugins/insonia-loja.php` para `wp-content/mu-plugins/` (pasta must-use; crie se não existir).
2. Acrescentar ao `wp-config.php` **da loja**, acima da linha “That's all, stop editing”:

```php
define( 'INSONIA_LOJA_ABERTURA', '2026-12-10T10:00:00-03:00' ); // mesma data do catálogo (preSale.opensAt)
define( 'INSONIA_LOJA_VENDAS_LIBERADAS', false );               // só vira true depois do item 8
define( 'INSONIA_LOJA_ORIGENS', array( 'https://marcelofraitag.github.io' ) ); // origens do SITE que podem consultar a API
define( 'INSONIA_LOJA_SITE', 'https://marcelofraitag.github.io/editora-insonia' ); // endereço do site (links das políticas no cadastro)
define( 'INSONIA_LOJA_CATEGORIA', 'pre-venda' );                // slug da categoria dos produtos em pré-venda
define( 'INSONIA_LOJA_EXIGIR_EMAIL_CONFIRMADO', false );        // true só depois de validar a entrega de e-mail
```

3. Conferir: `GET https://<loja>/wp-json/insonia/v1/loja` deve responder JSON com `sales.state` = `scheduled` (antes de 10/12 às 10h) ou `unavailable` (depois, com a chave desligada).

> O plugin é uma **minuta técnica** (versão 0.1.0), executada em ambiente local de teste. Antes de produção, peça revisão de um desenvolvedor WordPress (padrões de código, atualização do WooCommerce) e rode o roteiro de `docs/TESTES.md` na própria loja.

## 4. Produtos

Criar três produtos físicos **simples**, na categoria `pre-venda`, com o **slug igual ao do site** (o site liga produto a produto pelo slug):

| Slug | Produto |
| --- | --- |
| `nao-descanse-em-paz` | *Não Descanse em Paz* |
| `kit-gumiho` | Kit Gumiho — Edição de Luxo |
| `kit-zumbi` | Kit Zumbi — Edição Brochura |

Para cada um: SKU real (definido pela Elena), **preço de venda**, **gerenciar estoque** com a quantidade inicial, **peso e dimensões com embalagem** (alimentam o frete), imagem oficial, descrição com os brindes dos kits. Não criar variação de e-book. Os valores de preço do site vêm daqui, nunca do `catalog.js`.

## 5. Pagamento (gateway)

- Escolher um provedor com Pix e cartão compatível com WooCommerce. **Autorização da editora** para criar a conta e aceitar tarifas.
- Instalar o plugin oficial do provedor; começar **só no modo sandbox/teste**. Chaves em `wp-config.php` ou no painel do plugin, nunca no repositório.
- Configurar o **webhook** do provedor apontando para a loja (HTTPS), com **verificação de assinatura** ligada. Testar: aprovado, recusado, cancelado, expirado (Pix), reembolso total e parcial, webhook repetido (não pode duplicar baixa).
- Parcelamento, juros e meios aceitos: decisão da editora (`docs/PENDENCIAS-ELENA.md`); refletir o mesmo texto em Política de Pagamento.
- Só passar para produção depois do item 8.

## 6. Frete (Melhor Envio ou outro)

- **Autorização da editora** para contratar. Instalar o plugin oficial do serviço escolhido; cadastrar o **CEP de origem**, as dimensões padrão de embalagem e os serviços permitidos.
- Criar **zonas de entrega** no WooCommerce (Brasil) com os métodos do plugin. O plugin da loja usa esses métodos sozinho; o site mostra o que eles devolverem. Sem método ativo, a loja **não abre**.
- Prazo: o prazo de envio da pré-venda (60 dias úteis após o encerramento) é texto oficial; prazo de transporte vem do método de entrega. Não escrever prazos que a transportadora não devolva.
- Testar CEPs de capitais e do interior, produto único e kit, e o limite do serviço escolhido.

## 7. E-mail transacional

- Domínio de envio com **SPF, DKIM e DMARC**; usar SMTP/serviço transacional (não o `mail()` da hospedagem) por meio de um plugin SMTP.
- E-mails que dependem disso: confirmação de e-mail, recuperação de senha, pedido, pagamento, envio.
- Testar entrega em Gmail, Outlook e caixa corporativa (inclusive spam). **A entrega real nunca foi testada**: os testes locais só capturam as mensagens.
- Só ligar `INSONIA_LOJA_EXIGIR_EMAIL_CONFIRMADO` depois que a entrega estiver comprovada.

## 8. Checklist para liberar a venda (homologação)

Executar na loja de **homologação**, com o gateway em sandbox, e registrar o resultado:

- [ ] `GET /wp-json/insonia/v1/loja` responde 200 por HTTPS e só aceita CORS das origens listadas.
- [ ] Antes da data: carrinho e checkout recusam os três produtos.
- [ ] Depois da data, chave desligada: estado `unavailable`, compra recusada.
- [ ] Chave ligada, gateway e entrega ativos: estado `open`.
- [ ] Compra de ponta a ponta com pagamento aprovado; pedido com status correto; estoque baixou.
- [ ] Pagamento recusado, cancelado e expirado: pedido não vira “pago”, estoque volta.
- [ ] Reembolso total e parcial; e-mails do WooCommerce.
- [ ] Duplo clique/duplo envio não gera dois pedidos nem duas cobranças.
- [ ] Frete: valores conferem com o painel da transportadora; CEP inválido e sem cobertura mostram mensagem clara.
- [ ] Cadastro, confirmação de e-mail, reenvio, recuperação de senha, “Minha conta” e visualização dos próprios pedidos (e só dos próprios).
- [ ] Páginas legais aprovadas (`politicasAprovadasEm`) e dados do fornecedor preenchidos.
- [ ] Celular e desktop, claro e escuro, em Chromium, Firefox e Safari.
- [ ] Backup recente e plano de reversão (chave `INSONIA_LOJA_VENDAS_LIBERADAS=false`).

## 9. Conectar o site à loja

1. Criar o `loja-config.js` do ambiente (homologação ou produção):

```js
window.INSOMNIA_LOJA = Object.freeze({
  apiBase: 'https://loja.exemplo.com.br/wp-json/insonia/v1', // sem barra final; HTTPS obrigatório
  timeoutMs: 6000
});
```

2. Publicar o site com esse arquivo. A API precisa listar a origem do site em `INSONIA_LOJA_ORIGENS`.
3. Conferir no site: contagem pelo relógio do servidor; compra e conta levando ao domínio da loja; “Pré-venda aberta” **só** com a loja respondendo `open`.
4. Quando a operação for aprovada: remover `noindex` das páginas, revisar `canonical`/`og:url`/imagem de compartilhamento do domínio final, preencher `INSOMNIA_SITE.url` em `catalog.js` (dados estruturados) e preencher `politicasAprovadasEm`.

## 10. Firebase (opcional e desligado)

Não faz parte da arquitetura. Se um dia for usado só como login complementar, siga `docs/FIREBASE-AUTH.md` e **não** use junto com a conta do WooCommerce (seriam dois cadastros). Para testar sem tocar em serviço real, use o **Firebase Auth Emulator** (`firebase emulators:start --only auth`); ele não envia e-mails nem cria contas reais.

## 11. Publicação e reversão do site

- Publicação: o site é estático (GitHub Pages); o conteúdo vai para a branch publicada depois de **revisão e autorização**. Nesta consolidação **nada foi commitado, enviado ou publicado**.
- Reversão do site: `git revert` do(s) commit(s) ou voltar a branch anterior. Reversão da venda: `INSONIA_LOJA_VENDAS_LIBERADAS=false` (efeito imediato, sem novo deploy do site) ou esvaziar `apiBase`.
- Reversão da loja: restaurar o backup do banco/arquivos; remover o plugin de `mu-plugins/` desfaz as regras da Insônia sem apagar pedidos, **mas também remove o bloqueio de pré-venda**: antes, deixe os produtos como rascunho ou sem estoque.
