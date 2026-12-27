/* Поход за хлебом: pure simulation engine. Simulation coordinates are pixels in the sprite sheet. */

export const W = 768;
export const H = 480;
export const SCALE = 3;
export const STREET = 396;
export const ROOF = 282;
export const BLOCK = 1600;
export const ROAD_SPEED = 8;
export const SIZE = 0.75;
export const HAND = 44 * SIZE;
export const HEIGHT = 84 * SIZE;
export const KICK_COOLDOWN = 61;
export const KICK_FRAME = 5;
export const SPIT_WINDUP = 42;
export const SPIT_RELEASE = 68;
export const DAD_FART_LINE = 'Я ПОМОЙМУ УСРАЛСЯ!';

export const vehicleRoofs = [
	{ x: 161, y: ROOF + 10, w: 78 },
	{ x: 239, y: ROOF, w: 253 },
] as const;

export const sockets: readonly [number, number][] = [[50, 78], [60, 44], [53, 11]];

export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
export const approach = (x: number, target: number, step: number): number => x + clamp(target - x, -step, step);

export type EnemyKind = 'walker' | 'runner' | 'spitter' | 'leaper' | 'brute' | 'bat' | 'boss';
export type BossAttack = 'arrive' | 'ram' | 'frost' | 'avalanche' | 'current' | 'coils' | 'volley' | 'pounce' | 'oven' | 'swarm';
export type RunPhase = 'street' | 'boss' | 'boarding' | 'ride' | 'home' | 'won' | 'lost';
export type BreadMode = 'menu' | 'help' | 'paused' | 'playing' | 'won' | 'lost';
export type ItemKind = 'tea' | 'shield' | 1 | 2 | 3 | 4;
export type HazardKind = 'rail' | 'bolt' | 'icicle' | 'orb' | 'fire' | 'ice' | 'bomb' | 'acid';
export type EffectName = 'blast' | 'gas' | 'shatter' | 'slash' | 'blood' | 'dust' | 'spark' | 'rise' | 'echo' | 'heart' | 'claw' | 'arc' | 'points';
export type BreadAudioEvent =
	| 'shot' | 'zap' | 'launch' | 'boom' | 'kick' | 'slam' | 'crunch'
	| 'dash' | 'jump' | 'meow' | 'spit' | 'special' | 'glass'
	| 'warn' | 'hurt' | 'boss' | 'pick' | 'forge' | 'goal' | 'clear' | 'win' | 'lost';
export type BreadEvent = BreadAudioEvent | { text: string };

export interface RouteBlock {
	roofs: readonly [number, number, number][];
	goal?: number;
	packs: readonly string[];
}

export interface RouteSpec {
	title: string;
	section: string;
	goal: string;
	hint: string;
	boss: string;
	pattern: readonly BossAttack[];
	board: string;
	ride: string;
	line: string;
	entrances: readonly number[];
	blocks: readonly RouteBlock[];
}

export interface KitSpec {
	title: string;
	delay: number;
	speed: number;
	damage: number;
	flash: number;
}

export interface HeroState {
	x: number;
	y: number;
	dir: number;
	vx: number;
	vy: number;
	grounded: boolean;
	grace: number;
	buffer: number;
	dash: number;
	rest: number;
	dive: boolean;
	cooldown: number;
	angle: number;
	gear: number;
	power: number;
	firing: number;
	flash: number;
}

export interface DadState {
	x: number;
	y: number;
	dir: number;
	moving: boolean;
	kick: number;
	text: string;
	chat: number;
}

export interface GoalState {
	x: number;
	y: number;
	open: boolean;
	done: boolean;
	index: number;
	block: number;
	dir?: number;
	running?: boolean;
}

export interface PlatformState {
	x: number;
	y: number;
	w: number;
	belt: number;
}

export interface ItemState {
	x: number;
	y: number;
	kind: ItemKind;
}

export interface BarrelState {
	x: number;
	y: number;
}

export interface VentState {
	x: number;
	offset: number;
}

export interface FoeState {
	kind: EnemyKind;
	hp: number;
	max: number;
	speed: number;
	w: number;
	h: number;
	sprite: number;
	stride: number;
	windup: number;
	x: number;
	y: number;
	dir: number;
	age: number;
	vy: number;
	hit: number;
	ice: number;
	action: number;
	bite: number;
	push: number;
	wait: number;
	cut: boolean;
	atDad?: boolean;
	lunge?: number;
	standing?: boolean;
	lamp?: GoalState;
	turn?: number;
	attack?: BossAttack;
	jumpCue?: boolean;
	from?: number;
	landing?: number;
}

export interface ShotState {
	x: number;
	y: number;
	vx: number;
	vy: number;
	gear: number;
	age: number;
}

export interface HazardState {
	kind: HazardKind;
	x: number;
	y: number;
	vx: number;
	vy: number;
	delay: number;
	age: number;
}

export interface EffectState {
	name: EffectName;
	x: number;
	y: number;
	life: number;
	dir: number;
	size: number;
	age: number;
	text?: string;
	to?: { x: number; y: number };
}

export interface DebrisState {
	part: number;
	variant: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	floor: number;
	spin: number;
	angle: number;
	life: number;
	bounced: boolean;
}

export interface CheckpointState {
	phase: RunPhase;
	score: number;
	rescued?: number;
	kills?: number;
	bestCombo?: number;
	goals?: GoalState[];
}

export interface BreadInput {
	axis?: number;
	fire?: boolean;
	jump?: boolean;
	down?: boolean;
	dash?: boolean;
	special?: boolean;
	aim?: { x: number; y: number } | null;
}

export interface BreadScores {
	best: number;
	stars: number[];
}

export interface RunState {
	level: number;
	route: RouteSpec;
	shop: number;
	phase: RunPhase;
	time: number;
	phaseTime: number;
	clock: number;
	hero: HeroState;
	dad: DadState;
	camera: number;
	pack: number;
	vents: VentState[];
	hp: number;
	plates: number;
	forged: number;
	hurt: number;
	score: number;
	checkpoint: CheckpointState;
	kills: number;
	combo: number;
	comboTime: number;
	bestCombo: number;
	charge: number;
	rescued: number;
	carrying: GoalState | null;
	stars: number;
	goals: GoalState[];
	platforms: PlatformState[];
	items: ItemState[];
	barrels: BarrelState[];
	foes: FoeState[];
	shots: ShotState[];
	hazards: HazardState[];
	effects: EffectState[];
	debris: DebrisState[];
	events: BreadEvent[];
	pending: BreadInput;
	shake: number;
	stop: number;
	banner: string;
	bannerTime: number;
	seed: number;
	wreck?: number;
}

export const kicking = (d: DadState): boolean => KICK_COOLDOWN - d.kick < 4 * KICK_FRAME;
export const targetY = (z: FoeState): number => z.y - z.h * 0.52;
export const ventPhase = (s: RunState, vent: VentState): number => (s.time + vent.offset) % 144;
export const arrived = (s: RunState): boolean => s.phase === 'home' || s.phase === 'won';
export const driving = (s: RunState): boolean => s.phase === 'ride' || (s.phase === 'lost' && s.checkpoint.phase === 'ride');
export const menuCard = (i: number): { x: number; y: number; w: number; h: number } => ({ x: 14 + i * 250, y: 284, w: 240, h: 86 });
export const helpKey = { x: 552, y: 409, w: 178, h: 52 } as const;

// Roofs are [left, height above ground, width]. Each pack enters once as the
// player passes its position. A minus sign sends the enemy in from the rear.
export const routes: readonly RouteSpec[] = [
	{
		title: 'ДВОР', section: 'КВАРТАЛ', goal: 'Котята', hint: 'Разбей клетки и подбеги к котятам',
		boss: 'СНЕЖНЫЙ БАРОН', pattern: ['ram', 'frost', 'avalanche'],
		board: 'В ФУРГОН!', ride: 'ПРИКРОЙ ФУРГОН!', line: 'НА БАААЗУ!',
		entrances: [355, 715, 1080, 1390],
		blocks: [
			{ roofs: [[475, 110, 226], [930, 78, 186]], goal: 346, packs: ['walker runner', 'spitter walker', '-runner leaper', 'brute'] },
			{ roofs: [[135, 72, 196], [445, 134, 262], [1050, 110, 276]], packs: ['runner bat bat', '-walker spitter', 'leaper runner -bat', 'brute walker'] },
			{ roofs: [[378, 128, 300], [798, 92, 162], [1340, 110, 210]], packs: ['bat leaper', 'brute runner', '-runner spitter', 'walker walker leaper'] },
			{ roofs: [[114, 88, 192], [561, 132, 254], [920, 94, 224]], goal: 688, packs: ['walker -bat runner', 'brute bat', '-leaper spitter', 'runner runner'] },
			{ roofs: [[248, 96, 266], [1210, 88, 224]], packs: ['leaper brute', 'spitter -runner bat', '-leaper walker spitter', 'brute bat runner'] },
			{ roofs: [[68, 84, 210], [360, 134, 158], [670, 104, 196], [1130, 131, 322]], packs: ['bat bat leaper', '-runner brute', 'walker spitter bat', '-bat leaper runner'] },
			{ roofs: [[302, 119, 251], [860, 86, 223]], goal: 1200, packs: ['brute runner', 'bat -runner walker', 'brute leaper', '-leaper spitter bat'] },
		],
	},
	{
		title: 'МЕТРО', section: 'ПЕРЕГОН', goal: 'Фонари', hint: 'Зажги фонари, чтобы обесточить рельсы',
		boss: 'ТОКАРЬ', pattern: ['current', 'coils', 'volley'],
		board: 'В ПОЕЗД!', ride: 'НА КРЫШУ ПОЕЗДА!', line: 'ДВЕРИ ЗАКРЫВАЮТСЯ!',
		entrances: [355, 612, 1070, 1320],
		blocks: [
			{ roofs: [[302, 110, 226], [655, 143, 254], [1042, 98, 388]], goal: 420, packs: ['runner bat', 'spitter walker', 'leaper -bat', 'brute runner'] },
			{ roofs: [[61, 93, 412], [665, 80, 204], [1000, 129, 263], [1380, 96, 210]], packs: ['bat bat spitter', 'runner -leaper', 'spitter brute', '-runner bat walker'] },
			{ roofs: [[164, 128, 310], [612, 107, 332], [1200, 90, 237]], packs: ['leaper bat -bat', 'walker spitter runner', '-runner brute', 'bat leaper leaper'] },
			{ roofs: [[55, 84, 180], [347, 131, 209], [711, 109, 266], [1100, 142, 288]], goal: 844, packs: ['brute bat', 'runner bat bat', 'spitter -leaper', '-runner brute walker'] },
			{ roofs: [[27, 122, 386], [555, 77, 146], [826, 119, 231], [1221, 142, 315]], packs: ['-bat bat leaper', 'runner spitter', 'brute leaper runner', '-runner -bat spitter'] },
			{ roofs: [[154, 87, 292], [613, 141, 409], [1196, 100, 292]], packs: ['bat brute', 'walker spitter -bat', 'leaper runner leaper', 'brute -bat runner'] },
			{ roofs: [[55, 97, 247], [437, 146, 185], [740, 112, 262], [1130, 131, 296]], goal: 1278, packs: ['runner -bat spitter', 'brute leaper bat', '-runner leaper bat', 'brute runner -bat'] },
			{ roofs: [[11, 84, 350], [534, 106, 192], [859, 148, 180], [1160, 109, 242]], packs: ['leaper brute runner', 'bat bat -leaper', 'spitter runner bat', 'brute -runner spitter'] },
		],
	},
	{
		title: 'ХЛЕБЗАВОД', section: 'ЦЕХ', goal: 'Подарки', hint: 'Найди подарки и отнеси их папе',
		boss: 'ХЛЕБОЕД', pattern: ['pounce', 'oven', 'swarm'],
		board: 'В ЛИФТ!', ride: 'ДЕРЖИСЬ НА ЛИФТЕ!', line: 'А ЛИФТ ТОЧНО ВЫДЕРЖИТ?',
		entrances: [355, 811, 1060, 1305],
		blocks: [
			{ roofs: [[302, 110, 226], [820, 86, 354], [1310, 127, 196]], goal: 420, packs: ['leaper brute', 'spitter -bat runner', '-leaper walker spitter', 'brute bat runner'] },
			{ roofs: [[81, 132, 286], [662, 79, 345], [1170, 121, 332]], packs: ['brute runner bat', 'spitter leaper', '-leaper bat runner', 'brute spitter'] },
			{ roofs: [[53, 89, 403], [665, 133, 216], [1081, 92, 427]], packs: ['bat bat -runner', 'leaper brute bat', 'runner -bat spitter', 'brute runner leaper'] },
			{ roofs: [[188, 107, 242], [793, 113, 407], [1323, 74, 182]], goal: 576, packs: ['walker brute -runner', 'bat leaper spitter', 'brute bat -bat', 'runner leaper -runner'] },
			{ roofs: [[34, 128, 358], [546, 79, 283], [979, 128, 244], [1398, 102, 166]], packs: ['runner spitter bat', 'brute -leaper runner', 'leaper runner -bat', 'brute spitter bat'] },
			{ roofs: [[153, 79, 321], [722, 111, 369], [1235, 147, 272]], packs: ['brute brute', 'leaper bat -runner', 'spitter leaper runner', 'bat brute -leaper'] },
			{ roofs: [[72, 83, 192], [460, 131, 425], [1189, 108, 346]], packs: ['leaper runner -leaper', 'spitter brute bat', 'brute runner -runner', 'bat bat leaper spitter'] },
			{ roofs: [[102, 119, 235], [476, 76, 182], [904, 129, 361], [1382, 98, 187]], goal: 1084, packs: ['spitter leaper runner', 'brute runner bat', 'runner bat -runner', 'leaper brute -bat'] },
			{ roofs: [[146, 78, 196], [539, 121, 371], [1084, 88, 343]], packs: ['brute walker bat', 'bat -bat runner spitter', 'runner brute leaper', 'brute -leaper spitter'] },
		],
	},
];

export const kits: readonly KitSpec[] = [
	{ title: 'ИСКРА', delay: 7, speed: 22, damage: 13, flash: 0 },
	{ title: 'МОЛНИЯ', delay: 9, speed: 27, damage: 24, flash: 1 },
	{ title: 'ДРАКОН', delay: 8, speed: 18, damage: 17, flash: 0 },
	{ title: 'МОЛОКО', delay: 4, speed: 22, damage: 11, flash: 2 },
	{ title: 'АКУЛА', delay: 23, speed: 14, damage: 78, flash: 0 },
];

const cast: Record<EnemyKind, { hp: number; speed: number; w: number; h: number; sprite: number; stride: number; windup: number }> = {
	walker: { hp: 39, speed: 1.55, w: 17, h: 59, sprite: 0, stride: 7, windup: 20 },
	runner: { hp: 39, speed: 4.6, w: 17, h: 45, sprite: 1, stride: 11, windup: 16 },
	spitter: { hp: 52, speed: 1.8, w: 17, h: 64, sprite: 2, stride: 7, windup: 19 },
	leaper: { hp: 44, speed: 2.8, w: 16, h: 53, sprite: 3, stride: 10, windup: 17 },
	brute: { hp: 142, speed: 1.65, w: 27, h: 82, sprite: 4, stride: 8, windup: 25 },
	bat: { hp: 26, speed: 3.3, w: 18, h: 32, sprite: 5, stride: 0, windup: 16 },
	boss: { hp: 0, speed: 0, w: 80, h: 151, sprite: 0, stride: 0, windup: 0 },
};

function isEnemyKind(name: string): name is EnemyKind {
	return name === 'walker' || name === 'runner' || name === 'spitter' || name === 'leaper' || name === 'brute' || name === 'bat' || name === 'boss';
}

function foe(kind: EnemyKind, x: number, y: number = STREET): FoeState {
	const spec = cast[kind];
	return {
		...spec,
		max: spec.hp,
		kind,
		x,
		y,
		dir: -1,
		age: 0,
		vy: 0,
		hit: 0,
		ice: 0,
		action: 0,
		bite: 0,
		push: 0,
		wait: 0,
		cut: false,
	};
}

export function createRun(level = 1, score = 0): RunState {
	const route = routes[level - 1];
	const shop = route.blocks.length * BLOCK;
	const platforms: PlatformState[] = [];
	const goals: GoalState[] = [];
	const items: ItemState[] = [];
	const barrels: BarrelState[] = [];
	const vents: VentState[] = [];
	const roofRewards: readonly ItemKind[] = ['shield', 3, 2, 'tea'];
	const streetRewards: readonly ItemKind[] = [4, 1, 2, 3];

	route.blocks.forEach(({ roofs, goal }, i) => {
		const base = i * BLOCK;
		for (const [j, [left, height, w]] of roofs.entries()) {
			const x = base + left;
			const y = STREET - height;
			const belt = level === 3 ? ((i + j) % 2 ? -1 : 1) : 0;
			platforms.push({ x, y, w, belt });
			if (j === roofs.length - 1 && !(goal !== undefined && goal >= left && goal <= left + w)) {
				items.push({ x: x + w / 2, y, kind: roofRewards[i % 4] });
			}
		}
		if (goal) {
			const x = base + goal;
			const y = platforms.find(r => x >= r.x && x <= r.x + r.w)?.y ?? STREET;
			goals.push({ x, y, open: level !== 1, done: false, index: goals.length, block: i });
		}
		items.push({ x: base + (i % 2 ? 981 : 616), y: STREET, kind: streetRewards[i % 4] });
		barrels.push({ x: base + 754, y: STREET }, { x: base + (i % 2 ? 890 : 1350), y: STREET });
		if (level === 3) {
			for (const left of [roofs[0][0] + 74, roofs[1][0] + 96, 1450]) {
				vents.push({ x: base + left, offset: left % 120 });
			}
		}
	});

	return {
		level, route, shop, phase: 'street', time: 0, phaseTime: 0, clock: 0,
		hero: {
			x: 162, y: STREET, dir: 1, vx: 0, vy: 0, grounded: true, grace: 6, buffer: 0,
			dash: 0, rest: 0, dive: false, cooldown: 0, angle: 0, gear: 0, power: 0, firing: 0, flash: 0,
		},
		dad: { x: 64, y: STREET, dir: 1, moving: false, kick: 0, text: 'ПОГНАЛИ ЗА БУЛКАМИ!', chat: 106 },
		camera: 0, pack: 0, vents, hp: 100, plates: 3, forged: 0, hurt: 0,
		score, checkpoint: { phase: 'street', score }, kills: 0, combo: 0, comboTime: 0, bestCombo: 0, charge: 35,
		rescued: 0, carrying: null, stars: 0, goals, platforms, items, barrels,
		foes: [foe('walker', 534), foe('runner', 697)], shots: [], hazards: [],
		effects: [], debris: [], events: [], pending: {}, shake: 0, stop: 0,
		banner: '', bannerTime: 0, seed: 1217 + level,
	};
}

// The simulation never samples the renderer's clock or random state.
const random = (s: RunState): number => (s.seed = (s.seed * 16807) % 2147483647) / 2147483647;
const pick = <T>(s: RunState, list: readonly T[]): T => list[Math.floor(random(s) * list.length)];
const talk = (s: RunState, text: string): void => {
	s.dad.text = text;
	s.dad.chat = 82;
};
const announce = (s: RunState, text: string): void => {
	s.banner = text;
	s.bannerTime = 87;
	s.events.push({ text });
};
const fx = (s: RunState, name: EffectName, x: number, y: number, life: number, dir = 1, size = 1): EffectState => {
	const effect: EffectState = { name, x, y, life, dir, size, age: 0 };
	s.effects.push(effect);
	return effect;
};
const points = (s: RunState, text: string, target: HeroState | FoeState = s.hero): void => {
	const height = target === s.hero ? 110 : (target as FoeState).h + 30;
	fx(s, 'points', target.x, target.y - height, 44).text = text;
};
const chip = (s: RunState, part: number, x: number, y: number, vx: number, vy: number, floor: number, life: number, variant = 0): void => {
	s.debris.push({ part, variant, x, y, vx, vy, floor, spin: random(s) - 0.5, angle: 0, life, bounced: false });
};
const burst = (s: RunState, x: number, y: number, kind: number, n: number): void => {
	for (let i = 0; i < n; i++) {
		chip(s, kind + (i % 3), x, y, (random(s) - 0.5) * 15, -3 - random(s) * 10, STREET, 25 + i * 2);
	}
};
const explode = (s: RunState, x: number, y: number, scale = 1): void => {
	fx(s, 'blast', x, y, 39, pick(s, [1, -1]), scale);
	burst(s, x, y, 12, 9);
	s.shake = Math.max(s.shake, 8);
	s.events.push('boom');
};
const hit = (s: RunState, z: FoeState, damage: number, dir: number, force = 1): void => {
	if (z.hp <= 0 || z.wait > 0) return;
	z.hp -= damage;
	z.hit = 5;
	const machine = z.kind === 'boss';
	const y = z.y - z.h * 0.57;
	if (!machine) z.push = dir * (z.kind === 'brute' ? 1 : 3.5) * force;
	if (machine) fx(s, 'spark', z.x - dir * z.w, y, 8, dir, 0.62);
	else fx(s, 'blood', z.x - dir * 9, y, 13, dir, 0.68);
	if (z.hp > 0) return;
	s.combo = s.comboTime ? s.combo + 1 : 1;
	s.bestCombo = Math.max(s.bestCombo, s.combo);
	s.comboTime = 125;
	s.charge = Math.min(100, s.charge + 8);
	s.kills++;
	const reward = machine ? 5000 : (z.kind === 'brute' ? 300 : 100) * Math.min(8, s.combo);
	s.score += reward;
	points(s, `+${reward}`, z);
	s.stop = Math.max(s.stop, machine ? 9 : force > 1 ? 4 : 2);
	s.events.push('crunch');
	if (machine) {
		s.wreck = z.x;
		return;
	}
	const scale = z.kind === 'brute' ? 1.4 : 1;
	fx(s, 'blood', z.x, y, 21, dir, scale * 1.35);
	chip(s, 7, z.x, STREET, 0, 0, STREET, 1800);
	for (let i = 0; i < 11; i++) {
		const part = Math.min(i, 6);
		chip(s, part, z.x, y, (random(s) - 0.42) * 12 + dir * 2, -2 - random(s) * 10, STREET + random(s) * 12, 1350, z.sprite);
	}
	if (z.ice) burst(s, z.x, y, 9, 10);
	if (s.phase !== 'street') return;
	if (s.kills % 12 === 0) s.items.push({ x: z.x, y: STREET, kind: 'tea' });
	else if (s.kills % 9 === 0) s.items.push({ x: z.x, y: STREET, kind: pick(s, [1, 2, 3, 4] as const) });
};
const shock = (s: RunState, x: number, y: number, reach: number, strength: number): void => {
	for (const z of s.foes) {
		if (Math.abs(z.x - x) <= reach + z.w && Math.abs(z.y - z.h / 2 - y) < reach + z.h / 2) {
			hit(s, z, strength, z.x > x ? 1 : -1, 2);
		}
	}
};
const detonate = (s: RunState, drum: BarrelState): void => {
	s.barrels.splice(s.barrels.indexOf(drum), 1);
	explode(s, drum.x, drum.y - 38, 1.18);
	shock(s, drum.x, drum.y - 40, 165, 115);
	const next = s.barrels.find(b => Math.abs(b.x - drum.x) <= 165);
	if (next) detonate(s, next);
};
const hurt = (s: RunState, victim: { x: number; y: number }, dir: number, damage: number): void => {
	if (s.hurt || s.hero.dash || s.hp <= 0) return;
	s.hurt = 56;
	s.shake = 7;
	s.stop = 4;
	if (s.plates > 0) {
		s.plates--;
		const [dx, dy] = sockets[s.plates];
		const x = s.hero.x + s.hero.dir * dx * SIZE;
		const y = s.hero.y - dy * SIZE;
		fx(s, 'shatter', x, y, 22, s.hero.dir, 0.38);
		burst(s, x, y, 9, 12);
		s.events.push('glass');
	} else {
		s.hp = Math.max(0, s.hp - damage);
		fx(s, 'blood', victim.x - dir * 9, victim.y - HAND, 13, dir, 0.54);
		s.events.push('hurt');
		talk(s, pick(s, ['СРАЩО!', 'УКУСИЛИ ЗА ЯЙЦО!', DAD_FART_LINE]));
	}
};

const aim = (s: RunState, input: BreadInput): number => {
	const p = s.hero;
	let best = Infinity;
	let angle = p.dir === 1 ? 0 : Math.PI;
	const consider = (x: number, y: number, cost: number): void => {
		if (x < s.camera - 4 || x > s.camera + W + 4) return;
		const dx = x - p.x;
		const dy = y - p.y + HAND;
		const rank = Math.hypot(dx, dy) + cost;
		if (rank >= best) return;
		angle = Math.atan2(dy, dx);
		best = rank;
	};
	if (input.aim) return Math.atan2(input.aim.y - p.y + HAND, input.aim.x + s.camera - p.x);
	for (const z of s.foes) {
		if (z.hp > 0 && !z.wait) consider(z.x, targetY(z), 0);
	}
	for (const g of s.goals) if (!g.open) consider(g.x, g.y - 25, -50);
	for (const b of s.barrels) consider(b.x, b.y - 26, 80);
	return angle;
};

const fire = (s: RunState, input: BreadInput): void => {
	const p = s.hero;
	const gear = p.gear;
	const kit = kits[gear];
	p.angle = aim(s, input);
	p.dir = Math.cos(p.angle) < 0 ? -1 : 1;
	p.cooldown = kit.delay;
	p.firing = Math.max(kit.delay, 6);
	for (const offset of gear === 2 ? [-0.19, 0, 0.19] : [0]) {
		const a = p.angle + offset;
		s.shots.push({ x: p.x, y: p.y - HAND, vx: Math.cos(a) * kit.speed, vy: Math.sin(a) * kit.speed, gear, age: 0 });
	}
	chip(s, 8, p.x + 8 * p.dir, p.y - HAND, -p.dir * (2 + random(s) * 3), -4, p.grounded && s.phase !== 'ride' ? p.y : STREET, 36);
	s.events.push(gear === 4 ? 'launch' : gear === 1 ? 'zap' : 'shot');
};

// Intersect the actual path during the tick. Objects may overlap or be thinner than one step.
const crossing = (b: ShotState, x: number, y: number, w: number, h: number): number => {
	let enter = 0;
	let exit = 1;
	for (const [pos, delta, low, high] of [[b.x, b.vx, x - w, x + w], [b.y, b.vy, y - h, y]] as const) {
		if (delta === 0) {
			if (pos < low || pos > high) return Infinity;
			continue;
		}
		const a = (low - pos) / delta;
		const c = (high - pos) / delta;
		enter = Math.max(enter, Math.min(a, c));
		exit = Math.min(exit, Math.max(a, c));
	}
	return enter <= exit ? enter : Infinity;
};

type HitObject = { tag: 'foe'; ref: FoeState } | { tag: 'barrel'; ref: BarrelState } | { tag: 'cage'; ref: GoalState };

const stepShots = (s: RunState): void => {
	const shaft = s.phase === 'ride' && s.level === 3;
	s.shots = s.shots.filter(b => {
		let first = Infinity;
		let hitObj: HitObject | undefined;
		if (b.gear === 4 && b.vy > 0) {
			if (!shaft && b.y <= STREET && b.y + b.vy >= STREET) first = (STREET - b.y) / b.vy;
			for (const { x, y, w } of s.phase === 'ride' ? vehicleRoofs : s.platforms) {
				first = Math.min(first, crossing(b, x + w / 2, y, w / 2, 0));
			}
		}
		const check = (obj: HitObject, x: number, y: number, w: number, h: number): void => {
			const t = crossing(b, x, y, w, h);
			if (t < first) {
				first = t;
				hitObj = obj;
			}
		};
		for (const z of s.foes) if (z.hp > 0 && !z.wait) check({ tag: 'foe', ref: z }, z.x, z.y, z.w, z.h);
		for (const drum of s.barrels) check({ tag: 'barrel', ref: drum }, drum.x, drum.y, 20, 54);
		for (const cage of s.goals) if (!cage.open) check({ tag: 'cage', ref: cage }, cage.x, cage.y, 28, 54);
		b.x += b.vx * Math.min(1, first);
		b.y += b.vy * Math.min(1, first);
		b.age++;
		if (b.gear === 4 && b.age % 2 === 0) fx(s, 'dust', b.x, b.y, 16, -1, 0.53);
		if (first === Infinity) {
			return b.age < 66 && b.x > s.camera - 80 && b.x < s.camera + W + 80 && b.y > 0 && b.y < (shaft ? H : STREET + 8);
		}
		if (hitObj?.tag === 'foe') {
			const target = hitObj.ref;
			if (b.gear === 3 && target.kind !== 'boss') target.ice = 95;
			if (b.gear === 1) {
				let from = target;
				for (const z of s.foes) {
					if (z === target || z.wait || z.hp <= 0 || Math.abs(z.x - from.x) > 205) continue;
					const arc = fx(s, 'arc', from.x, targetY(from), 10);
					arc.to = { x: z.x, y: targetY(z) };
					hit(s, z, 17, 1);
					from = z;
				}
			}
			if (b.gear !== 4) hit(s, target, kits[b.gear].damage, Math.sign(b.vx));
		} else if (hitObj?.tag === 'cage') {
			hitObj.ref.open = true;
			burst(s, hitObj.ref.x, hitObj.ref.y - 20, 12, 10);
			s.events.push('glass');
		} else if (hitObj?.tag === 'barrel') {
			detonate(s, hitObj.ref);
		}
		if (b.gear === 4) {
			explode(s, b.x, b.y);
			shock(s, b.x, b.y, 112, kits[4].damage);
		}
		return false;
	});
};

const moveHero = (s: RunState, input: BreadInput): void => {
	const p = s.hero;
	const ride = s.phase === 'ride';
	const floor = ride ? ROOF : STREET;
	const axis = input.axis || 0;
	if (p.power) {
		p.power--;
		if (!p.power) p.gear = 0;
	}
	if (p.cooldown) p.cooldown--;
	if (p.firing) p.firing--;
	if (p.flash) p.flash--;
	if (p.rest) p.rest--;
	if (input.jump) p.buffer = 7;
	if (p.grounded) p.grace = 6;
	else if (p.grace) p.grace--;
	if (input.dash && !p.rest) {
		p.dash = 11;
		p.rest = 66;
		p.dir = axis || p.dir;
		p.vy = 0;
		p.dive = false;
		for (const z of s.foes) z.cut = false;
		fx(s, 'slash', p.x + p.dir * 47, p.y - HAND, 16, p.dir, 0.9);
		s.events.push('dash');
	}
	if (p.dash) {
		p.vx = 0;
		p.x += 15 * p.dir;
		if (p.dash % 2) fx(s, 'echo', p.x - p.dir * 17, p.y, 9, p.dir, SIZE);
		for (const z of s.foes) {
			if (z.cut || z.wait || Math.abs(z.x - p.x) > HAND + z.w || p.y < z.y - z.h || p.y - HEIGHT > z.y) continue;
			z.cut = true;
			hit(s, z, 96, p.dir, 2);
		}
		for (const g of s.goals) {
			if (!g.open && Math.abs(g.x - p.x) < 49 && Math.abs(g.y - p.y) < 64) {
				g.open = true;
				burst(s, g.x, g.y - 25, 12, 8);
			}
		}
		p.dash--;
	} else {
		p.vx = approach(p.vx, axis * 4.65, axis ? 1.36 : 1.9);
		p.x += p.vx;
		if (s.level === 3 && p.grounded && p.y < floor) {
			const belt = s.platforms.find(r => r.y === p.y && p.x >= r.x && p.x <= r.x + r.w);
			if (belt) p.x += belt.belt * 1.65;
		}
		if (axis && (!p.firing || !input.fire)) {
			p.firing = 0;
			p.dir = axis;
		}
		if (p.buffer && p.grace) {
			// A shorter leap from a rooftop keeps the character below the HUD.
			p.vy = p.y < STREET ? -10.3 : -14.65;
			p.buffer = p.grace = 0;
			fx(s, 'dust', p.x, p.y, 18, -p.dir);
			s.events.push('jump');
		} else if (p.buffer) p.buffer--;
		if (input.down && p.y < floor) {
			p.dive = true;
			p.vy = 15;
		}
		const last = p.y;
		p.vy += 0.63;
		p.y += p.vy;
		let landing = floor;
		if (!p.dive) {
			for (const roof of s.platforms) {
				if (p.x >= roof.x && p.x <= roof.x + roof.w && last <= roof.y && p.y >= roof.y) {
					landing = Math.min(landing, roof.y);
				}
			}
		}
		if (p.y >= landing) {
			if (!p.grounded || p.dive) fx(s, 'dust', p.x, landing, 19, -p.dir);
			p.y = landing;
			p.vy = 0;
			if (p.dive) {
				shock(s, p.x, landing - 30, 106, 56);
				fx(s, 'shatter', p.x, landing - 40, 19, p.dir, 1.55);
				s.events.push('slam');
				s.shake = 7;
				p.dive = false;
			}
			p.grounded = true;
			if (p.vx && s.time % 12 === 0) fx(s, 'dust', p.x, p.y, 13, -Math.sign(p.vx), 0.45);
		} else p.grounded = false;
	}
	p.x = ride ? clamp(p.x, 266, 473) : clamp(p.x, s.phase === 'boss' ? s.shop + 25 : 26, s.shop + W - 44);
	if (input.fire && !p.cooldown && !p.dash) {
		fire(s, input);
		p.flash = 4;
	}
	if (input.special && s.charge >= 100) {
		s.charge = 0;
		talk(s, DAD_FART_LINE);
		s.events.push('special');
		s.shake = 10;
		for (let i = -2; i <= 2; i++) {
			const cloud = fx(s, 'gas', p.x + i * 122, floor - 72, 50, i < 0 ? -1 : 1, 1.35);
			cloud.age = -Math.abs(i) * 4;
		}
		shock(s, p.x, p.y - 30, 420, 160);
		s.hazards.length = 0;
	}
};

const companion = (s: RunState): void => {
	const d = s.dad;
	const p = s.hero;
	if (d.kick) d.kick--;
	if (s.phase === 'ride') return;
	const offset = s.carrying ? 0 : 84;
	const x = Math.max(42, p.x - offset);
	d.moving = Math.abs(x - d.x) > 3 && !kicking(d);
	if (d.moving) {
		d.dir = Math.sign(x - d.x);
		d.x = approach(d.x, x, Math.abs(x - d.x) > 140 ? 7 : 4.4);
	} else if (!kicking(d)) d.dir = 1;
	if (!d.kick) {
		const near = s.foes.find(z => !z.wait && z.hp > 0 && z.y > STREET - 54 && Math.abs(z.x - d.x) < z.w + 43);
		if (near) {
			d.dir = Math.sign(near.x - d.x) || 1;
			d.kick = KICK_COOLDOWN;
			fx(s, 'slash', d.x + 30 * d.dir, STREET - HAND, 15, d.dir, 0.65);
			hit(s, near, 38, d.dir, 2.1);
			s.events.push('kick');
			if (!d.chat) talk(s, pick(s, ['СРАЩО!', 'МАЙВЕЙ!', 'ПШЕНИЦА!']));
		}
	}
};

const armor = (s: RunState): void => {
	s.plates = 3;
	s.forged = s.time;
	s.events.push('forge');
};

const lampShock = (s: RunState, lamp: GoalState, z: FoeState): void => {
	fx(s, 'arc', lamp.x, lamp.y - 70, 18).to = { x: z.x, y: targetY(z) };
	hit(s, z, 75, 1);
};

const collect = (s: RunState): void => {
	const p = s.hero;
	const near = (o: { x: number; y: number }): boolean => Math.abs(o.x - p.x) < 37 && Math.abs(o.y - p.y) < 49;
	s.items = s.items.filter(o => {
		if (!near(o)) return true;
		if (o.kind === 'tea') {
			s.hp = Math.min(100, s.hp + 16);
			points(s, 'ЧАЙ +16');
		} else if (o.kind === 'shield') {
			armor(s);
			points(s, 'БРОНЯ');
		} else {
			p.gear = o.kind;
			p.power = 335;
			p.cooldown = 0;
			points(s, kits[o.kind].title);
		}
		s.score += 200;
		s.events.push('pick');
		fx(s, 'spark', o.x, o.y - 20, 14);
		return false;
	});
	let following = 0;
	for (const g of s.goals) {
		if (s.level === 1 && g.done && s.phase !== 'ride') {
			const spacing = 57 + 53 * following++;
			const target = clamp(p.x + (p.vx < 0 ? spacing : -spacing), s.camera + 32, s.camera + W - 32);
			g.running = target !== g.x;
			g.dir = Math.sign(target - g.x) || g.dir || 1;
			g.x = approach(g.x, target, 6);
			g.y = approach(g.y, STREET, 7);
		}
		if (g.done || !g.open) continue;
		if (s.level === 3) {
			if (!s.carrying && near(g)) {
				s.carrying = g;
				talk(s, 'СЮДА, СЫНЧЕЗ!');
				s.events.push('pick');
			}
			if (s.carrying !== g || !near(s.dad)) continue;
			s.carrying = null;
		} else if (!near(g) || (s.level === 2 && (!p.grounded || p.y !== g.y))) continue;
		g.done = true;
		s.rescued++;
		s.score += 750;
		s.events.push('goal');
		s.events.push({ text: `${s.route.goal}: ${s.rescued} из 3` });
		if (s.level !== 1) fx(s, 'spark', g.x, g.y - 63, 23);
		points(s, '+750');
		if (s.level === 1) {
			g.dir = 1;
			s.charge = Math.min(100, s.charge + 20);
			fx(s, 'heart', g.x - 86, g.y - 82, 46, 1, 0.74);
			talk(s, 'ПОГЛАДИЛ! ПУК +20%');
			s.events.push('meow');
		} else if (s.level === 2) {
			s.hazards = s.hazards.filter(h => h.kind !== 'rail');
			for (const z of s.foes) {
				if (z.wait) z.lamp = g;
				else lampShock(s, g, z);
			}
		}
		if (s.rescued === 3) {
			armor(s);
			announce(s, 'ЗАДАНИЕ ВЫПОЛНЕНО! БРОНЯ +3');
		}
	}
};

const enter = (s: RunState, name: string, delay = 26): void => {
	const back = name.startsWith('-');
	const rawKind = back ? name.slice(1) : name;
	const kind: EnemyKind = isEnemyKind(rawKind) ? rawKind : 'walker';
	let x = s.camera + (back ? 40 : W - 46);
	if (s.phase === 'street') {
		// Allow for camera travel while the enemy climbs out of the ground.
		if (back) x += delay * 4;
		else if (kind === 'brute' || kind === 'runner') x = s.hero.x + 128 + delay * 4;
	}
	x += (random(s) - 0.5) * 55;
	const z = foe(kind, x, kind === 'bat' ? 166 + random(s) * 86 : STREET);
	z.wait = delay;
	z.dir = back ? 1 : -1;
	s.foes.push(z);
	if (kind !== 'bat') fx(s, 'rise', x, STREET, delay, z.dir);
};

const changePhase = (s: RunState, phase: RunPhase): void => {
	s.phase = phase;
	s.phaseTime = 0;
};

const checkpoint = (s: RunState): void => {
	const { phase, score, rescued, kills, bestCombo } = s;
	s.checkpoint = { phase, score, rescued, kills, bestCombo, goals: s.goals.map(g => ({ ...g })) };
};

const bossFight = (s: RunState): void => {
	changePhase(s, 'boss');
	s.camera = s.shop;
	s.items.length = s.platforms.length = s.barrels.length = s.hazards.length = s.vents.length = 0;
	const boss = foe('boss', s.shop + W + 88);
	boss.max = boss.hp = 1570 + 365 * s.level;
	if (s.level === 2) Object.assign(boss, { y: 284, h: 132, w: 70 });
	boss.turn = 0;
	boss.attack = 'arrive';
	s.foes = [boss];
	s.items.push({ x: s.shop + 296, y: STREET, kind: 'tea' });
	checkpoint(s);
	announce(s, s.route.boss);
	s.events.push('boss');
};

const drive = (s: RunState): void => {
	changePhase(s, 'ride');
	s.camera = 0;
	s.effects.length = s.debris.length = 0;
	s.goals = s.goals.filter(g => s.level === 1 && g.done);
	s.items.length = s.platforms.length = s.barrels.length = s.foes.length = s.vents.length = 0;
	Object.assign(s.hero, { x: 385, y: ROOF, vy: 0, vx: 0, dir: -1, gear: 4, power: 285, grounded: true, cooldown: 0, rest: 0 });
	Object.assign(s.dad, { x: 195, moving: false, kick: 0 });
	s.hp = Math.min(100, s.hp + 30);
	armor(s);
	checkpoint(s);
	talk(s, s.route.line);
	announce(s, s.route.ride);
};

export function retry(previous: RunState): RunState {
	const saved = previous.checkpoint;
	const s = createRun(previous.level, saved.score);
	if (saved.phase === 'street') return s;
	s.kills = saved.kills ?? 0;
	s.bestCombo = saved.bestCombo ?? 0;
	s.rescued = saved.rescued ?? 0;
	s.goals = saved.goals ? saved.goals.map(g => ({ ...g })) : [];
	if (saved.phase === 'boss') {
		s.hero.x += s.shop;
		s.dad.x += s.shop;
		s.dad.chat = 0;
		bossFight(s);
	} else {
		drive(s);
	}
	return s;
}

const danger = (s: RunState, kind: HazardKind, x: number, y: number, vx: number, vy: number, delay = 0): void => {
	s.hazards.push({ kind, x, y, vx, vy, delay, age: 0 });
};

const street = (s: RunState): void => {
	const p = s.hero;
	s.camera = approach(s.camera, clamp(p.x - 246, 0, s.shop), 12);
	const { entrances } = s.route;
	const block = Math.floor(s.pack / entrances.length);
	const group = s.pack % entrances.length;
	if (block < s.route.blocks.length && p.x >= block * BLOCK + entrances[group]) {
		const pack = s.route.blocks[block].packs[group];
		pack.split(' ').forEach((name, i) => enter(s, name, 21 + i * 12));
		s.pack++;
		if (s.level === 1 && block && group === 1) {
			for (let i = 0; i < 3; i++) danger(s, 'icicle', p.x + 190 + (block % 3) * 49 + i * 85, 92, 0, 11, 26 + i * 14);
		}
		if (s.level === 2 && group % 2 === 0 && !s.goals.some(g => g.block === block && g.done)) {
			danger(s, 'rail', s.camera + W - 42, STREET - 19, -7, 0, 40);
			s.events.push('warn');
		}
		if (s.level === 3 && group === (block % 2 ? 2 : 0)) {
			danger(s, 'bomb', p.x + 304, 8, 0, 10, 31);
			danger(s, 'bomb', p.x + 428, 8, 0, 10, 57);
		}
	}
	if (p.x < s.shop + 176 || s.carrying) return;
	bossFight(s);
};

const bossAI = (s: RunState, z: FoeState): void => {
	const t = ++z.action;
	const rage = z.hp <= z.max / 2;
	const anchor = s.shop + W - 122;
	const next = (): void => {
		z.action = 0;
		const sequence = s.route.pattern;
		z.turn = z.turn ?? 0;
		z.attack = sequence[z.turn++ % sequence.length];
		s.events.push('warn');
	};
	switch (z.attack) {
		case 'arrive':
			z.x = approach(z.x, anchor, 3.5);
			if (t === 86) next();
			break;
		case 'ram': {
			// Signal a jump about 0.4 seconds before contact, including the windup.
			const speed = rage ? 17 : 14;
			const impact = Math.max(0, 52 - t) + (z.x - s.hero.x - 88) / speed;
			if (!z.jumpCue && t < 90 && impact <= 25) {
				z.jumpCue = true;
				s.events.push({ text: 'Прыгай!' });
			}
			if (t <= 52) z.x = approach(z.x, anchor + 32, 1.4);
			else if (t < 91) {
				z.x = Math.max(s.shop + 124, z.x - speed);
				if (t % 4 === 0) fx(s, 'dust', z.x + 80, STREET, 16, 1, 1.5);
				if (t === 89) {
					explode(s, z.x - 96, STREET - 26, 0.76);
					s.items.push({ x: s.shop + 358, y: STREET, kind: 2 });
				}
			} else z.x = approach(z.x, anchor, 6);
			if (t >= 186) {
				z.jumpCue = false;
				next();
			}
			if (t > 90) return;
			break;
		}
		case 'avalanche':
			if (t <= 110 && t % 32 === 1) {
				danger(s, 'icicle', s.hero.x, 85, 0, 10, 27);
				if (rage) danger(s, 'icicle', s.shop + 80 + random(s) * 470, 85, 0, 11, 29);
			}
			if (t >= 165) next();
			break;
		case 'frost':
			if (t === 35 || t === 99 || (rage && t === 159)) {
				s.shake = 6;
				s.events.push('slam');
				fx(s, 'shatter', z.x - 84, STREET - 36, 20, -1, 1.6);
				danger(s, 'ice', z.x - 88, STREET - 18, -8, 0);
			}
			if (t >= (rage ? 206 : 146)) next();
			break;
		case 'current':
			z.x = approach(z.x, anchor, 5);
			z.y = 284 + 37 * Math.sin(t * 0.038);
			if (t === 1 || t === 77) danger(s, 'rail', anchor, STREET - 16, -9, 0, 32);
			if (t === 86) enter(s, '-bat');
			if (t === 164) next();
			break;
		case 'coils':
			// The lens marks the floor before it discharges. Move out of the column.
			z.x = anchor - 454 * Math.sin((t * Math.PI) / 192);
			z.y = 284 - 42 * Math.sin((t * Math.PI) / 192);
			if (t % 43 === 1 && t < 156) danger(s, 'bolt', s.hero.x, STREET, 0, 0, rage ? 26 : 36);
			if (t === 192) next();
			break;
		case 'volley':
			z.y = 284 + 45 * Math.sin((t * Math.PI) / 80);
			if (t === 27 || t === 93 || (rage && t === 139)) {
				const angle = Math.atan2(s.hero.y - HAND - targetY(z), s.hero.x - z.x);
				for (const spread of [-0.32, 0, 0.32]) {
					danger(s, 'orb', z.x, targetY(z), Math.cos(angle + spread) * 6, Math.sin(angle + spread) * 6);
				}
				s.events.push('zap');
			}
			if (t === 160) next();
			break;
		case 'pounce': {
			// Commit to the landing spot during the crouch. The return leap goes home.
			const jump = t > 95 ? t - 95 : t;
			if (jump === 1) {
				z.from = z.x;
				z.landing = t > 95 ? anchor : clamp(s.hero.x, s.shop + 95, anchor);
			}
			const fraction = clamp((jump - 36) / 42, 0, 1);
			z.x = (z.from ?? z.x) + ((z.landing ?? anchor) - (z.from ?? z.x)) * fraction;
			z.y = STREET - Math.sin(Math.PI * fraction) * 122;
			if (jump === 78) {
				explode(s, z.x, STREET - 15);
				if (Math.abs(s.hero.x - z.x) < 104 && s.hero.y > STREET - 78) hurt(s, s.hero, -1, 24);
				for (const dir of [-1, 1]) danger(s, 'fire', z.x + dir * 65, STREET - 15, dir * (rage ? 9 : 6), 0);
			}
			if (t === 190) next();
			return;
		}
		case 'oven':
			if (t % 38 === 1 && t < 148) {
				danger(s, 'bomb', s.hero.x, 32, 0, 11, 23);
				danger(s, 'bomb', s.shop + 72 + random(s) * 523, 32, 0, 10, 32);
				if (rage) danger(s, 'fire', z.x - 90, STREET - 17, -8, 0);
			}
			if (t === 172) next();
			break;
		case 'swarm':
			if (t === 12 || t === 76) {
				enter(s, '-runner');
				enter(s, rage ? 'leaper' : 'bat');
			}
			if (t >= 152) next();
			break;
	}
	if (Math.abs(z.x - s.hero.x) < z.w + 8 && s.hero.y > z.y - 100 && s.hero.y - HEIGHT < z.y) {
		hurt(s, s.hero, -1, 18);
	}
};

const melee = (s: RunState, z: FoeState, speed: number): void => {
	const p = s.hero;
	const d = s.dad;
	if (!z.bite) {
		z.x += z.dir * Math.min(Math.abs(p.x - z.x), speed);
		z.atDad = s.phase === 'street' && z.x < d.x && d.x < p.x;
	}
	z.x += z.push;
	z.push = approach(z.push, 0, 0.85);
	const target = z.atDad ? d : p;
	const gap = z.w + (z.atDad ? 40 : 59);
	const mouth = targetY(z);
	const aligned = mouth >= target.y - HEIGHT && mouth <= target.y + 3;
	const distance = (target.x - z.x) * z.dir;
	const facing = aligned && !p.dash && distance >= 0;
	if (!z.bite) {
		if (!facing || distance > gap + 72) return;
		// Leave room for the first attacker's backswing.
		const front = s.foes.find(f => f.bite && f.dir === z.dir && f.atDad === z.atDad && Math.abs(f.y - z.y) < HEIGHT);
		if (front) {
			const space = z.w + front.w + 18;
			if ((front.x - z.x) * z.dir < space) z.x = approach(z.x, front.x - z.dir * space, 14);
			return;
		}
		if (distance > gap + 5) return;
	}
	if (facing && distance < gap && z.bite < z.windup + 5) {
		z.x = approach(z.x, target.x - z.dir * gap, 14);
		if (!z.bite && distance < gap - 14) return;
	}
	z.bite++;
	if (z.bite === z.windup) {
		// Strike the shield on the protected side and the jacket on the other side.
		const contact = target === p && s.plates && p.dir === -z.dir ? 40 : 17;
		const reach = gap - contact;
		z.lunge = reach - (z.kind === 'bat' ? 13 : 38);
		fx(s, 'claw', z.x + z.dir * (reach + 9), mouth + 9, 13, z.dir, z.kind === 'brute' ? 0.59 : 0.48);
		const inReach = Math.abs((target.x - z.x) * z.dir - gap) < 10;
		if (facing && inReach && z.x >= s.camera && z.x <= s.camera + W) {
			hurt(s, target, z.dir, z.kind === 'brute' ? 24 : 14);
		}
	}
	if (z.bite === z.windup + 24) z.bite = 0;
};

const stepEnemies = (s: RunState): void => {
	for (const z of s.foes) {
		if (z.hp <= 0) continue;
		if (z.wait) {
			z.wait--;
			if (!z.wait && z.lamp) lampShock(s, z.lamp, z);
			continue;
		}
		if (z.hit) z.hit--;
		if (z.ice) {
			z.ice--;
			continue;
		}
		z.age++;
		if (z.kind === 'boss') {
			bossAI(s, z);
			continue;
		}
		const p = s.hero;
		const dx = p.x - z.x;
		if (!z.bite) z.dir = Math.sign(dx) || z.dir;
		let speed = z.speed + 0.14 * (s.level - 1);
		if (s.phase === 'ride') speed += 1.8;
		if (z.kind === 'runner' && dx > 0) speed += 1.7;
		if (Math.abs(dx) > 485) speed = Math.max(6, speed);
		if (z.kind === 'bat') {
			if (!z.bite) z.y = approach(z.y, p.y - 14 + Math.sin(z.age * 0.09) * 17, 2.15);
		} else if (s.phase === 'ride') {
			const t = Math.min(z.age / 51, 1);
			z.y = ROOF + (1 - t) * (STREET - ROOF - 595 * t);
			speed = 5;
		} else if (z.kind === 'leaper') {
			if (z.y === STREET && Math.abs(dx) < 250 && !z.action && !z.bite) {
				z.action = 96;
				z.vy = -12.4;
			}
			if (z.action) z.action--;
			z.vy += 0.54;
			z.y = Math.min(STREET, z.y + z.vy);
			if (z.y < STREET) speed = 5.3;
			else z.vy = 0;
		} else if (z.kind === 'spitter' && Math.abs(dx) < 405 && !z.push && !z.bite) {
			speed = Math.abs(dx) < 155 ? -1.2 : 0;
			if (++z.action === SPIT_RELEASE) {
				const a = Math.atan2(p.y - HAND - (z.y - 45), dx);
				danger(s, 'acid', z.x, z.y - 45, 6 * Math.cos(a), 6 * Math.sin(a));
				z.action = 0;
				s.events.push('spit');
			}
		}
		z.standing = speed === 0;
		melee(s, z, speed);
	}
	s.foes = s.foes.filter(z => z.hp > 0 && (s.phase !== 'street' || z.x > s.camera - 230));
};

const stepHazards = (s: RunState): void => {
	const floor = s.phase === 'ride' ? ROOF : STREET;
	for (const vent of s.vents) {
		if (Math.abs(s.hero.x - vent.x) < 34 && s.hero.y > STREET - 73 && ventPhase(s, vent) < 46) {
			hurt(s, s.hero, -1, 16);
		}
	}
	s.hazards = s.hazards.filter(h => {
		if (h.delay) {
			h.delay--;
			return true;
		}
		h.x += h.vx;
		h.y += h.vy;
		h.age++;
		if (h.kind === 'bolt') {
			if (h.age === 1) s.events.push('zap');
			if (Math.abs(s.hero.x - h.x) < 30) hurt(s, s.hero, -1, 18);
			return h.age < 10;
		}
		if (h.kind === 'bomb' && h.y >= floor - 18) {
			explode(s, h.x, floor - 25, 0.75);
			if (Math.abs(h.x - s.hero.x) < 70 && s.hero.y > floor - 68) hurt(s, s.hero, 1, 15);
			return false;
		}
		if (h.kind === 'icicle' && h.y >= STREET) {
			fx(s, 'shatter', h.x, STREET - 15, 17, 1, 0.6);
			return false;
		}
		if (Math.abs(s.hero.x - h.x) < 23 && h.y > s.hero.y - HEIGHT && h.y < s.hero.y + 9) {
			hurt(s, s.hero, Math.sign(h.vx), 14);
			return false;
		}
		return h.age < 180 && h.y < STREET && h.x > s.camera - 80 && h.x < s.camera + W + 80;
	});
};

const board = (s: RunState): void => {
	const p = s.hero;
	const d = s.dad;
	const t = s.phaseTime;
	const wreck = s.wreck ?? s.shop;
	if (t % 13 === 0 && t < 70) explode(s, wreck - 88 + random(s) * 170, 265 + random(s) * 106, 1.34);
	const target = s.shop + (t < 73 ? 267 : 385);
	p.vx = clamp(target - p.x, -7, 5);
	p.x += p.vx;
	p.dir = Math.sign(p.vx) || 1;
	d.moving = d.x !== s.shop + 195;
	d.dir = Math.sign(s.shop + 195 - d.x) || 1;
	d.x = approach(d.x, s.shop + 195, 6);
	if (t >= 73) {
		const jump = Math.min(1, (t - 73) / 40);
		p.y = STREET - (STREET - ROOF) * jump - 83 * Math.sin(jump * Math.PI);
		p.grounded = jump === 1;
		p.vy = jump < 0.65 ? -1 : 1;
	}
	if (t === 122) drive(s);
};

const homecoming = (s: RunState): void => {
	const t = s.phaseTime;
	const p = s.hero;
	const jump = Math.min(1, t / 41);
	p.x = approach(p.x, 331, 4);
	p.y = ROOF + (STREET - ROOF) * jump - 71 * Math.sin(jump * Math.PI);
	p.vy = jump < 0.32 ? -1 : 1;
	p.grounded = jump === 1;
	s.dad.x = approach(s.dad.x, 231, 2);
	s.dad.moving = s.dad.x < 231;
	if (t === 41) {
		fx(s, 'dust', p.x, STREET, 18);
		talk(s, s.goals.length ? 'МЫ ЕЩЁ И КОТОВ ПРИНЕСЛИ!' : 'МАМА, МЫ ЗА ХЛЕБОМ СХОДИЛИ!');
		s.events.push('clear');
	}
	if (t < 130) return;
	changePhase(s, 'won');
	s.stars = 1 + Number(s.rescued === 3) + Number(s.bestCombo >= 8);
	s.score += 1000 * s.stars + s.hp * 10;
	s.events.push('win');
};

const escape = (s: RunState): void => {
	if (s.phase === 'boss') {
		const boss = s.foes.find(z => z.kind === 'boss');
		if (boss) return;
		changePhase(s, 'boarding');
		Object.assign(s.hero, { y: STREET, grounded: true, vx: 0, firing: 0, flash: 0, dir: 1, dash: 0, dive: false, buffer: 0 });
		s.dad.kick = 0;
		s.foes.length = s.shots.length = s.hazards.length = s.items.length = 0;
		talk(s, 'ОПА, ХЛЕБУШЕК!');
		announce(s, `ХЛЕБ У НАС! ${s.route.board}`);
		const wreck = s.wreck ?? s.shop;
		chip(s, 17 + s.level, wreck, 202, -4, -10, STREET, 180);
		for (let i = 0; i < 6; i++) chip(s, 15 + (i % 3), wreck, 314, -7 + i * 3, -9 - random(s) * 5, STREET, 123);
		s.events.push('clear');
	}
	if (s.phase === 'boarding') return board(s);
	if (s.phase === 'home') return homecoming(s);
	if (s.phase !== 'ride') return;
	const ride = s.shop / ROAD_SPEED;
	if (s.phaseTime < ride - 65 && s.phaseTime % (59 - s.level * 6) === 8) {
		const left = random(s) > 0.5;
		const jump = s.phaseTime % 5 < 2;
		const z = foe(jump ? 'leaper' : 'bat', left ? -24 : W + 24, jump ? STREET : 132 + random(s) * 112);
		s.foes.push(z);
		if (s.level === 2 && !jump) danger(s, 'rail', W, ROOF - 16, -8, 0, 27);
		if (s.level === 3) {
			s.foes.push(foe('bat', left ? W + 24 : -24, 135));
			if (!jump) danger(s, 'bomb', s.hero.x, 34, 0, 9, 26);
		}
	}
	if (s.phaseTime === 408) {
		s.hero.gear = 1;
		s.hero.power = 300;
		s.events.push('pick');
		talk(s, 'СЫНЧЕЗ, ПРИКРЫВАЙ!');
	}
	if (s.phaseTime >= ride) {
		changePhase(s, 'home');
		s.foes.length = s.hazards.length = s.shots.length = s.effects.length = s.debris.length = 0;
		s.plates = s.comboTime = s.dad.chat = s.shake = s.hurt = 0;
		Object.assign(s.hero, { vx: 0, dir: -1, dash: 0, dive: false, firing: 0, flash: 0 });
		announce(s, 'МЫ ДОМА!');
		homecoming(s);
	}
};

const stepEffects = (s: RunState): void => {
	if (s.dad.chat) s.dad.chat--;
	if (s.shake) s.shake--;
	if (s.hurt) s.hurt--;
	if (s.bannerTime) s.bannerTime--;
	if (s.comboTime) s.comboTime--;
	s.effects = s.effects.filter(e => ++e.age < e.life);
	const ride = s.phase === 'ride';
	s.debris = s.debris.filter(c => {
		c.x += c.vx + (ride && s.level !== 3 ? ROAD_SPEED : 0);
		const roof = ride ? vehicleRoofs.find(r => c.y <= r.y && c.x >= r.x && c.x <= r.x + r.w) : undefined;
		if (ride && s.level === 3 && !roof) {
			c.floor = H + 40;
			if (c.y > H + 24 || c.part === 7) return false;
		}
		const floor = roof ? roof.y : c.floor;
		if (c.vx || c.vy || c.y < floor) {
			c.y += c.vy;
			c.vy += 0.54;
			c.angle += c.spin;
			if (c.y >= floor && c.vy > 0) {
				c.y = floor;
				c.vy = c.bounced ? 0 : -c.vy * 0.26;
				c.vx = c.bounced ? 0 : c.vx * 0.5;
				c.bounced = true;
			}
		}
		return --c.life > 0 && c.x >= -40 && c.x <= (ride ? W : s.shop + W) + 64;
	});
};

const tick = (s: RunState, input: BreadInput): void => {
	s.time++;
	s.phaseTime++;
	stepEffects(s);
	if (s.phase !== 'boarding' && s.phase !== 'home') {
		moveHero(s, input);
		companion(s);
		collect(s);
		stepShots(s);
		stepEnemies(s);
		stepHazards(s);
		if (!s.hp) {
			s.phase = 'lost';
			s.events.push('lost');
			return;
		}
	}
	if (s.phase === 'street') street(s);
	else escape(s);
};

export function advance(s: RunState, seconds: number, input: BreadInput = {}): void {
	s.events.length = 0;
	if (s.phase === 'won' || s.phase === 'lost') return;
	if (input.jump) s.pending.jump = true;
	if (input.down) s.pending.down = true;
	if (input.dash) s.pending.dash = true;
	if (input.special) s.pending.special = true;
	if (input.fire) {
		s.pending.fire = true;
		s.pending.aim = input.aim;
	}
	s.clock += Math.min(0.25, seconds) * 60;
	while (s.clock >= 1 - 1e-8) {
		s.clock--;
		if (s.stop) {
			s.stop--;
			continue;
		}
		tick(s, { axis: input.axis, aim: input.aim, fire: input.fire, ...s.pending });
		s.pending = {};
		const nextPhase: string = s.phase;
		if (nextPhase === 'won' || nextPhase === 'lost') return;
	}
}
