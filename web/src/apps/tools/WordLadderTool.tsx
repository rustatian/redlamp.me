import { useCallback, useEffect, useRef, useState } from 'react';

interface GraphCounts {
	pairs: number;
	characters: number;
	edges: number;
}

interface LayoutCounts {
	rounds: number;
	pairs: number;
	neighbors: number;
	updates: number;
}

interface BfsCounts {
	removed: number;
	neighbors: number;
	copied: number;
	shifts: number;
	peakPaths: number;
	peakEntries: number;
	depth: number;
}

interface DrawCounts {
	edges: number;
	vertices: number;
	pathTests: number;
}

type ResultState =
	| { kind: 'idle' }
	| { kind: 'error'; text: string }
	| { kind: 'path'; steps: string[] };

const NODE_R = 28;
const SHORT_WORDS = ['hit', 'hot', 'dot', 'dog', 'lot', 'log', 'cog'];
const LONG_WORDS = [
	'cat', 'bat', 'bad', 'ban', 'can', 'cap', 'map', 'mat', 'mad', 'man',
	'tan', 'tap', 'top', 'cop', 'cod', 'cog', 'log', 'lot', 'hot', 'hit',
];

function diffByOne(a: string, b: string, counts: GraphCounts): boolean {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) {
		counts.characters++;
		if (a[i] !== b[i]) diff++;
	}
	return diff === 1;
}

function buildGraphData(words: string[]): { graph: Record<string, string[]>; counts: GraphCounts } {
	const graph: Record<string, string[]> = {};
	const counts: GraphCounts = { pairs: 0, characters: 0, edges: 0 };
	for (const w of words) graph[w] = [];
	for (let i = 0; i < words.length; i++) {
		for (let j = i + 1; j < words.length; j++) {
			counts.pairs++;
			if (diffByOne(words[i], words[j], counts)) {
				counts.edges++;
				graph[words[i]].push(words[j]);
				graph[words[j]].push(words[i]);
			}
		}
	}
	return { graph, counts };
}

function computeLayout(
	words: string[],
	graph: Record<string, string[]>,
): { positions: Record<string, { x: number; y: number }>; counts: LayoutCounts } {
	const n = words.length;
	const positions: Record<string, { x: number; y: number }> = {};
	const counts: LayoutCounts = { rounds: 0, pairs: 0, neighbors: 0, updates: 0 };
	if (n === 0) return { positions, counts };

	const r = Math.min(200, 60 * n);
	words.forEach((w, i) => {
		const angle = (2 * Math.PI * i) / n;
		positions[w] = { x: r * Math.cos(angle), y: r * Math.sin(angle) };
	});

	for (let iter = 0; iter < 300; iter++) {
		counts.rounds++;
		const forces: Record<string, { x: number; y: number }> = {};
		for (const w of words) forces[w] = { x: 0, y: 0 };

		for (let i = 0; i < words.length; i++) {
			for (let j = i + 1; j < words.length; j++) {
				counts.pairs++;
				const a = words[i];
				const b = words[j];
				const dx = positions[b].x - positions[a].x;
				const dy = positions[b].y - positions[a].y;
				const dist = Math.sqrt(dx * dx + dy * dy) || 0.1;
				const repulse = 8000 / (dist * dist);
				forces[a].x -= (repulse * dx) / dist;
				forces[a].y -= (repulse * dy) / dist;
				forces[b].x += (repulse * dx) / dist;
				forces[b].y += (repulse * dy) / dist;
			}
		}

		for (const a of words) {
			for (const b of graph[a]) {
				counts.neighbors++;
				const dx = positions[b].x - positions[a].x;
				const dy = positions[b].y - positions[a].y;
				const dist = Math.sqrt(dx * dx + dy * dy) || 0.1;
				const attract = (dist - 120) * 0.05;
				forces[a].x += (attract * dx) / dist;
				forces[a].y += (attract * dy) / dist;
			}
		}

		const damping = 0.85;
		for (const w of words) {
			counts.updates++;
			positions[w].x += forces[w].x * damping;
			positions[w].y += forces[w].y * damping;
		}
	}

	return { positions, counts };
}

function runBfsSearch(
	graph: Record<string, string[]>,
	start: string,
	end: string,
): { path: string[] | null; visited: Set<string>; counts: BfsCounts } | null {
	if (!graph[start] || !graph[end]) return null;
	const queue: string[][] = [[start]];
	const visited = new Set<string>([start]);
	const counts: BfsCounts = {
		removed: 0,
		neighbors: 0,
		copied: 0,
		shifts: 0,
		peakPaths: 1,
		peakEntries: 1,
		depth: 1,
	};
	let queuedEntries = 1;
	while (queue.length > 0) {
		counts.shifts += queue.length - 1;
		const path = queue.shift();
		if (!path) break;
		counts.removed++;
		queuedEntries -= path.length;
		const node = path[path.length - 1];
		if (node === end) return { path, visited, counts };
		for (const nb of graph[node] ?? []) {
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

interface CanvasState {
	words: string[];
	graph: Record<string, string[]>;
	positions: Record<string, { x: number; y: number }>;
	bfsPath: string[];
	bfsVisited: Set<string>;
	offsetX: number;
	offsetY: number;
	scale: number;
	dragging: boolean;
	dragStart: { x: number; y: number };
	dragOffset: { x: number; y: number };
}

function createCanvasState(): CanvasState {
	return {
		words: [],
		graph: {},
		positions: {},
		bfsPath: [],
		bfsVisited: new Set<string>(),
		offsetX: 0,
		offsetY: 0,
		scale: 1,
		dragging: false,
		dragStart: { x: 0, y: 0 },
		dragOffset: { x: 0, y: 0 },
	};
}

export default function WordLadderTool() {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const wrapRef = useRef<HTMLDivElement | null>(null);
	const stateRef = useRef<CanvasState | null>(null);
	const getState = useCallback((): CanvasState => {
		stateRef.current ??= createCanvasState();
		return stateRef.current;
	}, []);

	const [words, setWords] = useState<string[]>([]);
	const [newWord, setNewWord] = useState('');
	const [beginWord, setBeginWord] = useState('hit');
	const [endWord, setEndWord] = useState('cog');
	const [result, setResult] = useState<ResultState>({ kind: 'idle' });
	const [graphCounts, setGraphCounts] = useState<GraphCounts>({ pairs: 0, characters: 0, edges: 0 });
	const [layoutCounts, setLayoutCounts] = useState<LayoutCounts>({ rounds: 0, pairs: 0, neighbors: 0, updates: 0 });
	const [bfsCounts, setBfsCounts] = useState<BfsCounts | null>(null);
	const [drawCounts, setDrawCounts] = useState<DrawCounts>({ edges: 0, vertices: 0, pathTests: 0 });
	const [pathLen, setPathLen] = useState(0);

	const draw = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const st = getState();
		const W = canvas.width;
		const H = canvas.height;
		ctx.clearRect(0, 0, W, H);

		const dc: DrawCounts = { edges: 0, vertices: 0, pathTests: 0 };
		if (st.words.length === 0) {
			setDrawCounts(dc);
			return;
		}

		ctx.save();
		ctx.translate(W / 2 + st.offsetX, H / 2 + st.offsetY);
		ctx.scale(st.scale, st.scale);

		const pathSet = new Set(st.bfsPath);

		for (const a of st.words) {
			for (const b of st.graph[a] ?? []) {
				if (a < b) {
					dc.edges++;
					const onPath =
						st.bfsPath.length > 1 &&
						st.bfsPath.some((_w, i) => {
							dc.pathTests++;
							return (
								i < st.bfsPath.length - 1 &&
								((st.bfsPath[i] === a && st.bfsPath[i + 1] === b) ||
									(st.bfsPath[i] === b && st.bfsPath[i + 1] === a))
							);
						});
					ctx.beginPath();
					ctx.moveTo(st.positions[a].x, st.positions[a].y);
					ctx.lineTo(st.positions[b].x, st.positions[b].y);
					if (onPath) {
						ctx.strokeStyle = '#7c6af7';
						ctx.lineWidth = Math.max(2.5, 2 / st.scale);
					} else {
						ctx.strokeStyle = '#606080';
						ctx.lineWidth = Math.max(1, 1 / st.scale);
					}
					ctx.stroke();
				}
			}
		}

		for (const w of st.words) {
			dc.vertices++;
			const { x, y } = st.positions[w];
			const isBegin = st.bfsPath[0] === w;
			const isEnd = st.bfsPath[st.bfsPath.length - 1] === w && st.bfsPath.length > 1;
			const onPath = pathSet.has(w) && !isBegin && !isEnd;
			const visited = st.bfsVisited.has(w) && !pathSet.has(w);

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
			ctx.lineWidth = Math.max(1 / st.scale, isBegin || isEnd ? 2.5 : onPath ? 2 : 1.5);
			ctx.stroke();

			ctx.fillStyle = isBegin || isEnd ? '#5cf7a2' : onPath ? '#b8b0f7' : '#c0c0d8';
			ctx.font = `600 ${Math.max(9 / st.scale, 13 - w.length)}px JetBrains Mono, monospace`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(w, x, y);

			if (pathSet.has(w)) {
				const idx = st.bfsPath.indexOf(w);
				ctx.fillStyle = '#7c6af7';
				ctx.font = '700 9px JetBrains Mono, monospace';
				ctx.fillText(String(idx + 1), x + NODE_R * 0.7, y - NODE_R * 0.7);
			}
		}

		ctx.restore();
		setDrawCounts(dc);
	}, [getState]);

	const resetView = useCallback(() => {
		const canvas = canvasRef.current;
		const st = getState();
		st.offsetX = 0;
		st.offsetY = 0;
		st.scale = 1;
		if (!canvas || st.words.length === 0) return;

		let minX = Infinity;
		let maxX = -Infinity;
		let minY = Infinity;
		let maxY = -Infinity;
		for (const word of st.words) {
			const pos = st.positions[word];
			if (!pos) continue;
			minX = Math.min(minX, pos.x);
			maxX = Math.max(maxX, pos.x);
			minY = Math.min(minY, pos.y);
			maxY = Math.max(maxY, pos.y);
		}
		if (!Number.isFinite(minX)) return;
		const availW = Math.max(1, canvas.width - 2 * NODE_R);
		const availH = Math.max(1, canvas.height - 2 * NODE_R);
		st.scale = Math.min(
			1,
			availW / (maxX - minX + 2 * NODE_R),
			availH / (maxY - minY + 2 * NODE_R),
		);
		st.offsetX = (-(minX + maxX) / 2) * st.scale;
		st.offsetY = (-(minY + maxY) / 2) * st.scale;
	}, [getState]);

	const clearBfs = useCallback(() => {
		const st = getState();
		st.bfsPath = [];
		st.bfsVisited = new Set();
		setBfsCounts(null);
		setPathLen(0);
		setResult({ kind: 'idle' });
		draw();
	}, [draw, getState]);

	const rebuildGraph = useCallback((nextWords: string[]) => {
		const st = getState();
		st.words = [...nextWords];
		const built = buildGraphData(st.words);
		st.graph = built.graph;
		const layout = computeLayout(st.words, st.graph);
		st.positions = layout.positions;
		setWords([...st.words]);
		setGraphCounts(built.counts);
		setLayoutCounts(layout.counts);
		resetView();
		clearBfs();
	}, [clearBfs, getState, resetView]);

	const executeBfs = useCallback((rawBegin: string, rawEnd: string) => {
		const st = getState();
		const begin = rawBegin.trim().toLowerCase();
		const end = rawEnd.trim().toLowerCase();

		if (!st.words.includes(begin) || !st.words.includes(end)) {
			st.bfsPath = [];
			st.bfsVisited = new Set();
			setBfsCounts(null);
			setPathLen(0);
			setResult({ kind: 'error', text: 'Оба слова должны быть в списке.' });
			draw();
			return;
		}

		const found = runBfsSearch(st.graph, begin, end);
		if (!found) return;
		st.bfsVisited = found.visited;
		setBfsCounts(found.counts);

		if (!found.path) {
			st.bfsPath = [];
			setPathLen(0);
			setResult({ kind: 'error', text: 'Путь не найден: слова в разных компонентах Graph.' });
		} else {
			st.bfsPath = found.path;
			setPathLen(found.path.length);
			setResult({ kind: 'path', steps: found.path });
		}
		draw();
	}, [draw, getState]);

	const loadExample = useCallback((type: 'short' | 'long') => {
		if (type === 'short') {
			setBeginWord('hit');
			setEndWord('cog');
			rebuildGraph(SHORT_WORDS);
		} else {
			setBeginWord('cat');
			setEndWord('cog');
			rebuildGraph(LONG_WORDS);
		}
	}, [rebuildGraph]);

	const addWord = useCallback(() => {
		const w = newWord.trim().toLowerCase();
		setNewWord('');
		const st = getState();
		if (!w || st.words.includes(w)) return;
		if (st.words.length > 0 && w.length !== st.words[0].length) {
			setResult({ kind: 'error', text: `Все слова должны иметь одинаковую длину: ${st.words[0].length}.` });
			return;
		}
		rebuildGraph([...st.words, w]);
	}, [getState, newWord, rebuildGraph]);

	const removeWord = useCallback((target: string) => {
		const st = getState();
		rebuildGraph(st.words.filter(item => item !== target));
	}, [getState, rebuildGraph]);

	useEffect(() => {
		const canvas = canvasRef.current;
		const wrap = wrapRef.current;
		if (!canvas || !wrap) return;

		const resize = () => {
			canvas.width = canvas.offsetWidth;
			canvas.height = canvas.offsetHeight;
			resetView();
			draw();
		};

		resize();
		loadExample('short');
		executeBfs('hit', 'cog');

		const observer = new ResizeObserver(resize);
		observer.observe(wrap);

		const onWheel = (event: WheelEvent) => {
			event.preventDefault();
			const st = getState();
			st.scale *= event.deltaY < 0 ? 1.1 : 0.9;
			st.scale = Math.max(0.2, Math.min(4, st.scale));
			draw();
		};

		canvas.addEventListener('wheel', onWheel, { passive: false });
		return () => {
			observer.disconnect();
			canvas.removeEventListener('wheel', onWheel);
		};
	}, [draw, executeBfs, getState, loadExample, resetView]);

	return (
		<div className="tool-page tool-word-ladder">
			<header className="tool-header">
				<h1>Word Ladder</h1>
				<span>Graph: вершины обозначают слова, рёбра соединяют слова с одной разной буквой</span>
			</header>

			<main>
				<div className="main">
					<div className="sidebar">
						<div>
							<div className="section-label">Список слов</div>
							<div className="word-chips" id="chips">
								{words.map(word => (
									<div key={word} className="chip">
										{word}
										<button
											type="button"
											className="remove"
											aria-label={`Удалить ${word}`}
											onClick={() => removeWord(word)}
										>
											✕
										</button>
									</div>
								))}
							</div>
							<div className="add-word">
								<input
									type="text"
									id="newWord"
									aria-label="Новое слово"
									placeholder="Введи слово"
									maxLength={12}
									value={newWord}
									onChange={event => setNewWord(event.currentTarget.value)}
									onKeyDown={event => {
										if (event.key === 'Enter') addWord();
									}}
								/>
								<button type="button" id="addWordBtn" aria-label="Добавить слово" onClick={addWord}>
									+
								</button>
							</div>
							<div className="examples">
								<button
									type="button"
									className="secondary"
									id="shortExampleBtn"
									onClick={() => loadExample('short')}
								>
									Короткий набор
								</button>
								<button
									type="button"
									className="secondary"
									id="longExampleBtn"
									onClick={() => loadExample('long')}
								>
									Длинный набор
								</button>
							</div>
						</div>

						<hr className="divider" />

						<div className="bfs-section">
							<div className="section-label">Путь BFS</div>
							<div className="field-row">
								<label htmlFor="beginWord">Начальное слово</label>
								<input
									type="text"
									id="beginWord"
									placeholder="hit"
									maxLength={12}
									value={beginWord}
									onChange={event => setBeginWord(event.currentTarget.value)}
								/>
							</div>
							<div className="field-row">
								<label htmlFor="endWord">Конечное слово</label>
								<input
									type="text"
									id="endWord"
									placeholder="cog"
									maxLength={12}
									value={endWord}
									onChange={event => setEndWord(event.currentTarget.value)}
								/>
							</div>
							<button
								type="button"
								className="run-btn"
								id="runBfsBtn"
								onClick={() => executeBfs(beginWord, endWord)}
							>
								▶ Запустить BFS
							</button>
							<button type="button" className="secondary" id="clearBfsBtn" onClick={clearBfs}>
								✕ Убрать путь
							</button>
							<div className="result-box" id="resultBox" role="status">
								{result.kind === 'idle' && 'Здесь появится путь'}
								{result.kind === 'error' && <span className="result-none">{result.text}</span>}
								{result.kind === 'path' && (
									<>
										{result.steps.map((step, idx) => (
											<span key={`${step}-${idx}`}>
												<span className="path-step">{step}</span>
												{idx < result.steps.length - 1 && (
													<>
														{' '}
														<span className="path-arrow">→</span>{' '}
													</>
												)}
											</span>
										))}
										<br />
										<span className="result-meta">
											Слов в пути: {result.steps.length}; замен букв: {result.steps.length - 1}
										</span>
									</>
								)}
							</div>
						</div>

						<hr className="divider" />

						<div>
							<div className="section-label">Обозначения</div>
							<div className="legend">
								<div className="legend-item">
									<div className="legend-dot legend-dot-default" /> Обычная вершина
								</div>
								<div className="legend-item">
									<div className="legend-dot legend-dot-end" /> Начало / конец пути
								</div>
								<div className="legend-item">
									<div className="legend-dot legend-dot-path" /> Внутри пути BFS
								</div>
								<div className="legend-item">
									<div className="legend-dot legend-dot-visited" /> Обнаружена, вне пути
								</div>
							</div>
						</div>
					</div>

					<div ref={wrapRef} className="canvas-wrap">
						<div className="empty-state" id="emptyState" hidden={words.length > 0}>
							<div className="big">⬡</div>
							<p>
								Добавь слова для построения Graph.
								<br />
								Одно ребро означает замену одной буквы.
							</p>
						</div>
						<canvas
							ref={canvasRef}
							id="c"
							role="img"
							aria-label="Graph для Word Ladder. Найденный путь указан в результате BFS."
							onMouseDown={event => {
								const st = getState();
								st.dragging = true;
								st.dragStart = { x: event.clientX, y: event.clientY };
								st.dragOffset = { x: st.offsetX, y: st.offsetY };
							}}
							onMouseMove={event => {
								const st = getState();
								if (!st.dragging) return;
								st.offsetX = st.dragOffset.x + (event.clientX - st.dragStart.x);
								st.offsetY = st.dragOffset.y + (event.clientY - st.dragStart.y);
								draw();
							}}
							onMouseUp={() => { getState().dragging = false; }}
							onMouseLeave={() => { getState().dragging = false; }}
						/>
						<div className="hint">Перетаскивание: сдвиг. Колесо: масштаб.</div>
					</div>
				</div>

				<section className="learning" aria-labelledby="costTitle">
					<h2 id="costTitle">Что стоит каждый этап</h2>
					<p>
						<code>V</code> - число слов; <code>E</code> - число неориентированных рёбер; <code>L</code> - длина
						слова. Код считает позиции UTF-16: для латиницы это число букв. <code>D</code> - число слов в самом
						длинном пути, добавленном в Queue; <code>P</code> - число слов в ответе, или 0, если пути нет.
					</p>
					<p>
						Дополнительная память означает максимум одновременно хранимых рабочих данных, без входа и ответа.
						Оценки BFS и рисования считают сравнение коротких слов и доступ по ключу за <code>O(1)</code>.
						Счётчики показывают операции, а не время в миллисекундах.
					</p>
					<div className="stages">
						<section className="stage">
							<h3>Построение Graph</h3>
							<p>
								Каждая пара слов проверяется один раз. Код сравнивает все <code>L</code> позиций:{' '}
								<code>V(V−1)/2 × L</code> проверок, время <code>Θ(V²L)</code>. В Adjacency List каждое ребро
								записано дважды: <code>2E</code> ссылок. Дополнительная память: <code>O(V+E)</code>. Текст входных
								слов занимает <code>Θ(VL)</code>.
							</p>
							<table id="graphCounts">
								<caption>Текущий набор</caption>
								<tbody>
									<tr><th scope="row">Слова V</th><td>{words.length}</td></tr>
									<tr><th scope="row">Рёбра E</th><td>{graphCounts.edges}</td></tr>
									<tr><th scope="row">Длина L</th><td>{words[0]?.length ?? 0}</td></tr>
									<tr><th scope="row">Пары слов</th><td>{graphCounts.pairs}</td></tr>
									<tr><th scope="row">Сравнения позиций</th><td>{graphCounts.characters}</td></tr>
									<tr><th scope="row">Ссылки в Adjacency List</th><td>{2 * graphCounts.edges}</td></tr>
								</tbody>
							</table>
							<p>
								Короткий набор: <code>7×6/2 = 21</code> пара, <code>21×3 = 63</code> проверки. Длинный:{' '}
								<code>20×19/2 = 190</code> пар, <code>190×3 = 570</code> проверок.
							</p>
						</section>

						<section className="stage">
							<h3>Breadth-First Search (BFS)</h3>
							<p>
								Queue обрабатывает пути по числу рёбер. Поэтому первый найденный путь кратчайший. Вершина
								отмечается при добавлении и попадает в Queue не больше одного раза. Здесь Queue хранит целые пути:{' '}
								<code>[...path, nb]</code> копирует префикс, всего до <code>O(VD)</code> ссылок.
							</p>
							<p>
								<code>shift()</code> удаляет первый элемент Array. В модели со сдвигом остальных ссылок это до{' '}
								<code>O(V²)</code> работы за поиск. Браузер может оптимизировать сдвиги. Общая верхняя оценка
								текущего BFS: <code>O(V+E+VD+V²)</code> времени, <code>O(VD)</code> дополнительной памяти. Ответ
								занимает <code>O(P)</code> ссылок.
							</p>
							<table id="bfsCounts">
								<caption id="bfsCaption">
									{bfsCounts ? 'Последний поиск' : 'Запусти BFS для текущего набора'}
								</caption>
								<tbody>
									{bfsCounts && (
										<>
											<tr><th scope="row">Извлечения из Queue</th><td>{bfsCounts.removed}</td></tr>
											<tr><th scope="row">Просмотры соседей</th><td>{bfsCounts.neighbors}</td></tr>
											<tr><th scope="row">Копии ссылок префикса</th><td>{bfsCounts.copied}</td></tr>
											<tr><th scope="row">Сдвиги ссылок Queue (модель)</th><td>{bfsCounts.shifts}</td></tr>
											<tr><th scope="row">Пик путей в Queue</th><td>{bfsCounts.peakPaths}</td></tr>
											<tr><th scope="row">Пик ссылок на слова в Queue</th><td>{bfsCounts.peakEntries}</td></tr>
											<tr><th scope="row">Самый длинный путь D</th><td>{bfsCounts.depth}</td></tr>
											<tr><th scope="row">Слова в ответе P</th><td>{pathLen}</td></tr>
										</>
									)}
								</tbody>
							</table>
							<p>
								В коротком наборе для <code>hit → cog</code> копируются <code>1+2+2+3+3+4 = 15</code> ссылок на
								слова. Ещё 6 соседей записываются в концы новых путей. Пиковый счётчик учитывает только пути в
								Queue, без текущего извлечённого пути и множества обнаруженных слов.
							</p>
						</section>

						<section className="stage">
							<h3>Force-Directed Layout</h3>
							<p>
								Расстановка вершин выполняется отдельно от BFS. Каждый из 300 раундов обрабатывает все пары,{' '}
								<code>2E</code> записей Adjacency List и <code>V</code> координат: <code>O(300×(V²+E+V))</code>{' '}
								времени. Силы и координаты текущих вершин занимают <code>O(V)</code> дополнительной памяти.
							</p>
							<table id="layoutCounts">
								<caption>Последняя расстановка</caption>
								<tbody>
									<tr><th scope="row">Раунды</th><td>{layoutCounts.rounds}</td></tr>
									<tr><th scope="row">Посещения пар</th><td>{layoutCounts.pairs}</td></tr>
									<tr><th scope="row">Посещения соседей</th><td>{layoutCounts.neighbors}</td></tr>
									<tr><th scope="row">Обновления координат</th><td>{layoutCounts.updates}</td></tr>
								</tbody>
							</table>
							<p>
								Для короткого набора: <code>300×21 = 6300</code> пар и <code>300×18 = 5400</code> посещений
								соседей. Для длинного: <code>57000</code> и <code>21600</code>. Добавление и удаление слов
								запускают построение Graph и расстановку заново. Объект <code>positions</code> сохраняет также
								старые ключи слов до пустого набора: эта память зависит от истории изменений.
							</p>
						</section>

						<section className="stage">
							<h3>Рисование</h3>
							<p>
								Для каждого ребра <code>some()</code> ищет его в пути за <code>O(P)</code>. Номера на вершинах
								ищутся через <code>indexOf()</code>: суммарно <code>1+2+…+P</code> позиций. Итого{' '}
								<code>O(E×(P+1)+V+P²)</code> работы с данными за одно рисование, плюс работа Canvas. Размер текста
								и пикселей также влияет на вывод.
							</p>
							<p>
								Множество слов пути занимает <code>O(P)</code> дополнительной памяти. Сам Canvas хранит пиксели
								отдельно от BFS. При <code>P=5</code> поиск номеров просматривает <code>1+2+3+4+5 = 15</code>{' '}
								позиций. Сдвиг и масштаб повторяют только рисование.
							</p>
							<table id="drawCounts">
								<caption>Последнее рисование</caption>
								<tbody>
									<tr><th scope="row">Нарисовано рёбер</th><td>{drawCounts.edges}</td></tr>
									<tr><th scope="row">Нарисовано вершин</th><td>{drawCounts.vertices}</td></tr>
									<tr><th scope="row">Проверки позиций в some()</th><td>{drawCounts.pathTests}</td></tr>
								</tbody>
							</table>
						</section>
					</div>

					<details>
						<summary>Как уменьшить работу</summary>
						<p>
							<strong>Построение Graph:</strong> можно прекратить сравнение пары после второго различия. Худший
							случай остаётся <code>O(V²L)</code>. Другой способ меняет каждую букву и ищет результат в Hash Table.
							Для алфавита из <code>A</code> букв это <code>V×L×(A−1)</code> кандидатов. Копирование и хеширование
							каждого слова стоят до <code>O(L)</code>, поэтому простая реализация даёт ожидаемое{' '}
							<code>O(VAL²)</code> времени. Хранение Graph по-прежнему требует <code>O(V+E)</code>.
						</p>
						<p>
							<strong>BFS:</strong> Queue из вершин с индексом головы убирает сдвиги, а один предшественник на
							вершину убирает копии путей. При доступе по ключу за <code>O(1)</code> поиск занимает{' '}
							<code>O(V+E)</code> времени и <code>O(V)</code> дополнительной памяти. Восстановление одного ответа
							требует ещё <code>O(P)</code> времени и памяти. Эти оценки относятся к поиску в уже построенном
							Graph.
						</p>
						<p>
							<strong>Расстановка:</strong> круговая расстановка требует <code>O(V)</code> времени и координат, но
							не раздвигает близкие вершины. <strong>Рисование:</strong> таблицы рёбер пути и номеров вершин
							требуют <code>O(P)</code> подготовки и памяти. Тогда проверки принадлежности при рисовании занимают
							ожидаемое <code>O(V+E)</code> времени.
						</p>
					</details>
				</section>
			</main>
		</div>
	);
}
