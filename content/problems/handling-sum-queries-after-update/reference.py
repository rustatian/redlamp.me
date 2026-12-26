class Solution:
    def handleQuery(self, nums1: list[int], nums2: list[int], queries: list[list[int]]) -> list[int]:
        n = len(nums1)
        size, height = 1, 0
        while size < n:
            size <<= 1
            height += 1
        ones = [0] * (2 * size)
        seg_len = [0] * (2 * size)
        flip = [0] * (2 * size)
        for i in range(n):
            ones[size + i] = nums1[i]
            seg_len[size + i] = 1
        for i in range(size - 1, 0, -1):
            ones[i] = ones[2 * i] + ones[2 * i + 1]
            seg_len[i] = seg_len[2 * i] + seg_len[2 * i + 1]

        def apply(node: int) -> None:
            ones[node] = seg_len[node] - ones[node]
            if node < size:
                flip[node] ^= 1

        def push(node: int) -> None:
            for shift in range(height, 0, -1):
                p = node >> shift
                if flip[p]:
                    apply(2 * p)
                    apply(2 * p + 1)
                    flip[p] = 0

        def pull(node: int) -> None:
            node >>= 1
            while node > 0:
                val = ones[2 * node] + ones[2 * node + 1]
                ones[node] = seg_len[node] - val if flip[node] else val
                node >>= 1

        sum2 = sum(nums2)
        ans = []
        for q in queries:
            tp = q[0]
            if tp == 1:
                l0, r0 = q[1] + size, q[2] + 1 + size
                push(l0)
                push(r0 - 1)
                lc, rc = l0, r0
                while lc < rc:
                    if lc & 1:
                        apply(lc)
                        lc += 1
                    if rc & 1:
                        rc -= 1
                        apply(rc)
                    lc >>= 1
                    rc >>= 1
                pull(l0)
                pull(r0 - 1)
            elif tp == 2:
                sum2 += ones[1] * q[1]
            else:
                ans.append(sum2)
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 3)
    nums1 = Ints(args[0], 1, 100_000, 0, 1)
    n = len(nums1)
    Ints(args[1], n, n, 0, 1_000_000_000)
    raw_queries = args[2]
    Need(isinstance(raw_queries, (list, tuple)) and 1 <= len(raw_queries) <= 100_000)
    for item in raw_queries:
        Need(isinstance(item, (list, tuple)) and len(item) == 3)
        tp = Int(item[0], 1, 3)
        if tp == 1:
            lo = Int(item[1], 0, n - 1)
            Int(item[2], lo, n - 1)
        elif tp == 2:
            Int(item[1], 0, 1_000_000)
            Int(item[2], 0, 0)
        else:
            Int(item[1], 0, 0)
            Int(item[2], 0, 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[0],[1000000000],[[1,0,0],[2,1000000,0],[3,0,0]]]",
        "[[1,1,1,1],[1,2,3,4],[[1,0,3],[2,5,0],[3,0,0],[1,1,2],[2,10,0],[3,0,0]]]",
        "[[0,1,0,1,0],[10,20,30,40,50],[[1,0,2],[1,2,4],[2,3,0],[3,0,0]]]",
        "[[1,0],[5,5],[[1,0,1],[1,0,1],[2,7,0],[3,0,0]]]",
    ]
    for n, q in ((12, 25), (50, 100), (250, 300), (1000, 1000), (2500, 2000), (4000, 3000)):
        n1 = List(random, n, 0, 1)
        n2 = List(random, n, 0, 1_000_000)
        queries: list[list[int]] = []
        for i in range(q):
            if i == q - 1:
                queries.append([3, 0, 0])
                continue
            kind = Between(random, 0, 2)
            if kind == 0:
                left = Between(random, 0, n - 1)
                right = Between(random, left, n - 1)
                queries.append([1, left, right])
            elif kind == 1:
                queries.append([2, Between(random, 0, 1000), 0])
            else:
                queries.append([3, 0, 0])
        out.append(Call(n1, n2, queries))
    return out
