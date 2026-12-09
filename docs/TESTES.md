# Testes — o que foi executado, onde e com que valor de prova

Consolidação de 08/12/2026. Cada resultado diz **em que ambiente** foi obtido. “Passou” em simulação **não** é validação em produção.

## Escala de evidência

| Nível | Significa |
| --- | --- |
| **Real (local)** | Executado contra um WordPress + WooCommerce de verdade, rodando na máquina de desenvolvimento, com o plugin `insonia-loja.php`. Não é a hospedagem final. |
| **Sandbox** | Provedor externo em modo de teste. **Nenhum foi usado** (não há conta de provedor). O pagamento nos testes locais é o método “pagar na entrega” do próprio WooCommerce, só de teste. |
| **Emulador** | Firebase Auth Emulator. **Não executado** (Firebase não faz parte da arquitetura). |
| **Simulado** | A resposta da loja foi **fabricada pelo teste** (para estados difíceis de produzir, como “aberta” sem loja ou “loja fora do ar”). |
| **Integração / unidade** | Navegador automatizado sobre o site estático; sem unidade isolada de funções. |
| **Não executado** | Dependência externa inexistente. Listado no fim. |

## Ambientes

- Site estático: `python -m http.server 8123` na raiz do projeto.
- Loja local: WordPress 7.2 + WooCommerce 11.3.1 no **WordPress Playground CLI** (PHP 8.2 em WebAssembly, banco SQLite), `127.0.0.1:9400`, em três fases: (1) data de abertura no futuro; (2) data passada com a chave de vendas desligada; (3) data passada, chave ligada, pagamento e frete de teste ativos. Os e-mails são capturados por um plugin de teste (nenhum é enviado).
- Navegadores: Chrome 158, Firefox 159 e WebKit 27.2 (Playwright). Windows 11. **Não** foram testados Safari real, iOS, Android real nem leitores de tela.
- Limitação: Playground ≠ hospedagem real (MySQL/MariaDB, Apache/Nginx, cache, CDN, proxy reverso). O plugin PHP **não** passou por `php -l` nem por testes unitários PHP (não há PHP instalado); só foi executado no Playground.

## Resultados

### Loja real local (Real)

| Roteiro | Resultado | Cobre |
| --- | --- | --- |
| `woo1.js` (fase 3) | **15/15** | frete pelo método real (R$ 25,00, sem prazo inventado), CEP inválido 400, produto inexistente 404; carrinho com preço do servidor; estoque (50 > 5 recusado; após venda, 5 recusado e 4 aceito); total com frete; **envio duplo → um pedido (200 e 409)**; página do pedido sem chave não revela dados; limite 429 do frete |
| `woo2.js` (fase 3) | **15/15** | formulário com nome e confirmação de senha e links das políticas; senhas diferentes, senha curta e nome incompleto recusados; conta criada; e-mail de confirmação gerado (capturado) com token de 64 hex; reenvio limitado; token adulterado recusado; confirmação; link não vale duas vezes; cliente não vê pedido de outro; recuperação de senha com resposta idêntica |
| `woo3.js` (fase 2) | **5/5** | com a data já passada e a chave desligada: servidor recusa carrinho (400), frete sem opções, site em `unavailable` mesmo com o relógio do aparelho depois de 10/12, sem “Pré-venda aberta”, botão do produto desabilitado |
| `loja1.js` (fase 1 + simulações) | **20/20** | estado `scheduled` real; banner, FAQ, frete e catálogo ocultos; relógio do aparelho adiantado não abre nada; [Simulado] `unavailable`, `open`, link externo rejeitado, resposta sem `serverTimeMs` rejeitada, HTTP 500 fecha |

Falha real encontrada e corrigida durante os testes: sem trava, dois envios simultâneos do checkout criaram **dois pedidos**. Foi acrescentada a trava atômica por carrinho e o roteiro passou a dar 200 + 409.

### Site estático (navegador automatizado)

| Roteiro | Resultado | Cobre |
| --- | --- | --- |
| `matrix.js` Chromium | **144/144** sem problema | 12 páginas × 6 larguras (360, 390, 768, 1024, 1440, 1920) × 2 temas: sem rolagem horizontal, sem imagem quebrada, sem erro de console nem HTTP ≥ 400, tema aplicado |
| `matrix-xb.js` Firefox | **72/72** | mesmas páginas, larguras 390, 1024, 1440, 2 temas |
| `matrix-xb.js` WebKit | **72/72** | idem. Ignora um aviso do WebKit sobre `interactive-widget` na meta viewport (chave que só o Chromium usa; inofensivo) |
| `xb-func.js` Firefox e WebKit | **16/16** | banners, FAQ, tema, ficha do produto, botão de compra, passagem de conta, loja aberta [Simulado] |
| `func1.js` | 24/24 | carrossel de banners (setas, pontos, teclado, toque) e FAQ (loja aberta [Simulado]) |
| `func2.js` | 21/21 | foco por teclado, tamanhos do rodapé, ficha técnica |
| `func3.js` | 30/30 | Área do leitor: telas, validação por campo, “não configurado”, olho de senha |
| `func4.js` | 32/32 | seletor de frete (rádio nativo, foco, estados) |
| `vis.js` | 5/5 | sem JavaScript, movimento reduzido |
| `conta1.js` | 12/12 [Simulado] | passagem para a conta da loja, loja fora do ar, sem loja (390 px), nada gravado em storage/cookies |
| `banner-mobile.js` | 1/1 [Simulado] | arte 4:3 de celular dentro de `<picture>` mantém a proporção |
| `refs.js` | sem referência quebrada | só dois falsos positivos de modelos `${…}` em `produto.js`; arquivos sem uso listados (inclui `julia-lopes-ilustracao.png`, anterior à nova arte) |

Estes roteiros comprovam o comportamento **no site estático**; o resultado “passou” com loja simulada não prova a loja de verdade, e vice-versa.

### Revisão visual

76 capturas em `revisao/2026-12-08/` (pasta ignorada pelo Git, nome `<estado>-<página>-<largura>-<tema>.png`): home em 6 larguras e 2 temas (página inteira em 390/768/1440), produtos, conta (entrar, criar conta, recuperar senha, passagem, loja fora do ar), as cinco políticas e os estados de loja “aberta” e “indisponível” [Simulado]. Os scripts estão em `revisao/2026-12-08/testes/`.

## Não executado (e por quê)

- Pagamento em sandbox, webhooks, estorno e Pix expirado: **sem conta de provedor**.
- Frete real (Melhor Envio/outro): **não contratado**; só o método fixo de teste.
- Entrega real de e-mail, SPF/DKIM: **sem remetente/domínio**; e-mails só foram capturados.
- Login com Google e Firebase (emulador incluso): **fora da arquitetura**, não implementado/ligado.
- Loja em hospedagem real, MySQL/MariaDB, HTTPS real, CDN/proxy: **não existe**.
- Teste de carga e de intrusão, acessibilidade com leitor de tela, Safari/iOS e Android reais, desempenho (Lighthouse).
- `php -l` e testes unitários PHP do plugin.

## Como repetir

Veja `revisao/2026-12-08/testes/LEIAME.md` (cópia local dos scripts) e o checklist de homologação em `docs/CONFIGURACAO-EXTERNA.md` (item 8), que deve ser executado na loja de verdade antes de abrir a venda.
