/* Cálculo de frete e prazo — placeholder para o widget do Melhor Envio.

   Ponto de montagem: o elemento [data-melhor-envio-mount] criado por InsoniaFrete.mount().
   Hoje ele contém apenas o formulário de CEP e a área de resultados, sem nenhuma chamada de rede,
   credencial ou valor simulado. Na integração oficial, substitua o conteúdo de
   [data-melhor-envio-mount] pelo widget e mantenha o título e o contêiner .shipping; os estilos
   do componente ficam na seção "Frete" de produto.css. */
(() => {
  'use strict';

  let sequence = 0;

  // Máscara 00000-000: mantém só dígitos (até 8) e insere o hífen depois do quinto.
  function maskCep(value) {
    const digits = String(value).replace(/\D/g, '').slice(0, 8);
    return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
  }

  function mount(target) {
    if (!target) return null;
    const id = `shipping-${++sequence}`;
    target.innerHTML = `
      <section class="shipping" aria-labelledby="${id}-title">
        <div class="shipping-head">
          <h2 class="shipping-title" id="${id}-title">Calcular frete e prazo</h2>
          <span class="shipping-soon">Em breve</span>
        </div>
        <div class="shipping-widget" data-melhor-envio-mount>
          <form class="shipping-form" novalidate>
            <label class="shipping-label" for="${id}-cep">CEP de entrega</label>
            <div class="shipping-field">
              <input class="shipping-input" id="${id}-cep" name="cep" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="9" placeholder="00000-000" aria-describedby="${id}-hint ${id}-results">
              <button class="button button-outline shipping-submit" type="submit">Calcular</button>
            </div>
            <p class="shipping-hint" id="${id}-hint">O cálculo por CEP estará disponível em breve, com o Melhor Envio.</p>
          </form>
        </div>
        <div class="shipping-results" id="${id}-results" role="status" aria-live="polite" data-shipping-results>
          <p class="shipping-placeholder">Os valores e prazos de entrega aparecerão aqui.</p>
        </div>
      </section>`;

    const form = target.querySelector('.shipping-form');
    const input = target.querySelector('.shipping-input');
    const results = target.querySelector('[data-shipping-results]');

    input.addEventListener('input', () => {
      input.value = maskCep(input.value);
      input.removeAttribute('aria-invalid');
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const valid = /^\d{5}-\d{3}$/.test(input.value);
      input.toggleAttribute('aria-invalid', !valid);
      results.innerHTML = valid
        ? '<p class="shipping-placeholder">O cálculo de frete ainda não está disponível. Em breve você poderá consultar valores e prazos por aqui.</p>'
        : '<p class="shipping-placeholder is-error">Informe um CEP válido, com 8 dígitos.</p>';
      if (!valid) input.focus();
    });

    return target;
  }

  window.InsoniaFrete = Object.freeze({ mount, maskCep });
})();
