import { Fragment, useCallback, useState } from 'react';

type FactorPair = [number, number];

interface TrialCounts {
	candidates: number;
	modulo: number;
	divisions: number;
}

interface DivisionStep {
	from: number;
	to: number;
	before: number;
	after: number;
	modulo: number;
	divisions: number;
	residual?: boolean;
}

interface FactorResult {
	factors: FactorPair[];
	counts: TrialCounts;
	steps: DivisionStep[];
}

interface HistoryEntry {
	n: number;
	factors: FactorPair[];
}

const EXAMPLES = [12, 360, 1024, 9699690, 998244353] as const;

function primeFactors(start: number): FactorResult {
	let n = start;
	const factors: FactorPair[] = [];
	const counts: TrialCounts = { candidates: 0, modulo: 0, divisions: 0 };
	const steps: DivisionStep[] = [];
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

function plainExpression(factors: FactorPair[]): string {
	return factors.map(([base, exp]) => (exp > 1 ? `${base}^${exp}` : `${base}`)).join(' × ');
}

export default function PrimeFactorizationTool() {
	const [inputValue, setInputValue] = useState('');
	const [errorMsg, setErrorMsg] = useState('');
	const [result, setResult] = useState<FactorResult | null>(null);
	const [history, setHistory] = useState<HistoryEntry[]>([]);

	const factorizeRaw = useCallback((rawInput: string) => {
		setErrorMsg('');
		const raw = rawInput.trim();
		if (!raw) {
			setErrorMsg('Введите число.');
			return;
		}
		const n = Number(raw);
		if (!Number.isInteger(n) || n < 2) {
			setErrorMsg('Введите целое число ≥ 2.');
			return;
		}
		if (n > 999_999_999_999) {
			setErrorMsg('Число слишком велико: максимум 999999999999.');
			return;
		}
		const computed = primeFactors(n);
		setResult(computed);
		setHistory(prev => {
			const next = prev.filter(item => item.n !== n);
			next.unshift({ n, factors: computed.factors });
			if (next.length > 20) next.pop();
			return next;
		});
	}, []);

	const runExample = (value: number) => {
		const text = String(value);
		setInputValue(text);
		factorizeRaw(text);
	};

	const loadFromHistory = (value: number) => {
		const text = String(value);
		setInputValue(text);
		factorizeRaw(text);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};

	const isPrime = result !== null && result.factors.length === 1 && result.factors[0][1] === 1;
	const isPerfectPower =
		result !== null &&
		result.factors.every(([, exp]) => exp === result.factors[0][1]) &&
		result.factors[0][1] > 1;
	const totalFactors = result ? result.factors.reduce((sum, [, exp]) => sum + exp, 0) : 0;
	const distinctPrimes = result ? result.factors.length : 0;

	return (
		<div className="tool-page tool-prime">
			<header className="tool-header">
				<h1>Prime Factorization</h1>
				<span>Разложение целого числа на простые множители методом Trial Division</span>
			</header>

			<main className="content">
				<div className="input-card">
					<label className="section-label" htmlFor="numInput">
						Введите число N
					</label>
					<div className="input-row">
						<input
							type="number"
							id="numInput"
							placeholder="Например, 360"
							min={2}
							max={999999999999}
							aria-describedby="errorMsg"
							value={inputValue}
							onChange={event => setInputValue(event.currentTarget.value)}
							onKeyDown={event => {
								if (event.key === 'Enter') factorizeRaw(inputValue);
							}}
						/>
						<button type="button" className="run-btn" id="factorizeBtn" onClick={() => factorizeRaw(inputValue)}>
							▶ Разложить
						</button>
					</div>
					<div className="error-msg" id="errorMsg" role="alert">
						{errorMsg}
					</div>
					<div className="example-row">
						{EXAMPLES.map(example => (
							<button
								key={example}
								type="button"
								className="secondary"
								data-example={String(example)}
								onClick={() => runExample(example)}
							>
								{example}
							</button>
						))}
					</div>
				</div>

				<div className="result-card" id="resultCard" hidden={result === null}>
					<div className="section-label">Разложение</div>

					<div className="factorization-display" id="factDisplay" role="status">
						{result &&
							result.factors.map(([base, exp], idx) => (
								<Fragment key={base}>
									{idx > 0 && <span className="factor-sep">×</span>}
									<span className="factor-base">{base}</span>
									{exp > 1 && <sup className="factor-exp">{exp}</sup>}
								</Fragment>
							))}
					</div>

					<div className="stats-row" id="statsRow">
						{result && (
							<>
								<div className="stat-item">
									<div className="stat-label">Простое число</div>
									<div className={`stat-value ${isPrime ? 'yes' : 'no'}`}>{isPrime ? 'да' : 'нет'}</div>
								</div>
								<div className="stat-item">
									<div className="stat-label">Разных простых множителей</div>
									<div className="stat-value">{distinctPrimes}</div>
								</div>
								<div className="stat-item">
									<div className="stat-label">Множителей с повторами</div>
									<div className="stat-value">{totalFactors}</div>
								</div>
								<div className="stat-item">
									<div className="stat-label">Все степени равны и &gt; 1</div>
									<div className={`stat-value ${isPerfectPower ? 'yes' : 'no'}`}>
										{isPerfectPower ? 'да' : 'нет'}
									</div>
								</div>
							</>
						)}
					</div>

					<hr className="divider" />

					<div className="section-label">Простые множители и число повторений</div>
					<div className="factor-chips" id="factorChips">
						{result &&
							result.factors.map(([base, exp]) => (
								<div key={base} className="factor-chip">
									<span className="fc-base">{base}</span>
									<span className="fc-count">× {exp}</span>
								</div>
							))}
					</div>

					<table id="operationCounts">
						<caption>Операции Trial Division</caption>
						<tbody>
							{result && (
								<>
									<tr><th scope="row">Кандидаты p</th><td>{result.counts.candidates}</td></tr>
									<tr><th scope="row">Проверки остатка %</th><td>{result.counts.modulo}</td></tr>
									<tr><th scope="row">Успешные деления</th><td>{result.counts.divisions}</td></tr>
								</>
							)}
						</tbody>
					</table>

					<table id="divisionSteps">
						<caption>Шаги: остаток r до и после проверки</caption>
						<thead>
							<tr>
								<th scope="col">Кандидат p</th>
								<th scope="col">Остаток r</th>
								<th scope="col">Проверки %</th>
								<th scope="col">Деления</th>
							</tr>
						</thead>
						<tbody>
							{result &&
								result.steps.map((step, idx) => (
									<tr key={`${step.from}-${step.to}-${idx}`}>
										<td>
											{step.residual
												? `${step.from} (в ответ)`
												: step.from === step.to
													? String(step.from)
													: `${step.from}…${step.to}`}
										</td>
										<td>
											{step.before} → {step.after}
										</td>
										<td>{step.modulo}</td>
										<td>{step.divisions}</td>
									</tr>
								))}
						</tbody>
					</table>

					<p className="count-note">
						Каждая проверка <code>n % p === 0</code> считается отдельно: одна в <code>if</code>, затем все в{' '}
						<code>while</code>, включая последнюю неудачную. Диапазон кандидатов объединяет проверки без делений.
						Строка «в ответ» добавляет оставшийся простой множитель без проверки % и без деления.
					</p>
				</div>

				<section className="result-card learning" aria-labelledby="costTitle">
					<h2 id="costTitle">Время и память Trial Division</h2>
					<p>
						<code>N</code> - исходное значение; <code>r</code> - оставшееся значение после делений; <code>f</code> -
						число разных простых множителей в ответе. Переменная <code>n</code> в коде хранит именно <code>r</code>.
						Кандидаты идут от 2, пока <code>p² ≤ r</code>.
					</p>
					<p>
						Если число составное, хотя бы один множитель не больше его квадратного корня. Поэтому после проверки
						всех допустимых кандидатов остаток <code>r &gt; 1</code> прост. Он не обязан превышать <code>√N</code>:
						у <code>12</code> после делений на 2 остаётся 3, а <code>3 &lt; √12</code>.
					</p>
					<p>
						<strong>Время:</strong> не больше <code>⌊√N⌋−1</code> кандидатов и <code>⌊log₂ N⌋</code> успешных
						делений. Повторы проверок при найденных множителях добавляют ещё <code>O(log N)</code> операций. Итого{' '}
						<code>O(√N)</code> арифметических операций в худшем случае. Простое <code>998244353</code> даёт{' '}
						<code>31595−2+1 = 31594</code> кандидата и столько же проверок %.
					</p>
					<p>
						Деления уменьшают <code>r</code> и границу цикла. Для <code>360</code>: <code>360 → 45 → 5</code>.
						Проверяются только 2 и 3. Для 2 нужны <code>1+4 = 5</code> проверок %, для 3 ещё <code>1+3 = 4</code>:
						всего 9 проверок и 5 делений. Остаток 5 добавляется в ответ.
					</p>
					<p>
						<strong>Дополнительная память алгоритма:</strong> <code>O(1)</code> скалярных переменных, без входа и
						ответа. <strong>Ответ:</strong> <code>O(f)</code> пар «простой множитель, степень». Таблица шагов
						страницы хранит ещё <code>O(f)</code> строк: соседние неудачные кандидаты объединены. История хранит до
						20 отдельных результатов; её память равна сумме размеров этих ответов.
					</p>
					<p>
						<strong>Значение и длина входа:</strong> <code>N</code> здесь число, а не число цифр. При{' '}
						<code>b = ⌊log₂ N⌋+1</code> бит оценка <code>O(√N)</code> равна <code>O(2^(b/2))</code>, то есть
						экспоненциальна по длине записи. Страница принимает числа до <code>999999999999</code>, ниже предела
						точных целых JavaScript <code>2⁵³−1</code>. Здесь считаем арифметику за <code>O(1)</code>; для
						произвольно больших целых нужно учитывать размер чисел.
					</p>
					<details>
						<summary>Другие варианты перебора</summary>
						<p>
							<strong>Только нечётные кандидаты:</strong> сначала убрать множитель 2, затем проверять 3, 5, 7 и
							далее. Для простого <code>998244353</code> это 1 проверяемый кандидат 2 и 15797 нечётных кандидатов,
							всего 15798 вместо 31594. Худший случай остаётся <code>O(√N)</code>, дополнительное скалярное
							состояние - <code>O(1)</code>.
						</p>
						<p>
							<strong>Таблица простых:</strong> для многих запросов можно заранее построить простые до{' '}
							<code>M = ⌊√Nmax⌋</code> методом Sieve of Eratosthenes за <code>O(M log log M)</code> времени и{' '}
							<code>O(M)</code> памяти. Один запрос перебирает до <code>π(√N)</code> кандидатов, где{' '}
							<code>π(x)</code> - число простых до <code>x</code>, плюс повторные деления. Подготовка и хранение
							таблицы оплачиваются отдельно.
						</p>
					</details>
				</section>

				<div className="result-card" id="historyCard" hidden={history.length === 0}>
					<div className="history-head">
						<div className="section-label">История</div>
						<button
							type="button"
							className="secondary history-clear"
							id="clearHistoryBtn"
							onClick={() => setHistory([])}
						>
							Очистить
						</button>
					</div>
					<div className="history-list" id="historyList">
						{history.map(item => (
							<button
								key={item.n}
								type="button"
								className="history-item"
								onClick={() => loadFromHistory(item.n)}
							>
								<span className="h-num">{item.n.toLocaleString()}</span>
								<span className="h-expr">= {plainExpression(item.factors)}</span>
							</button>
						))}
					</div>
				</div>
			</main>
		</div>
	);
}
