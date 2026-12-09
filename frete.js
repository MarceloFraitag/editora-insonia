/* Cálculo de frete e prazo na página do produto.

   Os valores NUNCA são calculados nem inventados aqui: vêm do plugin da loja (insonia-loja.php), que consulta os métodos de
   entrega reais do WooCommerce (por exemplo, o plugin do Melhor Envio, quando contratado e configurado pela editora).
   Enquanto a loja não informar que o cálculo está disponível (InsoniaLoja.state.shippingQuote), o formulário só valida o CEP
   e avisa, com sinceridade, que a consulta ainda não está disponível. O valor final do frete é sempre o do pedido, calculado
   no servidor da loja a partir do carrinho. Estilos do componente: seção "Frete" de produto.css. */
(() => {
  'use strict';

  let sequence = 0;

  // Máscara 00000-000: mantém só dígitos (até 8) e insere o hífen depois do quinto.
  function maskCep(value) {
    const digits = String(value).replace(/\D/g, '').slice(0, 8);
    return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
  }

  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const MESSAGES = {
    invalid: 'Informe um CEP válido, com 8 dígitos.',
    off: 'O cálculo de frete por CEP ainda não está disponível neste site.',
    none: 'Não encontramos opções de entrega para este CEP e este produto.',
    busy: 'Muitas consultas seguidas. Aguarde um minuto e tente de novo.',
    down: 'Não foi possível consultar o frete agora. Tente novamente em instantes.'
  };

  function mount(target, { slug } = {}) {
    if (!target) return null;
    const id = `shipping-${++sequence}`;
    target.innerHTML = `
      <section class="shipping" aria-labelledby="${id}-title">
        <div class="shipping-head">
          <h2 class="shipping-title" id="${id}-title">Calcular frete e prazo</h2>
          <span class="shipping-soon" data-shipping-badge>Indisponível por ora</span>
        </div>
        <div class="shipping-widget" data-shipping-widget>
          <form class="shipping-form" novalidate>
            <label class="shipping-label" for="${id}-cep">CEP de entrega</label>
            <div class="shipping-field">
              <input class="shipping-input" id="${id}-cep" name="cep" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="9" placeholder="00000-000" aria-describedby="${id}-hint ${id}-results">
              <button class="button button-outline shipping-submit" type="submit">Calcular</button>
            </div>
            <p class="shipping-hint" id="${id}-hint" data-shipping-hint></p>
          </form>
        </div>
        <div class="shipping-results" id="${id}-results" role="status" aria-live="polite" data-shipping-results>
          <p class="shipping-placeholder">Os valores e prazos de entrega aparecerão aqui.</p>
        </div>
      </section>`;

    const form = target.querySelector('.shipping-form');
    const input = target.querySelector('.shipping-input');
    const submit = target.querySelector('.shipping-submit');
    const results = target.querySelector('[data-shipping-results]');
    const badge = target.querySelector('[data-shipping-badge]');
    const hint = target.querySelector('[data-shipping-hint]');
    let request = 0;

    const message = (text, error = false) => { results.innerHTML = `<p class="shipping-placeholder${error ? ' is-error' : ''}"></p>`; results.firstChild.textContent = text; };

    // A disponibilidade vem da loja e pode mudar com a página aberta.
    const available = () => window.InsoniaLoja?.state.shippingQuote === true && Boolean(window.InsoniaLoja.apiBase()) && Boolean(slug);
    function paintMode() {
      const on = available();
      badge.hidden = on;
      hint.textContent = on ? 'Informe o CEP para ver as opções de entrega e os prazos. O valor final aparece no carrinho, antes do pagamento.' : MESSAGES.off;
    }
    paintMode();
    window.addEventListener('insonia:loja', paintMode);

    input.addEventListener('input', () => {
      input.value = maskCep(input.value);
      input.removeAttribute('aria-invalid');
    });

    async function quote(cep) {
      const mine = ++request;
      submit.disabled = true;
      message('Consultando…');
      const controller = new AbortController();
      const abort = window.setTimeout(() => controller.abort(), 10000);
      try {
        const url = `${window.InsoniaLoja.apiBase()}/frete?produto=${encodeURIComponent(slug)}&cep=${cep}&qtd=1`;
        const response = await fetch(url, { credentials: 'omit', signal: controller.signal, headers: { Accept: 'application/json' } });
        if (mine !== request) return;
        if (response.status === 429) return message(MESSAGES.busy, true);
        if (response.status === 400) return message(MESSAGES.invalid, true);
        if (!response.ok) throw new Error(`http ${response.status}`);
        const data = await response.json();
        const options = Array.isArray(data?.options) ? data.options.filter((option) => option && Number.isFinite(option.costCents) && option.label) : [];
        if (data?.status !== 'ok' || !options.length) return message(MESSAGES.none);
        results.innerHTML = '';
        renderOptions(results, options.map((option) => ({
          id: option.id, label: option.label, price: option.costCents === 0 ? 'Grátis' : money.format(option.costCents / 100), detail: option.eta ? `Prazo: ${option.eta}` : ''
        })), { legend: 'Opções de entrega para o CEP informado' });
        results.insertAdjacentHTML('beforeend', '<p class="shipping-placeholder">A modalidade é escolhida no carrinho. O valor final é confirmado no pedido.</p>');
      } catch {
        if (mine === request) message(MESSAGES.down, true);
      } finally {
        window.clearTimeout(abort);
        if (mine === request) submit.disabled = false;
      }
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const valid = /^\d{5}-\d{3}$/.test(input.value);
      input.toggleAttribute('aria-invalid', !valid);
      if (!valid) { message(MESSAGES.invalid, true); input.focus(); return; }
      if (!available()) { message(MESSAGES.off); return; }
      quote(input.value.replace(/\D/g, ''));
    });

    return target;
  }

  // Seletor de opção de entrega (componente visual, sem dados próprios).
  // Recebe as opções de quem as calcula (a API de frete da loja, que usa os métodos de entrega do WooCommerce) e desenha um grupo de botões de rádio:
  // círculo vazio quando não selecionada e círculo com bolinha quando selecionada. O rádio nativo garante teclado
  // (setas, Tab) e leitura por tecnologias assistivas; a área inteira do cartão é clicável.
  //   options: [{ id, label, detail?, price? }]  (textos já formatados; nada é calculado ou inventado aqui)
  //   onChange(option) é chamado quando o leitor escolhe uma opção.
  function renderOptions(target, options, { legend = 'Opções de entrega', onChange } = {}) {
    if (!target || !Array.isArray(options) || !options.length) return null;
    const id = `shipping-options-${++sequence}`;
    const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
    target.innerHTML = `
      <fieldset class="ship-options">
        <legend class="ship-legend">${escape(legend)}</legend>
        ${options.map((option, index) => `
        <label class="ship-option">
          <input class="ship-radio" type="radio" name="${id}" value="${escape(option.id)}" id="${id}-${index}">
          <span class="ship-mark" aria-hidden="true"></span>
          <span class="ship-body"><span class="ship-name">${escape(option.label)}</span>${option.detail ? `<span class="ship-detail">${escape(option.detail)}</span>` : ''}</span>
          ${option.price ? `<span class="ship-price">${escape(option.price)}</span>` : ''}
        </label>`).join('')}
      </fieldset>`;
    target.querySelectorAll('.ship-radio').forEach((radio, index) => {
      radio.addEventListener('change', () => { if (radio.checked) onChange?.(options[index]); });
    });
    return target;
  }

  window.InsoniaFrete = Object.freeze({ mount, maskCep, renderOptions });
})();
