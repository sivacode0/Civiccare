import os
import csv
from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "ml_dataset")
RAW_DIR = os.path.join(DATASET_DIR, "raw")
MANIFEST_PATH = os.path.join(DATASET_DIR, "manifest.csv")

ML_CLASSES = [
    "Road_Damage",
    "Garbage_Waste",
    "Water_Leakage_Flooding",
    "Broken_Streetlight",
    "Fallen_Tree",
    "Fire",
    "Road_Accident",
    "Damaged_Infrastructure",
    "Other"
]

def check_dataset_status():
    print("==================================================")
    print(" CIVICCARE ML DATASET STATUS & READINESS REPORT")
    print("==================================================\n")

    manifest_exists = os.path.exists(MANIFEST_PATH)
    manifest_records = []
    hash_set = set()
    duplicates_found = 0

    eligible_class_counts = {cls: 0 for cls in ML_CLASSES}
    excluded_class_counts = {cls: 0 for cls in ML_CLASSES}
    total_class_counts = {cls: 0 for cls in ML_CLASSES}

    if manifest_exists:
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            reader = csv.reader(f)
            header = next(reader, None)
            for row in reader:
                if len(row) >= 10:
                    manifest_records.append(row)
                    h = row[9].strip()
                    if h in hash_set:
                        duplicates_found += 1
                    else:
                        hash_set.add(h)
                    
                    ml_cat = row[1]
                    is_excl = False
                    if len(row) >= 11:
                        is_excl = (row[10].strip().lower() == "true")
                    
                    if ml_cat in ML_CLASSES:
                        total_class_counts[ml_cat] += 1
                        if is_excl:
                            excluded_class_counts[ml_cat] += 1
                        else:
                            eligible_class_counts[ml_cat] += 1

    print(f"Manifest File: {'FOUND (' + MANIFEST_PATH + ')' if manifest_exists else 'NOT FOUND'}")
    print(f"Manifest Records: {len(manifest_records)}\n")

    print("--- CATEGORY COUNT SUMMARY ---")
    print(f"{'Category':<26} {'Eligible (Train)':<18} {'Excluded (Domain)':<18} {'Total Saved':<12}")
    print("-" * 74)
    for cls in ML_CLASSES:
        print(f"{cls:<26} {eligible_class_counts[cls]:<18} {excluded_class_counts[cls]:<18} {total_class_counts[cls]:<12}")
    print("-" * 74)
    print(f"{'TOTAL IMAGES':<26} {sum(eligible_class_counts.values()):<18} {sum(excluded_class_counts.values()):<18} {sum(total_class_counts.values()):<12}\n")

    # Image File Validation
    valid_files = 0
    corrupt_files = 0
    small_files = 0

    if os.path.exists(RAW_DIR):
        for cls in ML_CLASSES:
            cls_dir = os.path.join(RAW_DIR, cls)
            if not os.path.exists(cls_dir):
                continue
            for fname in os.listdir(cls_dir):
                fpath = os.path.join(cls_dir, fname)
                if os.path.isfile(fpath) and fname.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
                    try:
                        with Image.open(fpath) as img:
                            img.verify()
                            w, h = img.size
                            if w < 64 or h < 64:
                                small_files += 1
                            else:
                                valid_files += 1
                    except Exception:
                        corrupt_files += 1

    print("--- DATA QUALITY ANALYSIS ---")
    print(f"Valid Image Files:       {valid_files}")
    print(f"Corrupt / Unreadable:    {corrupt_files}")
    print(f"Duplicate Hash Detected: {duplicates_found}")
    print(f"Extremely Small (<64px): {small_files}\n")

    min_eligible = min(eligible_class_counts.values()) if eligible_class_counts else 0

    print("--- TRAINING READINESS INDICATORS ---")
    print(f"Prototype Threshold (>= 50 eligible/class):   {'READY [YES]' if min_eligible >= 50 else 'NOT READY [NO]'}")
    print(f"Experiment Threshold (>= 100 eligible/class): {'READY [YES]' if min_eligible >= 100 else 'NOT READY [NO]'}")
    print(f"Strong Dataset (>= 200 eligible/class):       {'READY [YES]' if min_eligible >= 200 else 'NOT READY [NO]'}\n")

    if min_eligible < 100:
        missing_classes = [c for c, count in eligible_class_counts.items() if count < 100]
        print(f"[NOTE] Classes below 100 eligible training images: {missing_classes}")
        print("More labeled ground-level smartphone photos are required before initiating supervised model training.")
    else:
        print("[STATUS] Eligible training thresholds satisfied.")

if __name__ == "__main__":
    check_dataset_status()
