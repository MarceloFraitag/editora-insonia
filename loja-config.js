/* Configuração pública da loja (WooCommerce). Nada secreto vive aqui: este arquivo é baixado por qualquer visitante.
   Cada ambiente publica o seu (homologação e produção NUNCA apontam para a mesma loja).

   apiBase: endereço da API pública do plugin wordpress/mu-plugins/insonia-loja.php, sem barra final.
            Exemplo: 'https://loja.exemplo.com.br/wp-json/insonia/v1'
            Vazio = loja ainda não conectada. Nesse estado o site NUNCA mostra "pré-venda aberta" nem libera compra,
            mesmo depois de 10/12/2026 às 10h: quem libera é o servidor da loja, não o relógio do navegador.
   O site que usa esta API precisa estar em INSONIA_LOJA_ORIGENS no wp-config.php da loja (CORS). */
window.INSOMNIA_LOJA = Object.freeze({
  apiBase: '',
  timeoutMs: 6000
});
