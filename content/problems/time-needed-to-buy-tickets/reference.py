class Solution:
    def timeRequiredToBuy(self, tickets: list[int], k: int) -> int:
        T = tickets[k]
        time = 0
        for i, t in enumerate(tickets):
            if i <= k:
                time += min(t, T)  # стоит не позже k: покупает и в круге T
            else:
                time += min(t, T - 1)  # стоит после k: круг T не успевает
        return time


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    tickets = Ints(args[0], 1, 100, 1, 100)
    Int(args[1], 0, len(tickets) - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 0],
        [[100], 0],
        [[1, 100], 0],
        [[100, 1], 1],
        [[2, 3, 2], 2],
        [[5, 1, 1, 1], 0],
        [[1] * 100, 99],
        [[100] * 100, 0],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, 1, Between(random, 1, 100)), Between(random, 0, n - 1)])
    cases.extend([
        [List(random, 100, 1, 100), Between(random, 0, 99)],
        [[100] * 100, 99],
    ])
    return Calls(cases)
