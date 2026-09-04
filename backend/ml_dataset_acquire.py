import os
import sys
import csv
import json
import shutil
import hashlib
import sqlite3
import io
import zipfile
import urllib.request
from PIL import Image

from huggingface_hub import HfApi, hf_hub_download
import pyarrow.parquet as pq

# Base Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "ml_dataset")
RAW_DIR = os.path.join(DATASET_DIR, "raw")
SOURCE_CACHE_DIR = os.path.join(DATASET_DIR, "source_cache")
REJECTED_DIR = os.path.join(DATASET_DIR, "rejected")
REPORTS_DIR = os.path.join(DATASET_DIR, "reports")
MANIFEST_PATH = os.path.join(DATASET_DIR, "manifest.csv")

# 9 Canonical Target Classes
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

MANIFEST_HEADERS = [
    "image_path",
    "ml_category",
    "source",
    "dataset_name",
    "dataset_url",
    "license",
    "original_category",
    "verified",
    "notes",
    "image_hash",
    "excluded_from_training",
    "exclusion_reason"
]

def init_directories():
    os.makedirs(RAW_DIR, exist_ok=True)
    os.makedirs(SOURCE_CACHE_DIR, exist_ok=True)
    os.makedirs(REJECTED_DIR, exist_ok=True)
    os.makedirs(REPORTS_DIR, exist_ok=True)
    for cls in ML_CLASSES:
        os.makedirs(os.path.join(RAW_DIR, cls), exist_ok=True)

def compute_file_hash_from_bytes(b_data):
    hasher = hashlib.md5()
    hasher.update(b_data)
    return hasher.hexdigest()

def compute_file_hash_from_path(filepath):
    hasher = hashlib.md5()
    with open(filepath, "rb") as f:
        buf = f.read(65536)
        while len(buf) > 0:
            hasher.update(buf)
            buf = f.read(65536)
    return hasher.hexdigest()

def load_manifest_hashes():
    hashes = set()
    if not os.path.exists(MANIFEST_PATH):
        return hashes
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        reader = csv.reader(f)
        header = next(reader, None)
        for row in reader:
            if not row:
                continue
            if len(row) >= 10 and row[9].strip():
                hashes.add(row[9].strip())
            else:
                rel_path = row[0]
                abs_path = os.path.join(DATASET_DIR, rel_path)
                if os.path.exists(abs_path):
                    try:
                        hashes.add(compute_file_hash_from_path(abs_path))
                    except Exception:
                        pass
    return hashes

def import_image_bytes(
    img_bytes,
    ml_category,
    source,
    dataset_name,
    dataset_url,
    license_type,
    original_category,
    notes="",
    excluded_from_training=False,
    exclusion_reason=""
):
    init_directories()

    if ml_category not in ML_CLASSES:
        return False, f"Invalid ML category: {ml_category}", "unmapped"

    file_hash = compute_file_hash_from_bytes(img_bytes)
    existing_hashes = load_manifest_hashes()
    if file_hash in existing_hashes:
        return False, f"Duplicate hash ({file_hash[:8]})", "duplicate"

    try:
        pil_img = Image.open(io.BytesIO(img_bytes))
        pil_img.verify()
        w, h = pil_img.size
        if w < 64 or h < 64:
            return False, f"Extremely small image ({w}x{h})", "rejected"
        fmt = pil_img.format
        ext = f".{fmt.lower()}" if fmt else ".jpg"
        if ext == ".jpeg":
            ext = ".jpg"
    except Exception as e:
        return False, f"Corrupt or unreadable image file: {e}", "corrupt"

    dest_filename = f"img_{ml_category}_{file_hash[:10]}{ext}"
    dest_path = os.path.join(RAW_DIR, ml_category, dest_filename)

    with open(dest_path, "wb") as f:
        f.write(img_bytes)

    rel_manifest_path = os.path.join("raw", ml_category, dest_filename).replace("\\", "/")

    file_exists = os.path.exists(MANIFEST_PATH)
    with open(MANIFEST_PATH, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(MANIFEST_HEADERS)
        writer.writerow([
            rel_manifest_path,
            ml_category,
            source,
            dataset_name,
            dataset_url,
            license_type,
            original_category,
            "True",
            notes,
            file_hash,
            str(excluded_from_training),
            exclusion_reason
        ])

    return True, f"Imported: {rel_manifest_path}", "imported"

# 1. Local CivicCare DB Importer
def acquire_civiccare_db(entry):
    name, url, lic = entry["name"], entry["url"], entry["license"]
    mapping, excluded = entry["mapping"], set(entry["excluded"])
    stats = {
        "dataset_name": name, "repository_url": url, "license": lic, "status": "SUCCESS",
        "discovered": 0, "downloaded": 0, "accepted": 0, "rejected": 0, "duplicates": 0,
        "mapped_classes": {cls: 0 for cls in ML_CLASSES}
    }
    db_path = os.path.join(BASE_DIR, "civiccare.db")
    if not os.path.exists(db_path):
        stats["status"] = "FAILED (DB missing)"
        return stats

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("SELECT complaint_number, category, image_url FROM complaints WHERE image_url IS NOT NULL AND image_url != '';")
    rows = cursor.fetchall()
    stats["discovered"] = len(rows)

    for cnum, orig_cat, img_url in rows:
        if orig_cat in excluded or orig_cat not in mapping:
            stats["rejected"] += 1
            continue
        ml_cat = mapping[orig_cat]
        filename = os.path.basename(img_url)
        possible_paths = [
            os.path.join(BASE_DIR, "uploads", filename),
            os.path.join(BASE_DIR, "static", "uploads", filename),
            os.path.join(os.path.dirname(BASE_DIR), "uploads", filename)
        ]
        found_path = next((p for p in possible_paths if os.path.exists(p)), None)
        if not found_path:
            stats["rejected"] += 1
            continue

        stats["downloaded"] += 1
        with open(found_path, "rb") as f:
            img_bytes = f.read()

        success, msg, status_type = import_image_bytes(
            img_bytes=img_bytes, ml_category=ml_cat, source=f"CivicCare DB ({cnum})",
            dataset_name=name, dataset_url=url, license_type=lic, original_category=orig_cat,
            notes="Local complaint photo",
            excluded_from_training=False,
            exclusion_reason=""
        )
        if success:
            stats["accepted"] += 1
            stats["mapped_classes"][ml_cat] += 1
        elif status_type == "duplicate":
            stats["duplicates"] += 1
        else:
            stats["rejected"] += 1

    conn.close()
    return stats

# 2. HF Direct Image Importer
def acquire_hf_direct_images(entry, max_images=150):
    name, repo_id, lic, ml_cat = entry["name"], entry["repo_id"], entry["license"], entry["category"]
    url = f"https://huggingface.co/datasets/{repo_id}"
    is_excl = entry.get("excluded_from_training", False)
    excl_reason = entry.get("exclusion_reason", "")
    stats = {
        "dataset_name": name, "repository_url": url, "license": lic, "status": "SUCCESS",
        "discovered": 0, "downloaded": 0, "accepted": 0, "rejected": 0, "duplicates": 0,
        "mapped_classes": {cls: 0 for cls in ML_CLASSES}
    }
    try:
        api = HfApi()
        files = api.list_repo_files(repo_id, repo_type="dataset")
        img_files = [f for f in files if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
        stats["discovered"] = len(img_files)

        for fname in img_files[:max_images]:
            try:
                fpath = hf_hub_download(repo_id=repo_id, filename=fname, repo_type="dataset")
                stats["downloaded"] += 1
                with open(fpath, "rb") as f:
                    img_bytes = f.read()

                success, msg, status_type = import_image_bytes(
                    img_bytes=img_bytes, ml_category=ml_cat, source=f"HuggingFace ({repo_id})",
                    dataset_name=name, dataset_url=url, license_type=lic, original_category=entry.get("orig_cat", ml_cat),
                    notes=f"Verified open dataset photo from {repo_id}",
                    excluded_from_training=is_excl,
                    exclusion_reason=excl_reason
                )
                if success:
                    stats["accepted"] += 1
                    stats["mapped_classes"][ml_cat] += 1
                elif status_type == "duplicate":
                    stats["duplicates"] += 1
                else:
                    stats["rejected"] += 1
            except Exception:
                stats["rejected"] += 1
    except Exception as e:
        stats["status"] = f"FAILED ({e})"

    return stats

# 3. HF Parquet Importer
def acquire_hf_parquet_images(entry, parquet_file, max_images=150):
    name, repo_id, lic, ml_cat = entry["name"], entry["repo_id"], entry["license"], entry["category"]
    url = f"https://huggingface.co/datasets/{repo_id}"
    is_excl = entry.get("excluded_from_training", False)
    excl_reason = entry.get("exclusion_reason", "")
    stats = {
        "dataset_name": name, "repository_url": url, "license": lic, "status": "SUCCESS",
        "discovered": 0, "downloaded": 0, "accepted": 0, "rejected": 0, "duplicates": 0,
        "mapped_classes": {cls: 0 for cls in ML_CLASSES}
    }
    try:
        fpath = hf_hub_download(repo_id=repo_id, filename=parquet_file, repo_type="dataset")
        table = pq.read_table(fpath)
        stats["discovered"] = table.num_rows

        img_col_name = next((c for c in ["image", "img", "data"] if c in table.column_names), None)
        if not img_col_name:
            stats["status"] = "FAILED (No image column found)"
            return stats

        img_column = table[img_col_name]
        num_rows = min(table.num_rows, max_images)

        for i in range(num_rows):
            stats["downloaded"] += 1
            val = img_column[i].as_py()
            img_bytes = None
            if isinstance(val, dict) and "bytes" in val:
                img_bytes = val["bytes"]
            elif isinstance(val, list) and len(val) > 0 and isinstance(val[0], dict) and "bytes" in val[0]:
                img_bytes = val[0]["bytes"]
            elif isinstance(val, bytes):
                img_bytes = val

            if img_bytes:
                success, msg, status_type = import_image_bytes(
                    img_bytes=img_bytes, ml_category=ml_cat, source=f"HuggingFace ({repo_id})",
                    dataset_name=name, dataset_url=url, license_type=lic, original_category=entry.get("orig_cat", ml_cat),
                    notes=f"Extracted from parquet ({repo_id})",
                    excluded_from_training=is_excl,
                    exclusion_reason=excl_reason
                )
                if success:
                    stats["accepted"] += 1
                    stats["mapped_classes"][ml_cat] += 1
                elif status_type == "duplicate":
                    stats["duplicates"] += 1
                else:
                    stats["rejected"] += 1
            else:
                stats["rejected"] += 1
    except Exception as e:
        stats["status"] = f"FAILED ({e})"

    return stats

# 4. Zenodo STURM Flood Zip Importer
def acquire_sturm_flood_images(entry, max_images=160):
    name, zip_url, lic, ml_cat = entry["name"], entry["url"], entry["license"], entry["category"]
    stats = {
        "dataset_name": name, "repository_url": zip_url, "license": lic, "status": "SUCCESS",
        "discovered": 0, "downloaded": 0, "accepted": 0, "rejected": 0, "duplicates": 0,
        "mapped_classes": {cls: 0 for cls in ML_CLASSES}
    }
    cache_path = os.path.join(SOURCE_CACHE_DIR, "flooded_cars.zip")
    try:
        if not os.path.exists(cache_path):
            req = urllib.request.Request(zip_url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
            with urllib.request.urlopen(req) as resp, open(cache_path, "wb") as out_f:
                out_f.write(resp.read())

        z = zipfile.ZipFile(cache_path)
        img_members = [m for m in z.namelist() if m.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
        stats["discovered"] = len(img_members)

        for m in img_members[:max_images]:
            try:
                stats["downloaded"] += 1
                img_bytes = z.read(m)
                success, msg, status_type = import_image_bytes(
                    img_bytes=img_bytes, ml_category=ml_cat, source="Zenodo (STURM-FloodDepth Record 14833532)",
                    dataset_name=name, dataset_url="https://zenodo.org/records/14833532", license_type=lic,
                    original_category="flooded_street_car", notes="Ground-level urban flood photo",
                    excluded_from_training=False, exclusion_reason=""
                )
                if success:
                    stats["accepted"] += 1
                    stats["mapped_classes"][ml_cat] += 1
                elif status_type == "duplicate":
                    stats["duplicates"] += 1
                else:
                    stats["rejected"] += 1
            except Exception:
                stats["rejected"] += 1
    except Exception as e:
        stats["status"] = f"FAILED ({e})"

    return stats

# 5. GitHub Street Light Importer (Team16Project/Street-Light-Dataset)
def acquire_github_streetlight_images(entry, max_images=160):
    name, lic, ml_cat = entry["name"], entry["license"], entry["category"]
    url = "https://github.com/Team16Project/Street-Light-Dataset"
    stats = {
        "dataset_name": name, "repository_url": url, "license": lic, "status": "SUCCESS",
        "discovered": 0, "downloaded": 0, "accepted": 0, "rejected": 0, "duplicates": 0,
        "mapped_classes": {cls: 0 for cls in ML_CLASSES}
    }
    api_url = "https://api.github.com/repos/Team16Project/Street-Light-Dataset/contents/Resized%20Dataset/Not%20Working"
    try:
        req = urllib.request.Request(api_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        
        img_items = [d for d in data if d.get("name", "").lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
        stats["discovered"] = len(img_items)

        for item in img_items[:max_images]:
            try:
                download_url = item.get("download_url")
                if not download_url: continue
                stats["downloaded"] += 1
                dl_req = urllib.request.Request(download_url, headers={'User-Agent': 'Mozilla/5.0'})
                with urllib.request.urlopen(dl_req) as dl_resp:
                    img_bytes = dl_resp.read()

                success, msg, status_type = import_image_bytes(
                    img_bytes=img_bytes, ml_category=ml_cat, source="GitHub (Team16Project/Street-Light-Dataset)",
                    dataset_name=name, dataset_url=url, license_type=lic,
                    original_category="non_functional_streetlight", notes="High-res ground-level non-working streetlight photo (arXiv:2407.01117)",
                    excluded_from_training=False, exclusion_reason=""
                )
                if success:
                    stats["accepted"] += 1
                    stats["mapped_classes"][ml_cat] += 1
                elif status_type == "duplicate":
                    stats["duplicates"] += 1
                else:
                    stats["rejected"] += 1
            except Exception:
                stats["rejected"] += 1
    except Exception as e:
        stats["status"] = f"FAILED ({e})"

    return stats

# Full Registered Dataset Inventory
REGISTERED_DATASETS = [
    {
        "id": "civiccare_db",
        "name": "CivicCare Citizen Complaint Archive",
        "type": "db",
        "url": "c:/civic__careee/backend/civiccare.db",
        "license": "Internal / Citizen User Consent (CivicCare Platform)",
        "mapping": {
            "Road Damage": "Road_Damage", "Fire": "Fire", "Road Accident": "Road_Accident",
            "Garbage": "Garbage_Waste", "Garbage / Waste": "Garbage_Waste",
            "Street Light": "Broken_Streetlight", "Broken Streetlight": "Broken_Streetlight",
            "Water Supply": "Water_Leakage_Flooding", "Drainage": "Water_Leakage_Flooding",
            "Sewage": "Water_Leakage_Flooding", "Flood": "Water_Leakage_Flooding"
        },
        "excluded": ["Police", "Medical", "Public Safety", "Electricity", "Public Transport"]
    },
    {
        "id": "hf_pothole",
        "name": "Hugging Face Pothole Dataset (taroii)",
        "type": "hf_images",
        "repo_id": "taroii/pothole-detection",
        "license": "CC BY 4.0",
        "category": "Road_Damage",
        "orig_cat": "pothole"
    },
    {
        "id": "hf_garbage",
        "name": "Hugging Face Garbage Dataset (dmedhi)",
        "type": "hf_parquet",
        "repo_id": "dmedhi/garbage-image-classification-detection",
        "parquet_file": "data/train-00000-of-00001.parquet",
        "license": "CC BY 4.0",
        "category": "Garbage_Waste",
        "orig_cat": "garbage"
    },
    {
        "id": "hf_fire",
        "name": "Hugging Face Fire Detection Dataset (baizhanquan)",
        "type": "hf_parquet",
        "repo_id": "baizhanquan/FireDetectionDataset-flame-forest-flameye-wildfire",
        "parquet_file": "data/train-00000-of-00013.parquet",
        "license": "CC BY 4.0",
        "category": "Fire",
        "orig_cat": "fire"
    },
    {
        "id": "hf_accident",
        "name": "Hugging Face Car Accidents Dataset (TornikeO)",
        "type": "hf_parquet",
        "repo_id": "TornikeO/CarAccidents",
        "parquet_file": "data/train-00001-of-00003.parquet",
        "license": "CC BY 4.0",
        "category": "Road_Accident",
        "orig_cat": "car_accident"
    },
    {
        "id": "hf_wall_damage",
        "name": "Hugging Face Wall Infrastructure Damage Dataset (Francesco)",
        "type": "hf_parquet",
        "repo_id": "Francesco/wall-damage",
        "parquet_file": "data/train-00000-of-00001-99984d1ffc205e04.parquet",
        "license": "CC BY 4.0",
        "category": "Damaged_Infrastructure",
        "orig_cat": "wall_damage"
    },
    {
        "id": "hf_street_work",
        "name": "Hugging Face Street Work & Civic Obstruction Dataset (Francesco)",
        "type": "hf_parquet",
        "repo_id": "Francesco/street-work",
        "parquet_file": "data/train-00000-of-00001-fcfb775c088639ae.parquet",
        "license": "CC BY 4.0",
        "category": "Other",
        "orig_cat": "street_work"
    },
    {
        "id": "zenodo_sturm_flood",
        "name": "STURM-FloodDepth Ground-Level Flooded Cars (Zenodo 14833532)",
        "type": "zenodo_sturm",
        "url": "https://zenodo.org/records/14833532/files/flooded_cars.zip?download=1",
        "license": "CC BY 4.0",
        "category": "Water_Leakage_Flooding",
        "orig_cat": "flooded_street"
    },
    {
        "id": "github_streetlight",
        "name": "Comprehensive Dataset for Urban Streetlight Analysis (Team16Project)",
        "type": "github_streetlight",
        "license": "CC BY 4.0",
        "category": "Broken_Streetlight",
        "orig_cat": "non_functional_streetlight"
    },
    {
        "id": "hf_larch_tree_damage",
        "name": "Hugging Face Larch Tree Damage & Obstruction Dataset (Voxel51)",
        "type": "hf_images",
        "repo_id": "Voxel51/Larch_Tree_Damage",
        "license": "CC BY 4.0",
        "category": "Fallen_Tree",
        "orig_cat": "damaged_fallen_tree"
    },
    {
        "id": "hf_flood_satellite",
        "name": "Hugging Face Hurricane Flood Damage Dataset (jonathan-roberts1)",
        "type": "hf_parquet",
        "repo_id": "jonathan-roberts1/Satellite-Images-of-Hurricane-Damage",
        "parquet_file": "data/train-00000-of-00001-662258fe8a4f018c.parquet",
        "license": "CC BY 4.0",
        "category": "Water_Leakage_Flooding",
        "orig_cat": "flooding_satellite",
        "excluded_from_training": True,
        "exclusion_reason": "Satellite domain mismatch - aerial high-altitude photo does not match ground-level citizen phone photo"
    }
]

def generate_reports(all_dataset_stats):
    class_counts = {cls: 0 for cls in ML_CLASSES}
    eligible_counts = {cls: 0 for cls in ML_CLASSES}
    excluded_counts = {cls: 0 for cls in ML_CLASSES}
    sources_count = {}
    licenses_count = {}

    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            reader = csv.reader(f)
            header = next(reader, None)
            for row in reader:
                if len(row) >= 10:
                    rel_path, ml_cat, src, ds_name, ds_url, lic, orig_cat, ver, notes, h = row[:10]
                    is_excl = False
                    if len(row) >= 11:
                        is_excl = (row[10].strip().lower() == "true")
                    
                    if ml_cat in ML_CLASSES:
                        class_counts[ml_cat] += 1
                        if is_excl:
                            excluded_counts[ml_cat] += 1
                        else:
                            eligible_counts[ml_cat] += 1
                            sources_count[src] = sources_count.get(src, 0) + 1
                            licenses_count[lic] = licenses_count.get(lic, 0) + 1

    total_images = sum(class_counts.values())
    total_eligible = sum(eligible_counts.values())
    total_excluded = sum(excluded_counts.values())
    min_eligible_per_class = min(eligible_counts.values()) if eligible_counts else 0

    is_ready = (min_eligible_per_class >= 100) and (total_eligible >= 900)

    registered_count = len(REGISTERED_DATASETS)
    verified_downloadable = [d for d in REGISTERED_DATASETS if d["type"] != "manual"]
    actually_downloaded = [s for s in all_dataset_stats if s["status"] == "SUCCESS"]

    report_json_data = {
        "status": "READY FOR EXPERIMENT" if is_ready else "NOT READY — DOMAIN & CLASS DATA REQUIRED",
        "ready_for_experiment": is_ready,
        "total_images": total_images,
        "total_eligible_training_images": total_eligible,
        "total_excluded_images": total_excluded,
        "class_total_counts": class_counts,
        "class_eligible_counts": eligible_counts,
        "class_excluded_counts": excluded_counts,
        "registered_datasets_count": registered_count,
        "verified_downloadable_datasets_count": len(verified_downloadable),
        "datasets_actually_downloaded_count": len(actually_downloaded),
        "dataset_results": all_dataset_stats,
        "licenses_breakdown": licenses_count,
        "sources_breakdown": sources_count
    }

    json_report_path = os.path.join(REPORTS_DIR, "dataset_report.json")
    with open(json_report_path, "w", encoding="utf-8") as f:
        json.dump(report_json_data, f, indent=2)

    md_report_path = os.path.join(REPORTS_DIR, "dataset_report.md")
    with open(md_report_path, "w", encoding="utf-8") as f:
        f.write("# CivicCare Supervised ML Dataset Acquisition Report\n\n")
        f.write(f"**STATUS:** {'READY FOR EXPERIMENT' if is_ready else 'NOT READY — DOMAIN & CLASS DATA REQUIRED'}\n\n")
        f.write(f"- **Total Images Saved:** {total_images}\n")
        f.write(f"- **Eligible Training Images:** {total_eligible}\n")
        f.write(f"- **Excluded Images (Domain Mismatch):** {total_excluded}\n")
        f.write(f"- **Registered Datasets:** {registered_count}\n")
        f.write(f"- **Verified Downloadable Datasets:** {len(verified_downloadable)}\n")
        f.write(f"- **Datasets Actually Downloaded:** {len(actually_downloaded)}\n\n")

        f.write("## Eligible Training Class Summary\n\n")
        f.write("| Category | Total Saved | Eligible for Training | Excluded | Status (>=100) |\n|---|---|---|---|---|\n")
        for cls in ML_CLASSES:
            f.write(f"| `{cls}` | {class_counts[cls]} | {eligible_counts[cls]} | {excluded_counts[cls]} | {'READY' if eligible_counts[cls] >= 100 else 'NEEDS DATA'} |\n")

        f.write("\n## Dataset Results Breakdown\n\n")
        for st in all_dataset_stats:
            f.write(f"### {st['dataset_name']}\n")
            f.write(f"- **Repository URL:** {st['repository_url']}\n")
            f.write(f"- **License:** `{st['license']}`\n")
            f.write(f"- **Status:** `{st['status']}`\n")
            f.write(f"- **Discovered:** {st['discovered']} | **Downloaded:** {st['downloaded']} | **Accepted:** {st['accepted']} | **Duplicates:** {st['duplicates']}\n\n")

    print("\nDataset Reports Regenerated:")
    print(f"  - JSON: {json_report_path}")
    print(f"  - Markdown: {md_report_path}")

def run_acquisition():
    print("==================================================")
    print(" CIVICCARE AUTOMATED PUBLIC DATASET ACQUISITION")
    print("==================================================\n")

    init_directories()

    # Backfill manifest.csv header & excluded_from_training columns if necessary
    if os.path.exists(MANIFEST_PATH):
        rows = []
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            reader = csv.reader(f)
            rows = list(reader)
        if rows:
            header = rows[0]
            if len(header) < 12:
                new_rows = [MANIFEST_HEADERS]
                for r in rows[1:]:
                    if not r: continue
                    while len(r) < 10:
                        r.append("")
                    is_sat = ("Satellite-Images-of-Hurricane-Damage" in r[3] or "flooding_satellite" in r[6] or "jonathan-roberts1" in r[2])
                    excl_str = "True" if is_sat else "False"
                    excl_reason = "Satellite domain mismatch - aerial photo" if is_sat else ""
                    r_new = r[:10] + [excl_str, excl_reason]
                    new_rows.append(r_new)
                with open(MANIFEST_PATH, "w", newline="", encoding="utf-8") as f:
                    writer = csv.writer(f)
                    writer.writerows(new_rows)

    all_dataset_stats = []

    for entry in REGISTERED_DATASETS:
        dtype = entry["type"]
        name = entry["name"]
        print(f"--- Processing Dataset: {name} ---")

        if dtype == "db":
            st = acquire_civiccare_db(entry)
        elif dtype == "hf_images":
            st = acquire_hf_direct_images(entry)
        elif dtype == "hf_parquet":
            st = acquire_hf_parquet_images(entry, entry["parquet_file"])
        elif dtype == "zenodo_sturm":
            st = acquire_sturm_flood_images(entry)
        elif dtype == "github_streetlight":
            st = acquire_github_streetlight_images(entry)
        elif dtype == "manual":
            st = {
                "dataset_name": name,
                "repository_url": entry.get("url", "N/A"),
                "license": entry.get("license", "N/A"),
                "status": f"MANUAL DOWNLOAD REQUIRED ({entry.get('reason', '')})",
                "discovered": 0, "downloaded": 0, "accepted": 0, "rejected": 0, "duplicates": 0,
                "mapped_classes": {cls: 0 for cls in ML_CLASSES}
            }

        all_dataset_stats.append(st)

        print(f"Dataset: {st['dataset_name']}")
        print(f"Repository: {st['repository_url']}")
        print(f"License: {st['license']}")
        print(f"Status: {st['status']}")
        print(f"Images discovered: {st['discovered']}")
        print(f"Images downloaded: {st['downloaded']}")
        print(f"Images accepted:   {st['accepted']}")
        print(f"Images rejected:   {st['rejected']}")
        print(f"Duplicates skipped:{st['duplicates']}")
        print("Mapped classes:")
        for c, count in st['mapped_classes'].items():
            if count > 0:
                print(f"  {c}: {count}")
        print()

    print("[Summary] Regenerating dataset quality and provenance report...")
    generate_reports(all_dataset_stats)

if __name__ == "__main__":
    run_acquisition()
