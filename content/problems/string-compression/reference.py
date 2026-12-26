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
        Str(char, r"^[\x20-\x7e]$")
