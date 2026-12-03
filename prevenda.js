/* Guia "Como funciona a pré-venda da Insônia?".
   O conteúdo oficial vem de INSOMNIA_PRESALE_GUIDE (catalog.js). O script preenche todo elemento
   [data-presale-guide] da página (home) e expõe InsoniaPreVenda.mount() para a página de produto. */
(() => {
  'use strict';

  const guide = window.INSOMNIA_PRESALE_GUIDE;
  let sequence = 0;

  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  // Ícones discretos, no mesmo traço fino dos demais ícones do site.
  const icons = {
    mail: '<path d="M4 6.5h16v11H4z"/><path d="m4.5 7 7.5 6 7.5-6"/>',
    calendar: '<path d="M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4"/>',
    hourglass: '<path d="M7 4h10M7 20h10M8 4c0 4 3 5 4 8-1 3-4 4-4 8M16 4c0 4-3 5-4 8 1 3 4 4 4 8"/>',
    truck: '<path d="M3.5 6.5h10v9h-10zM13.5 9.5h4l3 3v3h-7"/><circle cx="7.5" cy="17.5" r="1.7"/><circle cx="16.5" cy="17.5" r="1.7"/>'
  };

  function stepMarkup(step, index) {
    const number = String(index + 1).padStart(2, '0');
    const highlight = step.highlight ? `
        <p class="presale-deadline"><strong class="presale-deadline-value">${escape(step.highlight.value)}</strong><span class="presale-deadline-text"><b>${escape(step.highlight.unit)}</b>${escape(step.highlight.caption)}</span></p>` : '';
    return `
      <li class="presale-step${step.highlight ? ' is-deadline' : ''}">
        <span class="presale-step-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icons[step.icon] || ''}</svg></span>
        <div class="presale-step-body">
          <p class="presale-step-number" aria-hidden="true">${number}</p>
          <h3 class="presale-step-title">${escape(step.title)}</h3>
          <p class="presale-step-text">${escape(step.text)}</p>${highlight}
          ${step.note ? `<p class="presale-step-note">${escape(step.note)}</p>` : ''}
        </div>
      </li>`;
  }

  function mount(target) {
    if (!target || !guide) return null;
    const id = `presale-guide-${++sequence}`;
    target.innerHTML = `
      <div class="presale-guide" aria-labelledby="${id}-title" role="group">
        <header class="presale-guide-head">
          <p class="eyebrow">Pré-venda</p>
          <h2 class="presale-guide-title" id="${id}-title">${escape(guide.title)}</h2>
          <p class="presale-guide-lead">${escape(guide.lead)}</p>
          <p class="presale-guide-intro">${escape(guide.intro)}</p>
        </header>
        <ol class="presale-steps">${guide.steps.map(stepMarkup).join('')}</ol>
        <p class="presale-guide-closing">${escape(guide.closing)}</p>
      </div>`;
    return target;
  }

  document.querySelectorAll('[data-presale-guide]').forEach(mount);
  window.InsoniaPreVenda = Object.freeze({ mount });
})();
