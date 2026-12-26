class Solution:
    def countStudents(self, students: list[int], sandwiches: list[int]) -> int:
        want = [0, 0]  # want[t]: сколько учеников в очереди хотят вид t
        for s in students:
            want[s] += 1
        for i, t in enumerate(sandwiches):
            if want[t] == 0:
                return len(sandwiches) - i  # бутерброд i никто не хочет
            want[t] -= 1
        return 0


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    students = Ints(args[0], 1, 100, 0, 1)
    Ints(args[1], len(students), len(students), 0, 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0], [0]],
        [[0], [1]],
        [[1], [1]],
        [[1], [0]],
        [[0, 1], [1, 0]],
        [[1, 1, 0, 0], [0, 1, 0, 1]],
        [[1, 0, 0, 0], [0, 0, 1, 1]],
        [[1, 1, 1, 0, 0, 1], [1, 0, 0, 0, 1, 1]],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, 0, 1), List(random, n, 0, 1)])
    cases.extend([
        [List(random, 100, 0, 1), List(random, 100, 0, 1)],
        [[1] * 100, [0] * 100],
    ])
    return Calls(cases)
