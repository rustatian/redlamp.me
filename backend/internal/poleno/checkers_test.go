package poleno

import "testing"

func TestCheckGardenerMars(t *testing.T) {
	p := Problem{Slug: "ro26-1a", Checker: "ro26-1a"}
	const sample1In = "2\n2 2\n1 2\n2 1\n2 2\n1 2\n2 2\n"
	const sample1Want = "YES\n1 1\n1 1\nNO\n"
	const sample2In = "1\n3 3\n2 7 6\n8 5 1\n4 3 9\n"
	const sample2Want = "YES\n2 1\n3 3\n"
	const rectZeroIn = "1\n2 3\n0 0 0\n0 0 0\n"
	const rectZeroWant = "YES\n1 1\n1 1\n"
	const rectNonZeroIn = "1\n2 3\n1 1 1\n1 1 1\n"
	const sameRowIn = "1\n2 2\n2 1\n2 1\n"
	const sameRowWant = "YES\n1 1\n1 2\n"
	const sameColIn = "1\n2 2\n2 2\n1 1\n"
	const sameColWant = "YES\n1 1\n2 1\n"

	tests := []struct {
		name   string
		input  string
		want   string
		output string
		ok     bool
	}{
		{name: "exact sample 1", input: sample1In, want: sample1Want, output: sample1Want, ok: true},
		{name: "alternate self swap on stable grid", input: sample1In, want: sample1Want, output: "YES\n2 2\n2 2\nNO\n", ok: true},
		{name: "alternate swap of equal values", input: sample1In, want: sample1Want, output: "YES\n1 2\n2 1\nNO\n", ok: true},
		{name: "sample 2 reversed pair order", input: sample2In, want: sample2Want, output: "YES\n3 3\n2 1\n", ok: true},
		{name: "sample 2 wrong swap", input: sample2In, want: sample2Want, output: "YES\n1 1\n2 2\n", ok: false},
		{name: "self swap on unstable grid", input: sample2In, want: sample2Want, output: "YES\n1 1\n1 1\n", ok: false},
		{name: "same row swap", input: sameRowIn, want: sameRowWant, output: "YES\n1 1\n1 2\n", ok: true},
		{name: "same column swap", input: sameColIn, want: sameColWant, output: "YES\n1 1\n2 1\n", ok: true},
		{name: "false YES when official is NO", input: sample1In, want: sample1Want, output: "YES\n1 1\n1 1\nYES\n1 1\n1 1\n", ok: false},
		{name: "false NO when official is YES", input: sample2In, want: sample2Want, output: "NO\n", ok: false},
		{name: "lowercase yes rejected", input: sample2In, want: sample2Want, output: "yes\n2 1\n3 3\n", ok: false},
		{name: "non-square non-zero grid NO accepted", input: rectNonZeroIn, want: "NO\n", output: "NO\n", ok: true},
		{name: "non-square non-zero grid YES rejected for official NO", input: rectNonZeroIn, want: "NO\n", output: "YES\n1 1\n1 1\n", ok: false},
		{name: "non-square non-zero grid YES rejected for official YES", input: rectNonZeroIn, want: "YES\n1 1\n1 1\n", output: "YES\n1 1\n1 1\n", ok: false},
		{name: "negative row coordinate", input: sample2In, want: sample2Want, output: "YES\n-1 1\n3 3\n", ok: false},
		{name: "negative column coordinate", input: sample2In, want: sample2Want, output: "YES\n2 -1\n3 3\n", ok: false},
		{name: "out of bounds zero row", input: sample2In, want: sample2Want, output: "YES\n0 1\n3 3\n", ok: false},
		{name: "out of bounds zero column", input: sample2In, want: sample2Want, output: "YES\n2 0\n3 3\n", ok: false},
		{name: "out of bounds high row", input: sample2In, want: sample2Want, output: "YES\n4 1\n3 3\n", ok: false},
		{name: "out of bounds high column", input: sample2In, want: sample2Want, output: "YES\n2 1\n3 4\n", ok: false},
		{name: "non-integer coordinate", input: sample2In, want: sample2Want, output: "YES\n2 a\n3 3\n", ok: false},
		{name: "truncated output", input: sample1In, want: sample1Want, output: "YES\n1 1\n1 1\n", ok: false},
		{name: "trailing token rejected", input: sample2In, want: sample2Want, output: "YES\n2 1\n3 3\nextra\n", ok: false},
		{name: "rectangular all-zero grid accepts any swap", input: rectZeroIn, want: rectZeroWant, output: "YES\n1 1\n2 3\n", ok: true},
		{name: "missing coordinates", input: sample2In, want: sample2Want, output: "YES\n2 1\n", ok: false},
		{name: "malformed input q equals zero", input: "0\n", want: "", output: "", ok: false},
		{name: "malformed input q negative", input: "-1\n", want: "", output: "", ok: false},
		{name: "malformed input h equals zero", input: "1\n0 2\n", want: "NO\n", output: "NO\n", ok: false},
		{name: "malformed input w equals zero", input: "1\n2 0\n", want: "NO\n", output: "NO\n", ok: false},
		{name: "malformed input truncated grid", input: "1\n2 2\n1 2\n2\n", want: "NO\n", output: "NO\n", ok: false},
		{name: "malformed expected missing verdict", input: sample2In, want: "", output: "NO\n", ok: false},
		{name: "malformed expected missing coordinates", input: sample2In, want: "YES\n2 1\n", output: "YES\n2 1\n3 3\n", ok: false},
		{name: "malformed expected invalid verdict", input: sample2In, want: "MAYBE\n", output: "MAYBE\n", ok: false},
		{name: "malformed input trailing token", input: sample2In + "99\n", want: sample2Want, output: sample2Want, ok: false},
		{name: "malformed expected trailing token", input: sample2In, want: sample2Want + "extra\n", output: sample2Want, ok: false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := Check(p, tt.input, tt.want, tt.output); got != tt.ok {
				t.Errorf("Check() = %v, want %v", got, tt.ok)
			}
		})
	}
}

func TestCheckDefaultAndUnknown(t *testing.T) {
	if HasChecker("missing") {
		t.Error("HasChecker(missing) = true, want false")
	}
	if !HasChecker("ro26-1a") {
		t.Error("HasChecker(ro26-1a) = false, want true")
	}
	if Check(Problem{Checker: "missing"}, "1\n", "1\n", "1\n") {
		t.Error("unknown checker returned true, want false")
	}
	if !Check(Problem{}, "1\n", "1  2\n", "1\n2\n") {
		t.Error("default stdio checker rejected equivalent whitespace")
	}
	if !Check(Problem{IgnoreCase: true}, "1\n", "YES\n", "yes\n") {
		t.Error("IgnoreCase stdio checker rejected lowercase output")
	}
}
