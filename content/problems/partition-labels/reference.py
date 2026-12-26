class Solution:
    def partitionLabels(self, s: str) -> list[int]:
        last = {ch: i for i, ch in enumerate(s)}
        parts = []
        start = 0
        end = 0
        for i, ch in enumerate(s):
            if last[ch] > end:
                end = last[ch]
            if i == end:
                parts.append(end - start + 1)
                start = i + 1
        return parts


def validate(raw_input: str) -> None:
    from constraints import Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    Str(args[0], r"[a-z]{1,500}")
