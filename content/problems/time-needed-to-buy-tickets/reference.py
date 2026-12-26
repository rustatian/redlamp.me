class Solution:
    def timeRequiredToBuy(self, tickets: list[int], k: int) -> int:
        T = tickets[k]
        time = 0
        for i, t in enumerate(tickets):
            if i <= k:
                time += min(t, T)  # стоит не позже k: покупает и в круге T
            else:
                time += min(t, T - 1)  # стоит после k: круг T не успевает
        return time


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    tickets = Ints(args[0], 1, 100, 1, 100)
    Int(args[1], 0, len(tickets) - 1)
