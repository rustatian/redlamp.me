class Solution:
    def corpFlightBookings(self, bookings: list[list[int]], n: int) -> list[int]:
        d = [0] * (n + 1)
        for first, last, seats in bookings:
            d[first - 1] += seats  # плюс на рейсе first
            d[last] -= seats  # минус на рейсе last + 1
        answer = []
        s = 0
        for i in range(n):
            s += d[i]
            answer.append(s)  # s - число мест на рейсе i + 1
        return answer


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    bookings = args[0]
    Need(isinstance(bookings, (list, tuple)) and 1 <= len(bookings) <= 20_000)
    n = Int(args[1], 1, 20_000)
    for booking in bookings:
        Need(isinstance(booking, (list, tuple)) and len(booking) == 3)
        first = Int(booking[0], 1, n)
        Int(booking[1], first, n)
        Int(booking[2], 1, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def bookings(count: int, n: int, length: int, seats: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(count):
            first, last = segment(n, length)
            out.append([first, last, Between(random, 1, seats)])
        return out

    def make_medium(_: int) -> list[object]:
        n = Between(random, 1, 60)
        return [bookings(Between(random, 1, 60), n, n, 10_000), n]

    # A direct loop over each booking performs 4 * 10^8 additions on the first largest input.
    cases: list[list[object]] = [
        [[[1, 1, 1]], 1],
        [[[1, 1, 10_000]], 1],
        [[[1, 20_000, 10_000]], 20_000],
        [[[20_000, 20_000, 1]], 20_000],
        *From(4, make_medium),
        [[[1, 20_000, 10_000] for _ in range(20_000)], 20_000],
        [bookings(20_000, 20_000, 20_000, 10_000), 20_000],
        [bookings(20_000, 20_000, 1, 10_000), 20_000],
    ]
    return Calls(cases)
