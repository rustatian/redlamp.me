class Solution:
    def minWindow(self, s: str, t: str) -> str:
        need = {}
        for c in t:
            need[c] = need.get(c, 0) + 1
        missing = len(t)  # сколько букв t ещё не хватает окну
        l = 0
        best_len, best_l = len(s) + 1, 0
        for r in range(len(s)):
            c = s[r]
            if need.get(c, 0) > 0:
                missing -= 1
            need[c] = need.get(c, 0) - 1
            while missing == 0:  # окно хорошее: записать длину и сжать слева
                if r - l + 1 < best_len:
                    best_len, best_l = r - l + 1, l
                need[s[l]] += 1
                if need[s[l]] > 0:
                    missing += 1
                l += 1
        return s[best_l:best_l + best_len] if best_len <= len(s) else ""


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    s = Str(args[0], r"^[A-Za-z]+$")
    t = Str(args[1], r"^[A-Za-z]+$")
    Need(len(s) <= 100_000 and len(t) <= 100_000)
    # Verify that the shortest valid window text is unique.
    need = [0] * 128
    for ch in t:
        need[ord(ch)] += 1
    missing = len(t)
    left = 0
    start = 0
    length = 0
    count = 0
    for right, ch in enumerate(s):
        code = ord(ch)
        if need[code] > 0:
            missing -= 1
        need[code] -= 1
        while missing == 0:
            size = right - left + 1
            if length == 0 or size < length:
                start, length, count = left, size, 1
            elif size == length and s[left : right + 1] != s[start : start + length]:
                count += 1
            lcode = ord(s[left])
            need[lcode] += 1
            if need[lcode] > 0:
                missing += 1
            left += 1
    Need(count <= 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Permutation, RandomText

    random = Mulberry32(seed)

    def shortest_window_count(s: str, t: str) -> int:
        need = [0] * 128
        for ch in t:
            need[ord(ch)] += 1
        missing = len(t)
        left = 0
        start = 0
        length = 0
        count = 0
        for right, ch in enumerate(s):
            code = ord(ch)
            if need[code] > 0:
                missing -= 1
            need[code] -= 1
            while missing == 0:
                size = right - left + 1
                if length == 0 or size < length:
                    start, length, count = left, size, 1
                elif size == length and s[left : right + 1] != s[start : start + length]:
                    count += 1
                lcode = ord(s[left])
                need[lcode] += 1
                if need[lcode] > 0:
                    missing += 1
                left += 1
        return count

    # Repeat draws until the shortest valid window text is unique.
    def medium() -> list[object]:
        while True:
            alphabet = "abcdef"[: Between(random, 3, 6)]
            chars = list(RandomText(random, Between(random, 50, 2000), alphabet))
            chars[Between(random, 0, len(chars) - 1)] = "Z"
            s = "".join(chars)
            t = "Z" + RandomText(random, Between(random, 0, 4), alphabet)
            if shortest_window_count(s, t) == 1:
                return [s, t]

    # Place A, B, and C once each in a block of 10 letters.
    abc = list(RandomText(random, 100_000, "abcdefghijklmnopqrstuvwxyz"))
    at = Between(random, 0, 100_000 - 10)
    for i, place in enumerate(Permutation(random, 10)[:3]):
        abc[at + place - 1] = "ABC"[i]
    # Place two z letters once in a string of letters a through y.
    zz = list(RandomText(random, 100_000, "abcdefghijklmnopqrstuvwxy"))
    at = Between(random, 0, 100_000 - 2)
    zz[at] = "z"
    zz[at + 1] = "z"
    all_chars = RandomText(random, 100_000, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
    shuffled = "".join(all_chars[j - 1] for j in Permutation(random, 100_000))
    cases: list[list[object]] = [
        ["a", "b"],
        ["ab", "ba"],
        ["aa", "aa"],
        ["ABC", "abc"],
    ]
    for _ in range(4):
        cases.append(medium())
    cases.extend([
        ["".join(abc), "CAB"],
        ["a" * 50_000 + "b" + "c" * (50_000 - 1), "aab"],
        [all_chars, shuffled],
        ["".join(zz), "zz"],
    ])
    return Calls(cases)
