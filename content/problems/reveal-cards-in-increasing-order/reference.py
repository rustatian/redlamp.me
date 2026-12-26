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
