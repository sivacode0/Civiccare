import os
import csv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MANIFEST_PATH = os.path.join(BASE_DIR, "ml_dataset", "manifest.csv")

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    lines = f.readlines()

print(f"Total raw lines in manifest.csv: {len(lines)}")

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    reader = csv.reader(f)
    rows = list(reader)

print(f"Total parsed CSV rows (including header): {len(rows)}")
header = rows[0]
data_rows = rows[1:]
print(f"Data rows count: {len(data_rows)}")

# Let's count by category in data_rows
cat_counts = {}
for r in data_rows:
    if r:
        c = r[1]
        cat_counts[c] = cat_counts.get(c, 0) + 1

print("Category counts in manifest:", cat_counts)
print("Sum of category counts:", sum(cat_counts.values()))
