# Fichas técnicas

A ficha técnica de cada página de produto é montada por **um único código** (`specsMarkup` em `produto.js`) a partir dos campos de `catalog.js`. Não há tabelas duplicadas em HTML. **Linhas sem dado confirmado não aparecem** (nunca “—” nem “a definir”).

## Regras

- Dado só entra no catálogo com **confirmação da editora**. Nenhum ISBN, número de páginas, dimensão ou prazo é inventado ou copiado de outro produto.
- **Kits não herdam** ISBN, páginas e dimensões do livro: a edição de luxo e a brochura são produtos físicos diferentes até a editora informar o contrário.
- “Data de lançamento” não existe nas páginas em pré-venda; a linha **Pré-venda** mostra a abertura (`preSale.opensAt`, mesma data da contagem regressiva).
- O preço **não** vem do catálogo: vem do WooCommerce, pelo estado da loja (`priceCents` do catálogo permanece `null`).

## Ficha consolidada (o que a página mostra hoje)

| Linha | Não Descanse em Paz | Kit Gumiho — Edição de Luxo | Kit Zumbi — Edição Brochura |
| --- | --- | --- | --- |
| Título | Não Descanse em Paz | Não Descanse em Paz | Não Descanse em Paz |
| Edição | — (oculta) | Edição de Luxo | Edição Brochura |
| Autora | Júlia Lopes | Júlia Lopes | Júlia Lopes |
| Editora | Editora Insônia | Editora Insônia | Editora Insônia |
| Gêneros | Dark Romance, Fantasia Sombria, Ficção | idem | idem |
| ISBN | **978-65-02-02418-8** | — (oculta) | — (oculta) |
| Número de páginas | **558** | — (oculta) | — (oculta) |
| Formato | Livro físico | Kit com livro físico e brindes | Kit com livro físico e brindes |
| Dimensões | **16 × 23 cm** | — (oculta) | — (oculta) |
| Acabamento | — (oculta) | Capa dura | Capa brochura |
| Corte | — (oculta) | Pintura trilateral | Sem pintura |
| Idioma | Português | Português | Português |
| Pré-venda | 10/12/2026 às 10h | 10/12/2026 às 10h | 10/12/2026 às 10h |

Brindes (seção do kit, não da ficha):

- **Kit Gumiho:** 2 pôsteres A3 · 3 cards A6 · 5 cartas de tarô personalizadas · 1 photocard Hyuk · 1 ímã de geladeira · 1 ecobag · 1 cartela de adesivos · 1 marcador em formato de caixão · 1 marcador ilustrado frente e verso.
- **Kit Zumbi:** 1 pôster A3 · 3 cards A6 · Photocard Hyuk · Marcador ilustrado frente e verso.

Origem dos dados: ISBN, páginas, dimensões e idioma do livro vêm da ficha oficial enviada pela editora em 08/12/2026. Acabamento, corte e brindes dos kits são os que já estavam no catálogo (os pôsteres foram ajustados para formato A3 nesta consolidação). **Conferir a lista de brindes e as quantidades com a Elena** antes de abrir a venda (ver `docs/PENDENCIAS-ELENA.md`).

## Como completar uma ficha

1. Preencher o campo em `catalog.js` (`isbn`, `pages`, `size`, `binding`, `edge`, `language`) com o valor **confirmado**.
2. Conferir a página do produto em claro e escuro, no celular e no desktop (a linha passa a aparecer sozinha).
3. No WooCommerce, usar os mesmos valores nos atributos do produto e **acrescentar peso e dimensões com embalagem** (usados no frete; não aparecem para o leitor).

## Outros livros do catálogo

*Gargoyle Love* mantém os dados que já estavam no catálogo (528 páginas, 16 × 23 cm); *Gargoyle Game* e o volume 3 não têm dados confirmados e, por isso, mostram só as linhas conhecidas. Esses três não são da pré-venda e não foram alterados nesta consolidação.
