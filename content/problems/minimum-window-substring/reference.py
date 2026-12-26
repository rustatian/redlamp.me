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
