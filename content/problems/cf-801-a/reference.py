s = input().strip()
ans = s.count("VK")
marked = s.replace("VK", "XX")
if "VV" in marked or "KK" in marked:
    ans += 1
print(ans)
