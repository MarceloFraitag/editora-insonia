# Pendências que dependem da Elena / da Editora

Nada abaixo foi inventado: cada item aparece no site como “a informar/definir pela Editora” ou está desligado até a resposta. Itens marcados com **(bloqueia a abertura)** impedem a venda real.

## 1. Identificação do fornecedor (obrigatória na loja)

A identificação deve estar visível no site e nas políticas (Decreto 7.962/2013, art. 2º; LGPD, arts. 9º e 41). Preencher em `catalog.js` → `INSOMNIA_FORNECEDOR`; as cinco páginas de política e o rodapé leem desse objeto.

| Campo | Para quê |
| --- | --- |
| `razaoSocial` | Nome empresarial. **(bloqueia a abertura)** |
| `cnpj` | Inscrição no CNPJ. **(bloqueia a abertura)** |
| `endereco` | Endereço físico e eletrônico para contato e notificação judicial. **(bloqueia a abertura)** |
| `emailAtendimento` | Canal de atendimento (resposta em até 5 dias, art. 4º, V e VII do Decreto 7.962/2013). **(bloqueia a abertura)** |
| `horarioAtendimento` | Horário do atendimento. |
| `encarregadoNome` / `encarregadoContato` | Encarregado de dados (LGPD, art. 41). **(bloqueia a abertura)** |
| `politicasAprovadasEm` | Data (AAAA-MM-DD) em que a Editora aprovou as políticas. Enquanto for `null`, as páginas se apresentam como **minuta provisória**. |

## 2. Decisões de política (campos “a definir pela Editora”)

| Assunto | Onde aparece | O que falta |
| --- | --- | --- |
| Meios de pagamento aceitos e **condições de parcelamento** | Política de Pagamento | Quais meios (Pix, cartão…), parcelas e eventuais juros. |
| Prazo para pagar (Pix/boleto) e cancelamento de pedido não pago | Política de Pagamento | Prazos. |
| **Prazos de retenção** de dados | Política de Privacidade | Por quanto tempo cada dado é mantido. |
| Condições de **novo envio** (endereço incorreto, ausência de quem receba) | Política de Entrega | Quem paga, quantas tentativas. |
| Procedimento de **desistência na pré-venda** antes do envio | Trocas e Devoluções | Como o cliente solicita. |
| Condições mais favoráveis que a lei (opcional) | Trocas e Devoluções | Se existirem. |
| Prestadores que tratam dados (gateway, transportadora, e-mail) | Política de Privacidade | Nomes reais após a contratação. |

A redação das minutas foi feita com base no CDC (arts. 18, 26, 30, 31, 35, 49), no Decreto 7.962/2013 e na LGPD. **Recomenda-se revisão jurídica antes de `politicasAprovadasEm`.**

## 3. Catálogo e produto

- **SKU de produção** (hoje `PENDENTE-NDEP-FIS`, `PENDENTE-KIT-GUMIHO`, `PENDENTE-KIT-ZUMBI`).
- **Preço de venda** de cada item **(bloqueia a abertura)** e **estoque** inicial de cada um, incluindo os kits.
- **Peso e dimensões com embalagem** de cada item (alimentam o frete) **(bloqueia a abertura)**.
- Conferir a **lista de brindes** de cada kit (quantidades, formato A3 dos pôsteres).
- Ficha técnica das **edições** (ISBN, páginas e dimensões do Kit Gumiho e do Kit Zumbi): só aparecem quando informadas (`docs/FICHAS-TECNICAS.md`).
- Arte oficial dos kits e dos brindes (hoje os kits usam a capa do livro).
- Arte dos banners e dos cards na especificação de `README.md` (mobile: proporção e margem de segurança; card: 1200 × 1500 px, 4:5, área segura de 90%).

## 4. Operação

- **Chave de abertura**: decidir quem liga `INSONIA_LOJA_VENDAS_LIBERADAS` e depois de qual checklist (`docs/CONFIGURACAO-EXTERNA.md`). A pré-venda está marcada para 10/12/2026 às 10h (Brasília); sem as dependências acima, o site mostra “indisponível”, nunca “aberta”.
- Provedor de **pagamento** (conta e aprovação) e **transportadora/agregador de frete** (conta, contrato, CEP de origem). **Nada foi contratado.**
- **Hospedagem** do WordPress/WooCommerce (HTTPS, backups, atualizações) e **domínio** da loja.
- **E-mail transacional** (remetente do domínio, SPF/DKIM) para confirmação de e-mail, pedido e recuperação de senha.
- Decidir sobre **login com Google** (exigiria plugin de login social no WordPress; hoje não existe).
- Decidir quando remover `noindex` (indexação em buscadores) e qual será o domínio final (canonical, imagem de compartilhamento).
- Confirmar se o **Instagram** e demais redes das autoras são os perfis oficiais (`catalog.js`).
- Nota fiscal: definir emissão e tributação com a contabilidade (fora do escopo do site).
