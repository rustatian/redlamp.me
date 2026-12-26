def read_minutes():
    hours, minutes = input().split(":")
    return int(hours) * 60 + int(minutes)


now = read_minutes()
sleep = read_minutes()
bed = (now - sleep) % (24 * 60)
print(f"{bed // 60:02d}:{bed % 60:02d}")
