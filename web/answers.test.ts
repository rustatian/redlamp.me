import { expect, it } from 'vitest';
import { checkGardenerMars, parsePy, reprPy, same } from '../shared/answers';
import type { TestSpec } from '../shared/leetcode';
import cases from '../shared/answers.cases.json';

// The Go copy of shared/answers.ts reads the same cases (backend/internal/answers), so the two copies stay equal.
// A one-time script wrote the file. The values of the first list are the results of Python ast.literal_eval and repr.
it.each(cases.parse)('parses $name', ({ text, value }) => {
	expect(parsePy(text)).toEqual(value);
});

it.each(cases.roundTrip)('parses and prints $name', ({ text, repr }) => {
	expect(reprPy(parsePy(text))).toBe(repr);
});

it.each(cases.parseErrors)('does not parse $name', ({ text }) => {
	expect(() => parsePy(text)).toThrow(SyntaxError);
});

it.each(cases.print)('prints $name', ({ value, text }) => {
	expect(reprPy(value)).toBe(text);
});

it('does not print a value without a Python literal', () => {
	expect(() => reprPy(undefined)).toThrow(TypeError);
});

it.each(cases.compare)('compares $name', ({ spec, expected, output, equal }) => {
	expect(same(spec as TestSpec, expected, output)).toBe(equal);
});

const sample1In = '2\n2 2\n1 2\n2 1\n2 2\n1 2\n2 2\n';
const sample1Want = 'YES\n1 1\n1 1\nNO\n';
const sample2In = '1\n3 3\n2 7 6\n8 5 1\n4 3 9\n';
const sample2Want = 'YES\n2 1\n3 3\n';
const rectZeroIn = '1\n2 3\n0 0 0\n0 0 0\n';
const rectZeroWant = 'YES\n1 1\n1 1\n';
const rect1x3ZeroIn = '1\n1 3\n0 0 0\n';
const rectNonZeroIn = '1\n2 3\n0 0 0\n0 1 0\n';
const bigIntIn = '1\n2 2\n9000000000000000000 9000000000000000001\n9000000000000000001 9000000000000000000\n';
const bigIntUnstableIn = '1\n2 2\n9000000000000000000 9000000000000000002\n9000000000000000001 9000000000000000000\n';

it.each([
	{ name: 'exact sample 1', input: sample1In, want: sample1Want, got: sample1Want, ok: true },
	{ name: 'alternate self-swap on stable grid', input: sample1In, want: sample1Want, got: 'YES\n2 2\n2 2\nNO\n', ok: true },
	{ name: 'alternate swap of equal values', input: sample1In, want: sample1Want, got: 'YES\n1 2\n2 1\nNO\n', ok: true },
	{ name: 'sample 2 reversed pair order', input: sample2In, want: sample2Want, got: 'YES\n3 3\n2 1\n', ok: true },
	{ name: 'sample 2 wrong swap', input: sample2In, want: sample2Want, got: 'YES\n1 1\n2 2\n', ok: false },
	{ name: 'self-swap on unstable grid rejected', input: sample2In, want: sample2Want, got: 'YES\n1 1\n1 1\n', ok: false },
	{ name: 'false YES when official is NO', input: sample1In, want: sample1Want, got: 'YES\n1 1\n1 1\nYES\n1 1\n1 1\n', ok: false },
	{ name: 'false NO when official is YES', input: sample2In, want: sample2Want, got: 'NO\n', ok: false },
	{ name: 'lowercase yes rejected', input: sample2In, want: sample2Want, got: 'yes\n2 1\n3 3\n', ok: false },
	{ name: 'lowercase no rejected', input: rectNonZeroIn, want: 'NO\n', got: 'no\n', ok: false },
	{ name: 'out of bounds zero row', input: sample2In, want: sample2Want, got: 'YES\n0 1\n3 3\n', ok: false },
	{ name: 'out of bounds high column', input: sample2In, want: sample2Want, got: 'YES\n2 1\n3 4\n', ok: false },
	{ name: 'out of bounds 2 2 on 1x3 zero grid', input: rect1x3ZeroIn, want: rectZeroWant, got: 'YES\n2 2\n2 2\n', ok: false },
	{ name: 'in bounds 1 1 on 1x3 zero grid', input: rect1x3ZeroIn, want: rectZeroWant, got: 'YES\n1 1\n1 1\n', ok: true },
	{ name: 'all-zero non-square grid accepts any swap', input: rectZeroIn, want: rectZeroWant, got: 'YES\n1 1\n2 3\n', ok: true },
	{ name: 'non-square non-zero grid accepts NO', input: rectNonZeroIn, want: 'NO\n', got: 'NO\n', ok: true },
	{ name: 'non-square non-zero grid rejects YES', input: rectNonZeroIn, want: 'NO\n', got: 'YES\n1 1\n1 1\n', ok: false },
	{ name: 'truncated output rejected', input: sample1In, want: sample1Want, got: 'YES\n1 1\n1 1\n', ok: false },
	{ name: 'trailing token in output rejected', input: sample2In, want: sample2Want, got: 'YES\n2 1\n3 3\nextra\n', ok: false },
	{ name: 'trailing token in input rejected', input: `${sample2In} 0\n`, want: sample2Want, got: sample2Want, ok: false },
	{ name: 'trailing token in want rejected', input: sample2In, want: `${sample2Want} extra\n`, got: sample2Want, ok: false },
	{ name: 'missing coordinates rejected', input: sample2In, want: sample2Want, got: 'YES\n2 1\n', ok: false },
	{ name: 'zero q rejected', input: '0\n', want: '', got: '', ok: false },
	{ name: 'negative q rejected', input: '-1\n', want: '', got: '', ok: false },
	{ name: 'zero h rejected', input: '1\n0 2\n', want: 'NO\n', got: 'NO\n', ok: false },
	{ name: 'zero w rejected', input: '1\n2 0\n', want: 'NO\n', got: 'NO\n', ok: false },
	{ name: 'same-row swap accepted', input: '1\n2 2\n2 1\n2 1\n', want: 'YES\n1 1\n1 2\n', got: 'YES\n1 1\n1 2\n', ok: true },
	{ name: 'same-column swap accepted', input: '1\n2 2\n2 2\n1 1\n', want: 'YES\n1 1\n2 1\n', got: 'YES\n1 1\n2 1\n', ok: true },
	{ name: 'negative row coordinate rejected', input: sample2In, want: sample2Want, got: 'YES\n-1 1\n3 3\n', ok: false },
	{ name: 'negative column coordinate rejected', input: sample2In, want: sample2Want, got: 'YES\n2 -1\n3 3\n', ok: false },
	{ name: 'malformed empty want rejected', input: sample2In, want: '', got: sample2Want, ok: false },
	{ name: 'malformed MAYBE want rejected', input: sample2In, want: 'MAYBE\n', got: 'MAYBE\n', ok: false },
	{ name: 'truncated YES want rejected', input: sample2In, want: 'YES\n1 1\n', got: sample2Want, ok: false },
	{ name: 'huge dimensions without tokens rejected', input: '1\n1000000000 1000000000\n0\n', want: 'NO\n', got: 'NO\n', ok: false },
	{ name: 'bigint sums equal accepted', input: bigIntIn, want: 'YES\n1 1\n1 1\n', got: 'YES\n2 2\n2 2\n', ok: true },
	{ name: 'bigint sums unequal rejected', input: bigIntUnstableIn, want: 'YES\n1 1\n1 1\n', got: 'YES\n1 1\n1 1\n', ok: false },
	{ name: 'int64 overflow cell rejected', input: '1\n1 1\n9223372036854775808\n', want: 'YES\n1 1\n1 1\n', got: 'YES\n1 1\n1 1\n', ok: false },
	{ name: 'float coordinate rejected', input: sample2In, want: sample2Want, got: 'YES\n2.0 1\n3 3\n', ok: false },
])('checks Gardener Mars: $name', ({ input, want, got, ok }) => {
	expect(checkGardenerMars(input, want, got)).toBe(ok);
});
