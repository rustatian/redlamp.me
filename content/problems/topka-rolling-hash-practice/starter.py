M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


def build_double_hash(s: str):
    # TODO: верни (h1, h2, p1, p2) длины n + 1 для двойного Rolling Hash.
    pass


def sub_hash(h1, h2, p1, p2, l: int, r: int) -> int:
    # TODO: верни упакованный двойной хеш полуинтервала [l, r).
    pass


class Solution:
    def compareSubstrings(self, s: str, queries: list[list[int]]) -> list[bool]:
        h1, h2, p1, p2 = build_double_hash(s)
        ans: list[bool] = []
        for l1, r1, l2, r2 in queries:
            if r1 - l1 != r2 - l2:
                ans.append(False)
            else:
                ans.append(
                    sub_hash(h1, h2, p1, p2, l1, r1 + 1)
                    == sub_hash(h1, h2, p1, p2, l2, r2 + 1)
                )
        return ans
