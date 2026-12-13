"""Summarize actual JUnit CSV records. Uses Python's standard library only."""
from pathlib import Path
import csv
from collections import Counter

root = Path(__file__).resolve().parent
mapping = root / "TESTCASE_MAPPING.csv"
history = root / "target" / "excel-run-results.csv"
latest = {}
if history.exists():
    with history.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if row.get("Case ID"):
                latest[row["Case ID"]] = row
with mapping.open(encoding="utf-8-sig", newline="") as f:
    cases = list(csv.DictReader(f))
output = root / "target" / "excel-latest-results.csv"
output.parent.mkdir(exist_ok=True)
counts = Counter()
with output.open("w", encoding="utf-8-sig", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["ID Excel", "Sheet", "Tên ca", "Lớp Java", "Hàm Java", "Kết quả mới nhất", "Run ID", "Phạm vi", "Chi tiết"])
    for case in cases:
        run = latest.get(case["ID Excel"])
        status = run["Result"] if run else "Chưa chạy" if case["Lớp Java"] else "Chưa tự động hóa"
        counts[status] += 1
        writer.writerow([case["ID Excel"], case["Sheet"], case["Tên ca"], case["Lớp Java"], case["Hàm Java"],
            status, run["Run ID"] if run else "", case["Phạm vi"], run["Detail"] if run else ""])
print("Latest actual result per case; records may come from different runs:")
for status, count in sorted(counts.items()):
    print(f"{status}: {count}")
print(output)
