(() => {
'use strict';

let history = [];

function primeFactors(n) {
  const factors = [];
  const counts = { candidates: 0, modulo: 0, divisions: 0 };
  const steps = [];
  for (let p = 2; p * p <= n; p++) {
    counts.candidates++;
    counts.modulo++;
    if (n % p === 0) {
      const before = n;
      let exp = 0;
      counts.modulo++;
      while (n % p === 0) {
        exp++;
        n = Math.floor(n / p);
        counts.divisions++;
        counts.modulo++;
      }
      factors.push([p, exp]);
      steps.push({ from: p, to: p, before, after: n, modulo: exp + 2, divisions: exp });
    } else {
      const last = steps[steps.length - 1];
      if (last && last.divisions === 0) {
        last.to = p;
        last.modulo++;
      } else {
        steps.push({ from: p, to: p, before: n, after: n, modulo: 1, divisions: 0 });
      }
    }
  }
  if (n > 1) {
    factors.push([n, 1]);
    steps.push({ from: n, to: n, before: n, after: n, modulo: 0, divisions: 0, residual: true });
  }
  return { factors, counts, steps };
}

function renderExpression(container, factors) {
  container.textContent = '';
  factors.forEach(([base, exp], idx) => {
    if (idx > 0) {
      const sep = document.createElement('span');
      sep.className = 'factor-sep';
      sep.textContent = '×';
      container.appendChild(sep);
    }
    const baseEl = document.createElement('span');
    baseEl.className = 'factor-base';
    baseEl.textContent = String(base);
    container.appendChild(baseEl);
    if (exp > 1) {
      const expEl = document.createElement('sup');
      expEl.className = 'factor-exp';
      expEl.textContent = String(exp);
      container.appendChild(expEl);
    }
  });
}

function plainExpression(factors) {
  return factors.map(([base, exp]) =>
    exp > 1 ? `${base}^${exp}` : `${base}`
  ).join(' × ');
}

function factorize() {
  const input = document.getElementById('numInput');
  const errorMsg = document.getElementById('errorMsg');
  const resultCard = document.getElementById('resultCard');

  errorMsg.textContent = '';

  const raw = input.value.trim();
  if (!raw) { errorMsg.textContent = 'Введите число.'; return; }

  const n = Number(raw);
  if (!Number.isInteger(n) || n < 2) {
    errorMsg.textContent = 'Введите целое число ≥ 2.';
    return;
  }
  if (n > 999_999_999_999) {
    errorMsg.textContent = 'Число слишком велико: максимум 999999999999.';
    return;
  }

  const { factors, counts, steps } = primeFactors(n);

  renderExpression(document.getElementById('factDisplay'), factors);

  const isPrime = factors.length === 1 && factors[0][1] === 1;
  const isPerfectPower = factors.every(([, exp]) => exp === factors[0][1]) && factors[0][1] > 1;
  const totalFactors = factors.reduce((sum, [, exp]) => sum + exp, 0);
  const distinctPrimes = factors.length;

  const statsRow = document.getElementById('statsRow');
  statsRow.textContent = '';
  const stats = [
    ['Простое число', isPrime ? 'да' : 'нет', isPrime ? 'yes' : 'no'],
    ['Разных простых множителей', String(distinctPrimes), ''],
    ['Множителей с повторами', String(totalFactors), ''],
    ['Все степени равны и > 1', isPerfectPower ? 'да' : 'нет', isPerfectPower ? 'yes' : 'no'],
  ];
  for (const [label, value, cls] of stats) {
    const item = document.createElement('div');
    item.className = 'stat-item';
    const labelEl = document.createElement('div');
    labelEl.className = 'stat-label';
    labelEl.textContent = label;
    const valueEl = document.createElement('div');
    valueEl.className = cls ? `stat-value ${cls}` : 'stat-value';
    valueEl.textContent = value;
    item.append(labelEl, valueEl);
    statsRow.appendChild(item);
  }

  const chips = document.getElementById('factorChips');
  chips.textContent = '';
  for (const [base, exp] of factors) {
    const chip = document.createElement('div');
    chip.className = 'factor-chip';
    const baseSpan = document.createElement('span');
    baseSpan.className = 'fc-base';
    baseSpan.textContent = String(base);
    const countSpan = document.createElement('span');
    countSpan.className = 'fc-count';
    countSpan.textContent = `× ${exp}`;
    chip.append(baseSpan, countSpan);
    chips.appendChild(chip);
  }

  const opBody = document.querySelector('#operationCounts tbody');
  opBody.textContent = '';
  for (const [label, value] of [
    ['Кандидаты p', counts.candidates],
    ['Проверки остатка %', counts.modulo],
    ['Успешные деления', counts.divisions],
  ]) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = label;
    const td = document.createElement('td');
    td.textContent = String(value);
    tr.append(th, td);
    opBody.appendChild(tr);
  }

  const stepsBody = document.querySelector('#divisionSteps tbody');
  stepsBody.textContent = '';
  for (const step of steps) {
    const tr = document.createElement('tr');
    const cells = [
      step.residual ? `${step.from} (в ответ)` : step.from === step.to ? String(step.from) : `${step.from}…${step.to}`,
      `${step.before} → ${step.after}`,
      String(step.modulo),
      String(step.divisions),
    ];
    for (const text of cells) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    }
    stepsBody.appendChild(tr);
  }

  resultCard.hidden = false;
  addToHistory(n, factors);
}

function addToHistory(n, factors) {
  history = history.filter(item => item.n !== n);
  history.unshift({ n, factors });
  if (history.length > 20) history.pop();
  renderHistory();
}

function renderHistory() {
  const card = document.getElementById('historyCard');
  const list = document.getElementById('historyList');
  list.textContent = '';

  if (history.length === 0) {
    card.hidden = true;
    return;
  }

  card.hidden = false;
  for (const { n, factors } of history) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item';
    const numSpan = document.createElement('span');
    numSpan.className = 'h-num';
    numSpan.textContent = n.toLocaleString();
    const exprSpan = document.createElement('span');
    exprSpan.className = 'h-expr';
    exprSpan.textContent = `= ${plainExpression(factors)}`;
    btn.append(numSpan, exprSpan);
    btn.addEventListener('click', () => loadFromHistory(n));
    list.appendChild(btn);
  }
}

function loadFromHistory(n) {
  document.getElementById('numInput').value = n;
  factorize();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function clearHistory() {
  history = [];
  renderHistory();
}

function loadExample(n) {
  document.getElementById('numInput').value = n;
  factorize();
}

document.getElementById('numInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') factorize();
});
document.getElementById('factorizeBtn').addEventListener('click', factorize);
document.getElementById('clearHistoryBtn').addEventListener('click', clearHistory);
for (const btn of document.querySelectorAll('[data-example]')) {
  btn.addEventListener('click', () => loadExample(Number(btn.dataset.example)));
}
})();
