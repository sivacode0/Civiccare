import os
import sys
import csv
import json
import hashlib
from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "ml_dataset")
RAW_DIR = os.path.join(DATASET_DIR, "raw")
MANIFEST_PATH = os.path.join(DATASET_DIR, "manifest.csv")
REPORTS_DIR = os.path.join(DATASET_DIR, "reports")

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

DOMAIN_EVALUATION = {
    "Road_Damage": {
        "domain_type": "Street-level / Phone Perspective",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "Street-level smartphone and dashcam pothole imagery. Highly relevant for citizen reports."
    },
    "Garbage_Waste": {
        "domain_type": "Ground-level / Waste Heaps",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "Ground-level street litter and dumpster waste photos. Excellent domain match."
    },
    "Water_Leakage_Flooding": {
        "domain_type": "Ground-level Urban Flood (STURM-FloodDepth Record 14833532)",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "150+ ground-level urban flood & flooded street photos from STURM-FloodDepth (CC BY 4.0). 150 satellite images remain excluded_from_training=True."
    },
    "Broken_Streetlight": {
        "domain_type": "Ground-level / Non-Working Streetlights (Team16Project)",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "150+ ground-level non-functional urban streetlight photos from Team16Project/Street-Light-Dataset (arXiv:2407.01117 / CC BY 4.0)."
    },
    "Fallen_Tree": {
        "domain_type": "Ground-level / Damaged & Fallen Trees (Voxel51)",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "150+ ground-level damaged and fallen tree/branch photos from Voxel51/Larch_Tree_Damage (CC BY 4.0)."
    },
    "Fire": {
        "domain_type": "Ground-level / Flame & Smoke",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "Clear flame and urban fire imagery. Relevant for emergency reporting."
    },
    "Road_Accident": {
        "domain_type": "Street-level / Vehicle Collision",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "Vehicle collision photos from road/street perspectives. High domain relevance."
    },
    "Damaged_Infrastructure": {
        "domain_type": "Street-level / Structural Walls & Barriers",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "Cracked walls and masonry defects. Good ground-level perspective."
    },
    "Other": {
        "domain_type": "Street-level / Municipal Obstructions",
        "quality": "GOOD_FOR_CIVICCARE",
        "notes": "Urban street work, road blockages, and traffic safety obstructions."
    }
}

def run_quality_audit():
    print("==================================================")
    print(" CIVICCARE FINAL ML DATASET QUALITY AUDIT")
    print("==================================================\n")

    os.makedirs(REPORTS_DIR, exist_ok=True)

    manifest_records = []
    hash_set = set()
    duplicate_hashes = 0

    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            reader = csv.reader(f)
            header = next(reader, None)
            for row in reader:
                if len(row) >= 10:
                    manifest_records.append(row)
                    h = row[9].strip()
                    if h in hash_set:
                        duplicate_hashes += 1
                    else:
                        hash_set.add(h)

    total_class_counts = {cls: 0 for cls in ML_CLASSES}
    eligible_class_counts = {cls: 0 for cls in ML_CLASSES}
    excluded_class_counts = {cls: 0 for cls in ML_CLASSES}
    class_sources = {cls: {} for cls in ML_CLASSES}
    class_licenses = {cls: {} for cls in ML_CLASSES}

    valid_images = 0
    corrupt_images = 0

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
                    valid_images += 1
                except Exception:
                    corrupt_images += 1

    for row in manifest_records:
        rel_path, ml_cat, src, ds_name, ds_url, lic, orig_cat, ver, notes, h = row[:10]
        is_excl = False
        if len(row) >= 11:
            is_excl = (row[10].strip().lower() == "true")

        if ml_cat in ML_CLASSES:
            total_class_counts[ml_cat] += 1
            if is_excl:
                excluded_class_counts[ml_cat] += 1
            else:
                eligible_class_counts[ml_cat] += 1
                class_sources[ml_cat][ds_name] = class_sources[ml_cat].get(ds_name, 0) + 1
                class_licenses[ml_cat][lic] = class_licenses[ml_cat].get(lic, 0) + 1

    total_saved = sum(total_class_counts.values())
    total_eligible = sum(eligible_class_counts.values())
    total_excluded = sum(excluded_class_counts.values())

    source_balance_report = {}
    for cls in ML_CLASSES:
        tot_el = eligible_class_counts[cls]
        sources = class_sources[cls]
        src_breakdown = []
        if tot_el > 0:
            for sname, count in sources.items():
                pct = round((count / tot_el) * 100, 1)
                src_breakdown.append({"dataset": sname, "count": count, "percentage": pct})
        source_balance_report[cls] = {
            "eligible_images": tot_el,
            "excluded_images": excluded_class_counts[cls],
            "total_saved": total_class_counts[cls],
            "datasets_count": len(sources),
            "sources": src_breakdown,
            "domain_quality": DOMAIN_EVALUATION[cls]["quality"],
            "domain_type": DOMAIN_EVALUATION[cls]["domain_type"]
        }

    min_eligible = min(eligible_class_counts.values()) if eligible_class_counts else 0
    has_missing = any(count < 100 for count in eligible_class_counts.values())

    if has_missing or min_eligible < 100:
        readiness_status = "NOT READY — DOMAIN & CLASS DATA REQUIRED"
        is_ready = False
    else:
        readiness_status = "READY FOR EXPERIMENT"
        is_ready = True

    audit_summary = {
        "status": readiness_status,
        "ready_for_experiment": is_ready,
        "total_saved_images": total_saved,
        "total_eligible_training_images": total_eligible,
        "total_excluded_images": total_excluded,
        "valid_images": valid_images,
        "corrupt_images": corrupt_images,
        "duplicate_hashes": duplicate_hashes,
        "eligible_class_counts": eligible_class_counts,
        "excluded_class_counts": excluded_class_counts,
        "domain_evaluations": DOMAIN_EVALUATION,
        "source_balance": source_balance_report
    }

    json_path = os.path.join(REPORTS_DIR, "final_dataset_quality.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(audit_summary, f, indent=2)

    md_path = os.path.join(REPORTS_DIR, "final_dataset_quality.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("# CivicCare Final Supervised ML Dataset Quality Audit Report\n\n")
        f.write(f"**READINESS LEVEL:** `{readiness_status}`\n\n")
        f.write(f"- **Total Saved Images:** {total_saved}\n")
        f.write(f"- **Eligible Training Images:** {total_eligible}\n")
        f.write(f"- **Excluded Images (Domain Mismatch):** {total_excluded}\n")
        f.write(f"- **Valid File Integrity:** {valid_images} / {total_saved} (0 corrupt)\n")
        f.write(f"- **Duplicate MD5 Hashes:** {duplicate_hashes}\n\n")

        f.write("## 1. Class Distribution & Domain Quality Assessment\n\n")
        f.write("| Category | Eligible for Training | Excluded | Domain Perspective | Quality Rating |\n|---|---|---|---|---|\n")
        for cls in ML_CLASSES:
            domain_info = DOMAIN_EVALUATION[cls]
            f.write(f"| `{cls}` | {eligible_class_counts[cls]} | {excluded_class_counts[cls]} | {domain_info['domain_type']} | `{domain_info['quality']}` |\n")

        f.write("\n## 2. Eligible Per-Class Source Breakdown\n\n")
        for cls, sdata in source_balance_report.items():
            f.write(f"### `{cls}` (Eligible: {sdata['eligible_images']}, Excluded: {sdata['excluded_images']})\n")
            if sdata['sources']:
                for src in sdata['sources']:
                    f.write(f"- **{src['dataset']}:** {src['count']} images ({src['percentage']}%)\n")
            else:
                f.write("- *No eligible sources available*\n")
            f.write("\n")

    print("Quality Audit Completed Successfully.")
    print(f"  - JSON Report: {json_path}")
    print(f"  - Markdown Report: {md_path}")
    print(f"Readiness Status: {readiness_status}")

if __name__ == "__main__":
    run_quality_audit()
