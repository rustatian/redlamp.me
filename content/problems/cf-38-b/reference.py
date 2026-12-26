import sys


def parse_pos(pos):
    col = ord(pos[0]) - ord("a")
    row = int(pos[1]) - 1
    return row, col


def main():
    r_str, k_str = sys.stdin.read().split()
    r_row, r_col = parse_pos(r_str)
    k_row, k_col = parse_pos(k_str)

    # Squares outside rook row and column: 64 - 15 = 49
    forbidden = {(k_row, k_col)}
    moves = [(-2, -1), (-2, 1), (-1, -2), (-1, 2), (1, -2), (1, 2), (2, -1), (2, 1)]

    for base_row, base_col in ((r_row, r_col), (k_row, k_col)):
        for d_row, d_col in moves:
            nr = base_row + d_row
            nc = base_col + d_col
            if 0 <= nr < 8 and 0 <= nc < 8:
                if nr != r_row and nc != r_col:
                    forbidden.add((nr, nc))

    print(49 - len(forbidden))


if __name__ == "__main__":
    main()
