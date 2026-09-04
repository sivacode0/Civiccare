import os
import csv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "ml_dataset")
MANIFEST_PATH = os.path.join(DATASET_DIR, "manifest.csv")

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    reader = csv.reader(f)
    header = next(reader)
    for i, row in enumerate(reader):
        if not row: continue
        rel_path = row[0]
        # Normalize rel_path
        normalized_rel_path = os.path.normpath(rel_path)
        abs_path = os.path.join(DATASET_DIR, normalized_rel_path)
        
        # Check case-sensitive existence on Windows
        dir_name = os.path.dirname(abs_path)
        file_name = os.path.basename(abs_path)
        if not os.path.exists(dir_name):
            print(f"Row {i+2} Directory Missing: {dir_name}")
            continue
        
        files_in_dir = os.listdir(dir_name)
        if file_name not in files_in_dir:
            print(f"--- DISCREPANCY FOUND AT LINE {i+2} ---")
            print(f"Manifest path: {rel_path}")
            print(f"Normalized abs path: {abs_path}")
            print(f"Target filename: '{file_name}'")
            print(f"Category: {row[1]}")
            print(f"Source: {row[2]}")
            print(f"Dataset Name: {row[3]}")
            print(f"Image Hash: {row[9]}")
            print("---------------------------------------")
