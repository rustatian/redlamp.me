class Solution:
    def canCompleteCircuit(self, gas: list[int], cost: list[int]) -> int:
        total = 0
        tank = 0
        start = 0
        for i in range(len(gas)):
            diff = gas[i] - cost[i]
            total += diff
            tank += diff
            if tank < 0:
                start = i + 1
                tank = 0
        return start if total >= 0 else -1


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    gas = Ints(args[0], 1, 100_000, 0, 10_000)
    cost = Ints(args[1], 1, 100_000, 0, 10_000)
    Need(len(gas) == len(cost))
    n = len(gas)
    prefix = [0] * (n + 1)
    for i in range(n):
        prefix[i + 1] = prefix[i] + gas[i] - cost[i]
    total = prefix[n]
    if total < 0:
        return
    # Verify that only one start station completes the circuit.
    suf_min = [0] * (n + 1)
    suf_min[n] = prefix[n]
    for i in range(n - 1, -1, -1):
        suf_min[i] = min(suf_min[i + 1], prefix[i])
    pref_min = 0
    found = False
    for s in range(n):
        pref_min = min(pref_min, prefix[s])
        if suf_min[s + 1] < prefix[s] or pref_min + total < prefix[s]:
            continue
        Need(not found)
        found = True
    Need(found)
