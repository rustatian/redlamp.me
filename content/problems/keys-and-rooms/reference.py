class Solution:
    def canVisitAllRooms(self, rooms: list[list[int]]) -> bool:
        n = len(rooms)
        seen = [False] * n
        seen[0] = True
        stack = [0]
        visited = 1

        while stack:
            room = stack.pop()
            for key in rooms[room]:
                if not seen[key]:
                    seen[key] = True
                    visited += 1
                    stack.append(key)

        return visited == n


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    rooms = args[0]
    Need(isinstance(rooms, (list, tuple)) and 2 <= len(rooms) <= 1000)
    n = len(rooms)
    total_keys = 0
    for row in rooms:
        keys = Ints(row, 0, 1000, 0, n - 1)
        Need(len(set(keys)) == len(keys))
        total_keys += len(keys)
    Need(1 <= total_keys <= 3000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)

    # Long chain of 1000 rooms (reaches all 1000).
    chain_ok = [[i + 1] if i + 1 < 1000 else [] for i in range(1000)]

    # Long chain of 1000 rooms with last room unreachable and holding its own key.
    chain_fail = [[i + 1] if i + 1 < 999 else ([] if i == 998 else [999]) for i in range(1000)]

    # Star from room 0 with 999 keys.
    star_ok = [list(range(1, 1000))] + [[] for _ in range(999)]

    # Permuted reachable cycle + extra random keys up to 3000 total.
    perm = list(range(1, 1000))
    Shuffle(random, perm)
    order = [0] + perm
    big_ok: list[set[int]] = [set() for _ in range(1000)]
    for i in range(999):
        big_ok[order[i]].add(order[i + 1])
    total = 999
    while total < 2900:
        u = Between(random, 0, 999)
        v = Between(random, 0, 999)
        if v not in big_ok[u]:
            big_ok[u].add(v)
            total += 1
    big_ok_list = [sorted(s) for s in big_ok]

    # Two big cycles (0..499 and 500..999) -> unreachable second half.
    two_cycles: list[set[int]] = [set() for _ in range(1000)]
    for i in range(500):
        two_cycles[i].add((i + 1) % 500)
        two_cycles[500 + i].add(500 + (i + 1) % 500)
    extra = 0
    while extra < 1500:
        half = 0 if random() < 0.5 else 500
        u = half + Between(random, 0, 499)
        v = half + Between(random, 0, 499)
        if v not in two_cycles[u]:
            two_cycles[u].add(v)
            extra += 1
    two_cycles_list = [sorted(s) for s in two_cycles]

    def rand_case(n: int, edges: int, force_reachable: bool) -> list[list[int]]:
        adj: list[set[int]] = [set() for _ in range(n)]
        if force_reachable:
            nodes = list(range(1, n))
            Shuffle(random, nodes)
            seq = [0] + nodes
            for i in range(n - 1):
                adj[seq[i]].add(seq[i + 1])
            count = n - 1
        else:
            count = 0
        tries = 0
        while count < edges and tries < edges * 5:
            tries += 1
            u = Between(random, 0, n - 1)
            v = Between(random, 0, n - 1)
            if v not in adj[u]:
                adj[u].add(v)
                count += 1
        return [sorted(s) for s in adj]

    cases = [
        [[[1], [0]]],
        [[[], [0]]],
        [[[0, 1], [1], [2]]],
        [rand_case(15, 25, True)],
        [rand_case(20, 20, False)],
        [rand_case(80, 180, True)],
        [rand_case(100, 120, False)],
        [chain_ok],
        [chain_fail],
        [star_ok],
        [big_ok_list],
        [two_cycles_list],
    ]
    return Calls(cases)
