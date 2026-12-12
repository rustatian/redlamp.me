(() => {
'use strict';

// ─── State ────────────────────────────────────────────────────────────────────
let words = [];
let graph = {};        // word -> [neighbors]
let positions = {};    // word -> {x, y}
let bfsPath = [];      // ordered path from BFS
let bfsVisited = new Set();
let graphCounts = { pairs: 0, characters: 0, edges: 0 };
let layoutCounts = { rounds: 0, pairs: 0, neighbors: 0, updates: 0 };
let bfsCounts = null;
let drawCounts = { edges: 0, vertices: 0, pathTests: 0 };

// Canvas pan/zoom
let offsetX = 0, offsetY = 0, scale = 1;
let dragging = false, dragStart = { x: 0, y: 0 }, dragOffset = { x: 0, y: 0 };

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

// ─── Helpers ─────────────────────────────────────────────────────────────────
function diffByOne(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    graphCounts.characters++;
    if (a[i] !== b[i]) diff++;
  }
  return diff === 1;
}

function buildGraph() {
  graph = {};
  graphCounts = { pairs: 0, characters: 0, edges: 0 };
  for (const w of words) graph[w] = [];
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++) {
      graphCounts.pairs++;
      if (diffByOne(words[i], words[j])) {
        graphCounts.edges++;
        graph[words[i]].push(words[j]);
        graph[words[j]].push(words[i]);
      }
    }
}

function layoutGraph() {
  const n = words.length;
  layoutCounts = { rounds: 0, pairs: 0, neighbors: 0, updates: 0 };
  if (n === 0) { positions = {}; return; }

  const cx = 0, cy = 0, r = Math.min(200, 60 * n);
  words.forEach((w, i) => {
    const angle = (2 * Math.PI * i) / n;
    positions[w] = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

  for (let iter = 0; iter < 300; iter++) {
    layoutCounts.rounds++;
    const forces = {};
    words.forEach(w => { forces[w] = { x: 0, y: 0 }; });

    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j < words.length; j++) {
        layoutCounts.pairs++;
        const a = words[i], b = words[j];
        const dx = positions[b].x - positions[a].x;
        const dy = positions[b].y - positions[a].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.1;
        const repulse = 8000 / (dist * dist);
        forces[a].x -= repulse * dx / dist;
        forces[a].y -= repulse * dy / dist;
        forces[b].x += repulse * dx / dist;
        forces[b].y += repulse * dy / dist;
      }
    }

    for (const a of words) {
      for (const b of graph[a]) {
        layoutCounts.neighbors++;
        const dx = positions[b].x - positions[a].x;
        const dy = positions[b].y - positions[a].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.1;
        const attract = (dist - 120) * 0.05;
        forces[a].x += attract * dx / dist;
        forces[a].y += attract * dy / dist;
      }
    }

    const damping = 0.85;
    words.forEach(w => {
      layoutCounts.updates++;
      positions[w].x += forces[w].x * damping;
      positions[w].y += forces[w].y * damping;
    });
  }
}

// ─── BFS ─────────────────────────────────────────────────────────────────────
function bfs(start, end) {
  if (!graph[start] || !graph[end]) return null;
  const queue = [[start]];
  const visited = new Set([start]);
  const counts = { removed: 0, neighbors: 0, copied: 0, shifts: 0, peakPaths: 1, peakEntries: 1, depth: 1 };
  let queuedEntries = 1;
  while (queue.length) {
    counts.shifts += queue.length - 1;
    const path = queue.shift();
    counts.removed++;
    queuedEntries -= path.length;
    const node = path[path.length - 1];
    if (node === end) return { path, visited, counts };
    for (const nb of (graph[node] || [])) {
      counts.neighbors++;
      if (!visited.has(nb)) {
        visited.add(nb);
        queue.push([...path, nb]);
        counts.copied += path.length;
        queuedEntries += path.length + 1;
        counts.peakPaths = Math.max(counts.peakPaths, queue.length);
        counts.peakEntries = Math.max(counts.peakEntries, queuedEntries);
        counts.depth = Math.max(counts.depth, path.length + 1);
      }
    }
  }
  return { path: null, visited, counts };
}

function runBFS() {
  const begin = document.getElementById('beginWord').value.trim().toLowerCase();
  const end = document.getElementById('endWord').value.trim().toLowerCase();
  const box = document.getElementById('resultBox');
  box.textContent = '';

  if (!words.includes(begin) || !words.includes(end)) {
    const err = document.createElement('span');
    err.className = 'result-none';
    err.textContent = 'Оба слова должны быть в списке.';
    box.appendChild(err);
    bfsCounts = null;
    bfsPath = [];
    bfsVisited = new Set();
    draw();
    return;
  }

  const result = bfs(begin, end);
  bfsVisited = result.visited;
  bfsCounts = result.counts;

  if (!result.path) {
    const err = document.createElement('span');
    err.className = 'result-none';
    err.textContent = 'Путь не найден: слова в разных компонентах Graph.';
    box.appendChild(err);
    bfsPath = [];
  } else {
    bfsPath = result.path;
    result.path.forEach((w, i) => {
      const step = document.createElement('span');
      step.className = 'path-step';
      step.textContent = w;
      box.appendChild(step);
      if (i < result.path.length - 1) {
        box.appendChild(document.createTextNode(' '));
        const arrow = document.createElement('span');
        arrow.className = 'path-arrow';
        arrow.textContent = '→';
        box.appendChild(arrow);
        box.appendChild(document.createTextNode(' '));
      }
    });
    box.appendChild(document.createElement('br'));
    const meta = document.createElement('span');
    meta.className = 'result-meta';
    meta.textContent = `Слов в пути: ${result.path.length}; замен букв: ${result.path.length - 1}`;
    box.appendChild(meta);
  }
  draw();
}

function clearBFS() {
  bfsPath = [];
  bfsVisited = new Set();
  bfsCounts = null;
  document.getElementById('resultBox').textContent = 'Здесь появится путь';
  draw();
}

function showCounts(id, rows) {
  const tbody = document.querySelector(`#${id} tbody`);
  tbody.textContent = '';
  for (const [label, value] of rows) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = label;
    const td = document.createElement('td');
    td.textContent = String(value);
    tr.append(th, td);
    tbody.appendChild(tr);
  }
}

function renderCounts() {
  showCounts('graphCounts', [['Слова V', words.length], ['Рёбра E', graphCounts.edges], ['Длина L', words[0]?.length || 0], ['Пары слов', graphCounts.pairs], ['Сравнения позиций', graphCounts.characters], ['Ссылки в Adjacency List', 2 * graphCounts.edges]]);
  showCounts('layoutCounts', [['Раунды', layoutCounts.rounds], ['Посещения пар', layoutCounts.pairs], ['Посещения соседей', layoutCounts.neighbors], ['Обновления координат', layoutCounts.updates]]);
  document.getElementById('bfsCaption').textContent = bfsCounts ? 'Последний поиск' : 'Запустите BFS для текущего набора';
  showCounts('bfsCounts', bfsCounts ? [['Извлечения из Queue', bfsCounts.removed], ['Просмотры соседей', bfsCounts.neighbors], ['Копии ссылок префикса', bfsCounts.copied], ['Сдвиги ссылок Queue (модель)', bfsCounts.shifts], ['Пик путей в Queue', bfsCounts.peakPaths], ['Пик ссылок на слова в Queue', bfsCounts.peakEntries], ['Самый длинный путь D', bfsCounts.depth], ['Слова в ответе P', bfsPath.length]] : []);
  showCounts('drawCounts', [['Нарисовано рёбер', drawCounts.edges], ['Нарисовано вершин', drawCounts.vertices], ['Проверки позиций в some()', drawCounts.pathTests]]);
}

// ─── Drawing ──────────────────────────────────────────────────────────────────
const NODE_R = 28;

function draw() {
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  drawCounts = { edges: 0, vertices: 0, pathTests: 0 };
  if (words.length === 0) { renderCounts(); return; }

  ctx.save();
  ctx.translate(W / 2 + offsetX, H / 2 + offsetY);
  ctx.scale(scale, scale);

  const pathSet = new Set(bfsPath);

  for (const a of words) {
    for (const b of graph[a]) {
      if (a < b) {
        drawCounts.edges++;
        const onPath = bfsPath.length > 1 && bfsPath.some((w, i) => {
          drawCounts.pathTests++;
          return i < bfsPath.length - 1 && ((bfsPath[i] === a && bfsPath[i + 1] === b) || (bfsPath[i] === b && bfsPath[i + 1] === a));
        });
        ctx.beginPath();
        ctx.moveTo(positions[a].x, positions[a].y);
        ctx.lineTo(positions[b].x, positions[b].y);
        if (onPath) {
          ctx.strokeStyle = '#7c6af7';
          ctx.lineWidth = Math.max(2.5, 2 / scale);
        } else {
          ctx.strokeStyle = '#606080';
          ctx.lineWidth = Math.max(1, 1 / scale);
        }
        ctx.stroke();
      }
    }
  }

  for (const w of words) {
    drawCounts.vertices++;
    const { x, y } = positions[w];
    const isBegin = bfsPath[0] === w;
    const isEnd = bfsPath[bfsPath.length - 1] === w && bfsPath.length > 1;
    const onPath = pathSet.has(w) && !isBegin && !isEnd;
    const visited = bfsVisited.has(w) && !pathSet.has(w);

    ctx.beginPath();
    ctx.arc(x, y, NODE_R, 0, Math.PI * 2);
    if (isBegin || isEnd) ctx.fillStyle = '#1e3a2e';
    else if (onPath) ctx.fillStyle = '#2a1e3a';
    else if (visited) ctx.fillStyle = '#2a1e1e';
    else ctx.fillStyle = '#1e1e2e';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, NODE_R, 0, Math.PI * 2);
    if (isBegin || isEnd) ctx.strokeStyle = '#5cf7a2';
    else if (onPath) ctx.strokeStyle = '#7c6af7';
    else if (visited) ctx.strokeStyle = '#f75c7c';
    else ctx.strokeStyle = '#6060a0';
    ctx.lineWidth = Math.max(1 / scale, isBegin || isEnd ? 2.5 : onPath ? 2 : 1.5);
    ctx.stroke();

    ctx.fillStyle = isBegin || isEnd ? '#5cf7a2' : onPath ? '#b8b0f7' : '#c0c0d8';
    ctx.font = `600 ${Math.max(9 / scale, 13 - w.length)}px JetBrains Mono, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(w, x, y);

    if (pathSet.has(w)) {
      const idx = bfsPath.indexOf(w);
      ctx.fillStyle = '#7c6af7';
      ctx.font = '700 9px JetBrains Mono, monospace';
      ctx.fillText(idx + 1, x + NODE_R * 0.7, y - NODE_R * 0.7);
    }
  }

  ctx.restore();
  renderCounts();
}

function resize() {
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
  resetView();
  draw();
}
new ResizeObserver(resize).observe(canvas.parentElement);

canvas.addEventListener('mousedown', e => {
  dragging = true;
  dragStart = { x: e.clientX, y: e.clientY };
  dragOffset = { x: offsetX, y: offsetY };
});
canvas.addEventListener('mousemove', e => {
  if (!dragging) return;
  offsetX = dragOffset.x + (e.clientX - dragStart.x);
  offsetY = dragOffset.y + (e.clientY - dragStart.y);
  draw();
});
canvas.addEventListener('mouseup', () => { dragging = false; });
canvas.addEventListener('mouseleave', () => { dragging = false; });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  scale *= e.deltaY < 0 ? 1.1 : 0.9;
  scale = Math.max(0.2, Math.min(4, scale));
  draw();
}, { passive: false });

function renderChips() {
  const container = document.getElementById('chips');
  container.textContent = '';
  for (const w of words) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.textContent = w;
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.type = 'button';
    remove.textContent = '✕';
    remove.setAttribute('aria-label', `Удалить ${w}`);
    remove.addEventListener('click', () => removeWord(w));
    chip.appendChild(remove);
    container.appendChild(chip);
  }
  document.getElementById('emptyState').hidden = words.length > 0;
}

function addWord() {
  const input = document.getElementById('newWord');
  const w = input.value.trim().toLowerCase();
  if (!w || words.includes(w)) { input.value = ''; return; }
  if (words.length && w.length !== words[0].length) {
    input.value = '';
    const box = document.getElementById('resultBox');
    box.textContent = '';
    const err = document.createElement('span');
    err.className = 'result-none';
    err.textContent = `Все слова должны иметь одинаковую длину: ${words[0].length}.`;
    box.appendChild(err);
    return;
  }
  words.push(w);
  input.value = '';
  refresh();
}

function removeWord(w) {
  words = words.filter(x => x !== w);
  refresh();
}

function refresh() {
  buildGraph();
  layoutGraph();
  renderChips();
  resetView();
  clearBFS();
}

function resetView() {
  offsetX = 0; offsetY = 0; scale = 1;
  if (!words.length) return;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const word of words) {
    const { x, y } = positions[word];
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  scale = Math.min(1, (canvas.width - 2 * NODE_R) / (maxX - minX + 2 * NODE_R), (canvas.height - 2 * NODE_R) / (maxY - minY + 2 * NODE_R));
  offsetX = -(minX + maxX) / 2 * scale;
  offsetY = -(minY + maxY) / 2 * scale;
}

function loadExample(type) {
  if (type === 'short') {
    words = ['hit', 'hot', 'dot', 'dog', 'lot', 'log', 'cog'];
    document.getElementById('beginWord').value = 'hit';
    document.getElementById('endWord').value = 'cog';
  } else {
    words = ['cat', 'bat', 'bad', 'ban', 'can', 'cap', 'map', 'mat', 'mad', 'man', 'tan', 'tap', 'top', 'cop', 'cod', 'cog', 'log', 'lot', 'hot', 'hit'];
    document.getElementById('beginWord').value = 'cat';
    document.getElementById('endWord').value = 'cog';
  }
  refresh();
}

document.getElementById('newWord').addEventListener('keydown', e => {
  if (e.key === 'Enter') addWord();
});
document.getElementById('addWordBtn').addEventListener('click', addWord);
document.getElementById('shortExampleBtn').addEventListener('click', () => loadExample('short'));
document.getElementById('longExampleBtn').addEventListener('click', () => loadExample('long'));
document.getElementById('runBfsBtn').addEventListener('click', runBFS);
document.getElementById('clearBfsBtn').addEventListener('click', clearBFS);

resize();
loadExample('short');
runBFS();
})();
