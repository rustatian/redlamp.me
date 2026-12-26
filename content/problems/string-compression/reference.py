class Solution:
    def compress(self, chars: list[str]) -> int:
        n = len(chars)
        read = write = 0
        while read < n:
            start = read
            while read < n and chars[read] == chars[start]:
                read += 1
            count = read - start
            chars[write] = chars[start]  # write ≤ start: эту ячейку read уже прошёл
            write += 1
            if count > 1:
                power = 1
                while power * 10 <= count:  # наибольшая степень 10, не больше count
                    power *= 10
                while power > 0:
                    chars[write] = str(count // power % 10)  # цифры слева направо
                    write += 1
                    power //= 10
        return write


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    chars = args[0]
    Need(isinstance(chars, (list, tuple)) and 1 <= len(chars) <= 2000)
    for char in chars:
        Str(char, "".join(chr(c) for c in range(0x20, 0x7F)), 1, 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    printable = "".join(chr(c) for c in range(32, 127))

    # Build groups of one random character with random lengths up to most.
    def make_input(n: int, chars: str, most: int) -> list[object]:
        out: list[str] = []
        while len(out) < n:
            size = min(Between(random, 1, most), n - len(out))
            ch = chars[Between(random, 0, len(chars) - 1)]
            out.extend([ch] * size)
        return [out]

    cases: list[list[object]] = [
        [["a"]],
        [["a", "a"]],
        [["a"] * 10],
        [["a", "b", "c"]],
        [["1", "1", "1"]],
        [["'", "'", "\\"]],
        [["a", "A", "a"]],
        [[" "] * 100],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 1, 60), "aAb1 '", 12))
    cases.append([["z"] * 2000])
    cases.append(make_input(2000, printable, 150))
    return Calls(cases)
