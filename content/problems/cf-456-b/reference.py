import sys


def main():
    s = sys.stdin.read().strip()
    rem = int(s[-2:]) % 4
    print(4 if rem == 0 else 0)


if __name__ == "__main__":
    main()
