def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    a = r.Word(r"^[01]{1,100}$")
    b = r.Word(r"^[01]{1,100}$")
    r.End()
    Need(len(a) == len(b))


def generate_hidden(seed: int) -> list[str]:
    from gen import Mulberry32, RandomText

    random = Mulberry32(seed)
    zeros = "0" * 100
    ones = "1" * 100
    inputs = [
        "0\n0\n",
        "0\n1\n",
        "1\n0\n",
        "1\n1\n",
        "00001\n00000\n",
        f"{ones}\n{ones}\n",
        f"{zeros}\n{ones}\n",
    ]
    for n in (2, 7, 31, 65, 99, 100):
        inputs.append(f"{RandomText(random, n, '01')}\n{RandomText(random, n, '01')}\n")
    return inputs


if __name__ == "__main__":
    a = input()
    b = input()
    answer = []
    for i in range(len(a)):
        digit = int(a[i]) ^ int(b[i])
        answer.append(str(digit))
    print("".join(answer))
