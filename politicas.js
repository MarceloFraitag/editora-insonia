/* Páginas de política: preenche os campos que dependem da Editora a partir de INSOMNIA_FORNECEDOR (catalog.js).
   Campo sem valor continua como "a informar pela Editora". Com politicasAprovadasEm preenchida, o aviso de minuta
   provisória dá lugar à data de vigência. Nada é inventado aqui: sem cadastro, nada é preenchido. */
(() => {
  'use strict';

  const data = window.INSOMNIA_FORNECEDOR || {};

  document.querySelectorAll('[data-fornecedor]').forEach((node) => {
    const value = data[node.dataset.fornecedor];
    if (typeof value === 'string' && value.trim()) node.textContent = value.trim();
  });

  const status = document.querySelector('[data-policy-status]');
  if (status && /^\d{4}-\d{2}-\d{2}$/.test(String(data.politicasAprovadasEm || ''))) {
    const [year, month, day] = data.politicasAprovadasEm.split('-').map(Number);
    const label = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
    status.textContent = `Versão em vigor desde ${label}.`;
    status.classList.add('is-approved');
  }
})();
