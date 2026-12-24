"""Daily download counts for stats.html. stdin: GitHub releases, one JSON object per line.

downloads.json: versions = [version, released, installs, updates], oldest first; days = [date, installs, updates].
Until 2026-09-27 the days come from history.json, which only counted updates and lost older versions after that date.
Check: python3 stats/snapshot.py --test
"""
import datetime, json, pathlib, re, sys

def count(data, releases, today):
    versions = {v[0]: list(v) for v in data["versions"]}
    for r in releases:
        if r["draft"]:
            continue
        for a in r["assets"]:
            m = re.fullmatch(r"MindReader-(\d+\.\d+\.\d+)\.(dmg|zip)", a["name"])
            if m:
                v = versions.setdefault(m[1], [m[1], a["created_at"][:10], 0, 0])
                i = 2 if m[2] == "dmg" else 3
                v[i] = max(v[i], a["download_count"])  # counts only grow, so a partial answer or a removed file cannot lower them
    rows = sorted(versions.values(), key=lambda v: [int(n) for n in v[0].split(".")])
    day = [today, sum(v[2] for v in rows), sum(v[3] for v in rows)]
    return {"versions": rows, "days": [d for d in data["days"] if d[0] != today] + [day]}

def test():
    file = lambda name, n: {"name": name, "download_count": n, "created_at": "2026-06-10T00:00:00Z"}
    one = [{"draft": False, "assets": [file("MindReader-0.1.9.dmg", 2), file("MindReader-0.1.9.zip", 3), file("MindReader-0.1.10.zip", 1), file("notes.txt", 9)]},
           {"draft": True, "assets": [file("MindReader-0.2.0.dmg", 7)]}]
    a = count({"versions": [], "days": []}, one, "2026-06-11")
    assert a == {"versions": [["0.1.9", "2026-06-10", 2, 3], ["0.1.10", "2026-06-10", 0, 1]], "days": [["2026-06-11", 2, 4]]}, a
    b = count(a, [{"draft": False, "assets": [file("MindReader-0.1.10.zip", 5)]}], "2026-06-12")
    assert b["days"] == [["2026-06-11", 2, 4], ["2026-06-12", 2, 8]], "a version missing from the answer keeps its count"
    assert count(b, one, "2026-06-12")["days"] == b["days"], "one row a day, and an older count lowers nothing"

if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
        sys.exit()
    path = pathlib.Path(__file__).with_name("downloads.json")
    data = json.loads(path.read_text()) if path.exists() else {"versions": [], "days": []}
    data = count(data, map(json.loads, sys.stdin), datetime.date.today().isoformat())
    rows = lambda key: ",\n".join(json.dumps(r) for r in data[key])
    path.write_text('{"versions": [\n%s\n],\n"days": [\n%s\n]}\n' % (rows("versions"), rows("days")))
