def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    a = r.Word(r"^[01]{1,100}$")
    b = r.Word(r"^[01]{1,100}$")
    r.End()
    Need(len(a) == len(b))


if __name__ == "__main__":
    a = input()
    b = input()
    answer = []
    for i in range(len(a)):
        digit = int(a[i]) ^ int(b[i])
        answer.append(str(digit))
    print("".join(answer))
