def solve(s):
    small = [
        "zero", "one", "two", "three", "four",
        "five", "six", "seven", "eight", "nine",
        "ten", "eleven", "twelve", "thirteen", "fourteen",
        "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
    ]
    tens = [
        "", "", "twenty", "thirty", "forty",
        "fifty", "sixty", "seventy", "eighty", "ninety",
    ]
    if s < 20:
        return small[s]
    d = s // 10
    r = s % 10
    if r == 0:
        return tens[d]
    return tens[d] + "-" + small[r]


s = int(input())
print(solve(s))
