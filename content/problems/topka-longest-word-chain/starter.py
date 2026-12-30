import sys


def main() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    # TODO: вставь слова в Trie, найди достижимые узлы с end[u] == 1 и восстанови лучшее слово.


if __name__ == "__main__":
    main()
