class Solution:
    def totalFruit(self, fruits: list[int]) -> int:
        a, b = -1, -1  # виды окна: b - вид последнего дерева, a - другой вид
        run = 0  # сколько деревьев вида b стоит подряд в конце окна
        size = 0  # длина окна
        best = 0
        for x in fruits:
            if x == b:
                run += 1
                size += 1
            elif x == a:
                a, b = b, a
                run = 1
                size += 1
            else:
                a, b = b, x
                size = run + 1  # окно начинается с серии вида b
                run = 1
            best = max(best, size)
        return best


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    fruits = Ints(args[0], 1, 100_000, 0, 99_999)
    Need(max(fruits) < len(fruits))
