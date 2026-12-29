import { useState, type ReactNode } from 'react';
import type { Figure, FigureRow } from '../shared/leetcode';
import { BOX, CHAR as TUTOR_CHAR, NOTE, PAD, diagramLabel, layoutTree, type Diagram } from './markdown';

// Lesson figure SVG units. CELL is the cell height and smallest width. CHAR is one 14px monospace glyph width.
const CELL = 36;
const GAP = 10;
const LINE = 16;
const BRACKET = 10;
const CHAR = 8.5;
const LEVEL = 56;
const INDEX = 12;

const textWidth = (value: number | string) => String(value).length * CHAR;
const tone = (row: FigureRow, i: number) => (row.marked?.includes(i) ? 'figure-mark' : row.dimmed?.includes(i) ? 'figure-dim' : undefined);
const pointersOf = (row: FigureRow) => Object.entries(row.pointers ?? {}).filter((entry): entry is [string, number] => entry[1] !== undefined);
const longest = (values: (string | number)[]) => Math.max(0, ...values.map(value => String(value).length));

// A tree row in heapq order: the children of place i are places 2i + 1 and 2i + 2.
function HeapTreeRow({
	row,
	left,
	span,
	radius,
	rise,
}: {
	row: FigureRow;
	left: number;
	span: number;
	radius: number;
	rise: number;
}) {
	const at = (i: number) => {
		const level = Math.floor(Math.log2(i + 1));
		const slot = span / 2 ** level;
		return { x: left + (i + 1.5 - 2 ** level) * slot, y: level * rise + radius };
	};
	const shown = (i: number) => row.cells[i] !== '';
	const edge = (i: number) => {
		const from = at((i - 1) >> 1);
		const to = at(i);
		const length = Math.hypot(to.x - from.x, to.y - from.y);
		const ux = (to.x - from.x) / length;
		const uy = (to.y - from.y) / length;
		return (
			<line
				key={`edge-${i}`}
				className="figure-edge"
				x1={from.x + ux * radius}
				y1={from.y + uy * radius}
				x2={to.x - ux * radius}
				y2={to.y - uy * radius}
			/>
		);
	};
	return (
		<>
			{row.cells.map((_, i) => i > 0 && shown(i) && shown((i - 1) >> 1) && edge(i))}
			{row.cells.map((value, i) =>
				shown(i) ? (
					<g key={i} className={tone(row, i)}>
						<circle cx={at(i).x} cy={at(i).y} r={radius} />
						<text x={at(i).x} y={at(i).y}>
							{value}
						</text>
						<text className="figure-index" x={at(i).x} y={at(i).y + radius + INDEX / 2}>
							{i}
						</text>
					</g>
				) : null,
			)}
		</>
	);
}

function LessonDiagram({ figure }: { figure: Figure }) {
	const [step, setStep] = useState(0);
	const frame = figure.frames[step];
	const last = figure.frames.length - 1;
	const all = figure.frames.flatMap(item => item.rows);
	const count = Math.max(...figure.frames.map(item => item.rows.length));
	const label = Math.max(0, ...all.map(row => (row.label ? textWidth(row.label) + GAP : 0)));
	const cell = Math.max(
		CELL,
		...all.filter(row => !row.tree).flatMap(row => row.cells.map(value => textWidth(value) + GAP)),
	);
	const radius = Math.max(
		CELL / 2,
		...all.filter(row => row.tree).flatMap(row => row.cells.map(value => textWidth(value) / 2 + 6)),
	);
	const slot = 2 * radius + 8;
	const rise = Math.max(LEVEL, 2 * radius + INDEX + 8);
	const tree = (k: number) => figure.frames.some(item => item.rows[k]?.tree);
	const depth = (k: number) =>
		Math.max(0, ...figure.frames.map(item => (item.rows[k]?.tree ? Math.floor(Math.log2(item.rows[k].cells.length)) : 0)));
	const names = (k: number) => [
		...new Set(figure.frames.flatMap(item => (item.rows[k] ? pointersOf(item.rows[k]).map(([name]) => name) : []))),
	];
	const bracket = (k: number) => (figure.frames.some(item => item.rows[k]?.window) ? BRACKET : 0);
	const top = [0];
	for (let k = 0; k < count; k++) {
		top.push(top[k] + (tree(k) ? depth(k) * rise + 2 * radius + INDEX : CELL + bracket(k) + names(k).length * LINE) + GAP);
	}
	const width = Math.max(
		...Array.from({ length: count }, (_, k) => (tree(k) ? label + 2 ** depth(k) * slot : 0)),
		...all
			.filter(row => !row.tree)
			.map(row =>
				Math.max(
					label + row.cells.length * cell,
					...pointersOf(row).map(([name, i]) => label + (i + 0.5) * cell + textWidth(`↑ ${name}`)),
				),
			),
	);
	const height = top[count] - GAP;

	return (
		<>
			<figcaption>{figure.title}</figcaption>
			<svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={frame.caption}>
				{frame.rows.map((row, k) => (
					<g key={k} transform={`translate(0 ${top[k]})`}>
						{row.label && (
							<text className="figure-label" y={row.tree ? radius : CELL / 2}>
								{row.label}
							</text>
						)}
						{row.tree ? (
							<HeapTreeRow row={row} left={label} span={2 ** depth(k) * slot} radius={radius} rise={rise} />
						) : (
							<>
								{row.cells.map((value, i) => (
									<g key={i} className={tone(row, i)}>
										<rect x={label + i * cell} width={cell} height={CELL} />
										<text x={label + (i + 0.5) * cell} y={CELL / 2}>
											{value}
										</text>
									</g>
								))}
								{row.window && (
									<path
										className="figure-window"
										d={`M${label + row.window[0] * cell + 3} ${CELL + 2}v6H${label + (row.window[1] + 1) * cell - 3}v-6`}
									/>
								)}
								{pointersOf(row).map(([name, i]) => (
									<text
										key={name}
										className="figure-pointer"
										x={label + (i + 0.5) * cell - CHAR / 2}
										y={CELL + bracket(k) + (names(k).indexOf(name) + 1) * LINE - 3}
									>
										↑ {name}
									</text>
								))}
							</>
						)}
					</g>
				))}
			</svg>
			{last > 0 && (
				<div className="row">
					<button
						type="button"
						aria-disabled={step === 0}
						onClick={() => setStep(value => Math.max(value - 1, 0))}
						data-tip="Показать предыдущий шаг рисунка."
					>
						Назад
					</button>
					<span>
						Шаг {step + 1} из {last + 1}
					</span>
					<button
						type="button"
						aria-disabled={step === last}
						onClick={() => setStep(value => Math.min(value + 1, last))}
						data-tip="Показать следующий шаг рисунка."
					>
						Вперёд
					</button>
				</div>
			)}
			<p aria-live="polite">{frame.caption}</p>
		</>
	);
}

function TutorDiagram({ diagram: d }: { diagram: Diagram }) {
	let width: number;
	let height: number;
	let body: ReactNode;
	if (d.type === 'tree') {
		const layout = layoutTree(d.root);
		const box = layout.slot - 8;
		({ width, height } = layout);
		body = (
			<>
				{layout.nodes.map(({ node, x, y, parent }, i) =>
					parent ? (
						<line
							key={`e${i}`}
							className={node.hl ? 'edge hl' : 'edge'}
							x1={parent.x}
							y1={parent.y + BOX / 2 + (parent.node.note ? NOTE : 0)}
							x2={x}
							y2={y - BOX / 2}
						/>
					) : null,
				)}
				{layout.nodes.map(({ node, x, y }, i) => (
					<g key={i} className={[node.hl && 'hl', node.kind].filter(Boolean).join(' ') || undefined}>
						<rect x={x - box / 2} y={y - BOX / 2} width={box} height={BOX} rx={6} />
						<text x={x} y={y}>
							{node.label}
						</text>
						{node.note && (
							<text className="note" x={x} y={y + BOX / 2 + NOTE / 2 + 2}>
								{node.note}
							</text>
						)}
					</g>
				))}
			</>
		);
	} else if (d.type === 'array') {
		const pointers = Object.entries(d.pointers ?? {});
		const cw = Math.max(
			36,
			TUTOR_CHAR * Math.max(longest(d.cells), ...pointers.map(([name]) => name.length + 1)) + 16,
		);
		const top = PAD + 16;
		const stack: number[] = [];
		const rows = pointers.map(([, at]) => (stack[at] = (stack[at] ?? -1) + 1));
		const depth = rows.length ? Math.max(...rows) + 1 : 0;
		width = 2 * PAD + Math.max(d.cells.length, ...pointers.map(([, at]) => at + 1)) * cw;
		height = top + 36 + PAD + (depth ? depth * 16 + 6 : 0);
		body = (
			<>
				{d.cells.map((value, i) => (
					<g key={i} className={d.hl?.includes(i) ? 'hl' : undefined}>
						<text className="index" x={PAD + i * cw + cw / 2} y={PAD + 6}>
							{i}
						</text>
						<rect x={PAD + i * cw} y={top} width={cw} height={36} />
						<text x={PAD + i * cw + cw / 2} y={top + 18}>
							{value}
						</text>
					</g>
				))}
				{pointers.map(([name, at], i) => (
					<text key={name} className="pointer" x={PAD + at * cw + cw / 2} y={top + 50 + rows[i] * 16}>
						{`↑${name}`}
					</text>
				))}
			</>
		);
	} else {
		const cs = Math.max(32, TUTOR_CHAR * longest([...d.cells.flat(), ...(d.cols ?? [])]) + 12);
		const hw = d.rows ? Math.max(28, TUTOR_CHAR * longest(d.rows) + 12) : 0;
		const hh = d.cols ? 24 : 0;
		width = 2 * PAD + hw + d.cells[0].length * cs;
		height = 2 * PAD + hh + d.cells.length * cs;
		body = (
			<>
				{d.rows?.map((label, r) => (
					<text key={`r${r}`} className="index" x={PAD + hw / 2} y={PAD + hh + r * cs + cs / 2}>
						{label}
					</text>
				))}
				{d.cols?.map((label, c) => (
					<text key={`c${c}`} className="index" x={PAD + hw + c * cs + cs / 2} y={PAD + hh / 2}>
						{label}
					</text>
				))}
				{d.cells.map((row, r) =>
					row.map((value, c) => (
						<g
							key={`${r},${c}`}
							className={d.hl?.some(([hr, hc]) => hr === r && hc === c) ? 'hl' : undefined}
						>
							<rect x={PAD + hw + c * cs} y={PAD + hh + r * cs} width={cs} height={cs} />
							<text x={PAD + hw + c * cs + cs / 2} y={PAD + hh + r * cs + cs / 2}>
								{value}
							</text>
						</g>
					)),
				)}
			</>
		);
	}
	return (
		<figure>
			{d.title && <figcaption>{d.title}</figcaption>}
			<div className="diagram">
				<svg role="img" aria-label={diagramLabel(d)} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
					{body}
				</svg>
			</div>
		</figure>
	);
}

type AlgoDiagramProps =
	| { kind: 'lesson'; figure: Figure }
	| { kind: 'tutor'; diagram: Diagram };

/** Unified SVG algorithm diagram component for lessons, editorials, and AI tutor explanations. */
export function AlgoDiagram(props: AlgoDiagramProps) {
	if (props.kind === 'lesson') {
		return <LessonDiagram figure={props.figure} />;
	}
	return <TutorDiagram diagram={props.diagram} />;
}
