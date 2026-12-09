/* Contagem regressiva do próximo lançamento, usada na página inicial e na página do produto.
   A data vem de preSale.opensAt do livro em catalog.js (única fonte): o bloco [data-countdown]
   indica o livro em data-countdown-product, e o script preenche o <time> da data.
   O relógio é o mesmo dos banners e do FAQ: InsoniaLoja.now() (relógio do servidor da loja quando conectada; relógio do
   aparelho só enquanto não houver loja). Ao chegar a data, a mensagem final depende do estado real da loja. */
(() => {
  'use strict';

  // Mensagens exibidas quando o prazo termina. A contagem nunca mostra valores negativos, e a mensagem só diz que a
  // pré-venda abriu quando a loja confirma; do contrário, informa o que é verdade.
  const loja = window.InsoniaLoja;
  const clock = () => (loja ? loja.now() : Date.now());
  const finishedMessage = () => {
    const phase = loja?.state.phase;
    if (phase === 'open') return 'Chegou o dia da pré-venda!';
    if (phase === 'unavailable') return 'A data de abertura chegou, mas as compras por este site ainda não estão liberadas.';
    return 'Chegou o dia da pré-venda!';
  };

  const units = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };
  const dateFormat = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeZone: 'America/Sao_Paulo'
  });

  const catalog = Array.isArray(window.INSOMNIA_CATALOG) ? window.INSOMNIA_CATALOG : [];

  const countdowns = Array.from(document.querySelectorAll('[data-countdown]'), (section) => {
    const date = section.querySelector('time');
    const preSale = catalog.find((book) => book.slug === section.dataset.countdownProduct)?.preSale;
    if (date && preSale?.opensAt) date.dateTime = preSale.opensAt;
    // O aviso de horário provisório some quando a editora confirmar (timeConfirmed: true).
    if (preSale?.timeConfirmed) section.querySelectorAll('[data-countdown-pending]').forEach((note) => { note.hidden = true; });
    const deadline = Date.parse(date?.dateTime);
    const timer = section.querySelector('[role="timer"]');
    const status = section.querySelector('[data-countdown-status]');
    const values = Object.entries(units).map(([unit, seconds]) => ({
      element: timer?.querySelector(`[data-countdown-unit="${unit}"]`),
      seconds
    }));

    if (!Number.isFinite(deadline) || !timer || !status || values.some(({ element }) => !element)) return null;

    date.textContent = dateFormat.format(deadline);
    return { section, deadline, timer, status, values, finished: false };
  }).filter(Boolean);

  function render(countdown, now) {
    let remaining = Math.max(0, Math.ceil((countdown.deadline - now) / 1000));
    for (const { element, seconds } of countdown.values) {
      // Dias podem passar de dois dígitos; as demais unidades mantêm sempre dois.
      const value = String(Math.floor(remaining / seconds)).padStart(2, '0');
      if (element.textContent !== value) element.textContent = value;
      remaining %= seconds;
    }
    if (countdown.finished && now < countdown.deadline) {
      // O relógio do servidor chegou depois do do aparelho e mostra que a data ainda não passou: volta a contar.
      countdown.finished = false;
      countdown.status.textContent = '';
      countdown.section.classList.remove('is-finished');
    }
    if (now >= countdown.deadline && !countdown.finished) {
      countdown.finished = true;
      countdown.timer.hidden = true;
      countdown.status.textContent = finishedMessage();
      countdown.section.classList.add('is-finished');
    } else if (!countdown.finished) {
      countdown.timer.hidden = false;
    }
  }

  function update() {
    const now = clock();
    countdowns.forEach((countdown) => render(countdown, now));
    return countdowns.some(({ finished }) => !finished);
  }

  // O próximo tique acompanha a virada do segundo, sem acumular atraso.
  let timeout = 0;
  function schedule() {
    window.clearTimeout(timeout);
    if (!update()) return;
    timeout = window.setTimeout(schedule, 1000 - (clock() % 1000) + 20);
  }

  // O estado da loja pode mudar depois da contagem terminar (resposta do servidor, abertura efetiva): atualiza a mensagem.
  window.addEventListener('insonia:loja', () => {
    countdowns.filter(({ finished }) => finished).forEach((countdown) => { countdown.status.textContent = finishedMessage(); });
    schedule();
  });

  schedule();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });
})();
