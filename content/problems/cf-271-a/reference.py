def next_year(year):
    for pos in range(3, -1, -1):
        prefix = year[:pos]
        if len(set(prefix)) != pos:
            continue

        for value in range(int(year[pos]) + 1, 10):
            digit = str(value)
            if digit in prefix:
                continue

            answer = prefix + digit
            for extra in "0123456789":
                if len(answer) == 4:
                    break
                if extra not in answer:
                    answer += extra
            return answer


print(next_year(str(int(input()))))
