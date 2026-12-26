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
