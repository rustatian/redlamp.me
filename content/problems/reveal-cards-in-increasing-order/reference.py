from collections import deque


class Solution:
    def deckRevealedIncreasing(self, deck: list[int]) -> list[int]:
        d = deque()
        for card in sorted(deck, reverse=True):
            if d:
                d.appendleft(d.pop())  # нижняя карта возвращается наверх
            d.appendleft(card)  # открытая карта возвращается наверх
        return list(d)


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    deck = Ints(args[0], 1, 1_000, 1, 1_000_000)
    Need(len(set(deck)) == len(deck))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32, Permutation

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1]],
        [[1_000_000]],
        [[1, 1_000_000]],
        [[1_000_000, 1]],
        [[1, 2, 3, 4]],
        [[17, 13, 11, 2, 3, 5, 7]],
    ]
    for _ in range(4):
        cases.append([Distinct(random, Between(random, 2, 60), 1, Between(random, 60, 1_000_000))])
    cases.extend([
        [Distinct(random, 1000, 1, 1_000_000)],
        [Permutation(random, 1000)],
    ])
    return Calls(cases)
