class Solution:
    def longestPath(self, parent: list[int], s: str) -> int:
        n = len(parent)
        degree = [0] * n
        neighbor_sum = [0] * n
        for v in range(1, n):
            p = parent[v]
            if s[v] != s[p]:
                degree[v] += 1
                degree[p] += 1
                neighbor_sum[v] += p
                neighbor_sum[p] += v

        leaves = [v for v in range(n) if degree[v] <= 1]
        layers = 0
        while leaves:
            next_leaves = []
            width = 1
            for v in leaves:
                if degree[v] == 0:
                    continue
                width = 2
                u = neighbor_sum[v]
                degree[v] = 0
                degree[u] -= 1
                neighbor_sum[u] -= v
                if degree[u] == 1:
                    next_leaves.append(u)
            if not next_leaves:
                return 2 * layers + width
            leaves = next_leaves
            layers += 1


def validate(raw_input: str) -> None:
    from constraints import CheckParentTree, Ints, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 2)
    parents = Ints(args[0], 1, 100_000, -1, 99_999)
    n = len(parents)
    s = Str(args[1], r"[a-z]+")
    Need(len(s) == n)
    CheckParentTree(parents, 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def parents_of(parent: list[int], label: list[int]) -> list[int]:
        parents = [0] * len(parent)
        for v, p in enumerate(parent):
            parents[label[v]] = -1 if p == -1 else label[p]
        return parents

    def make_input(parent: list[int], letter_fn) -> list[object]:
        label = labels(len(parent), 0, True)
        chars = [""] * len(parent)
        for v in range(len(parent)):
            chars[label[v]] = letter_fn(v)
        return [parents_of(parent, label), "".join(chars)]

    def any_of(alphabet: str):
        return lambda _v: RandomText(random, 1, alphabet)

    def alternate(v: int) -> str:
        return "ab"[v % 2]

    return Calls([
        [[-1], RandomText(random, 1, "abcdefghijklmnopqrstuvwxyz")],
        make_input(path_shape(10), lambda _v: "q"),
        make_input(path_shape(10), alternate),
        make_input(star_shape(10), lambda v: "zab"[min(v, 1) * Between(random, 1, 2)]),
        make_input(random_shape(10), any_of("ab")),
        *(
            make_input(random_shape(Between(random, 100, 5000)), any_of(alphabet))
            for alphabet in ("ab", "ab", "abc", "abc")
        ),
        make_input(path_shape(100000), alternate),
        make_input(random_shape(100000), any_of("ab")),
        make_input(chain_with_leaves(100000), any_of("abcdefghijklmnopqrstuvwxyz")),
    ])
