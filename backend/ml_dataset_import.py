import os
import shutil
import csv
import hashlib
import sqlite3
from PIL import Image

# Target 9 ML Classes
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

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "ml_dataset")
RAW_DIR = os.path.join(DATASET_DIR, "raw")
MANIFEST_PATH = os.path.join(DATASET_DIR, "manifest.csv")
MANIFEST_HEADERS = ["image_path", "ml_category", "source", "original_category", "verified", "notes"]

def init_dataset_structure():
    """Ensure directory structure and manifest exist."""
    os.makedirs(RAW_DIR, exist_ok=True)
    for cls in ML_CLASSES:
        os.makedirs(os.path.join(RAW_DIR, cls), exist_ok=True)
        
    if not os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(MANIFEST_HEADERS)

def compute_file_hash(filepath):
    """Compute MD5 hash of file to prevent duplicates."""
    hasher = hashlib.md5()
    with open(filepath, "rb") as f:
        buf = f.read(65536)
        while len(buf) > 0:
            hasher.update(buf)
            buf = f.read(65536)
    return hasher.hexdigest()

def get_existing_hashes():
    """Get all file hashes currently in the manifest."""
    hashes = set()
    if not os.path.exists(MANIFEST_PATH):
        return hashes
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rel_path = row.get("image_path", "")
            abs_path = os.path.join(DATASET_DIR, rel_path) if not os.path.isabs(rel_path) else rel_path
            if os.path.exists(abs_path):
                try:
                    hashes.add(compute_file_hash(abs_path))
                except Exception:
                    pass
    return hashes

def import_image(src_path, ml_category, source="manual", original_category="", verified=True, notes=""):
    """Import a single image into the raw ML dataset."""
    init_dataset_structure()
    
    if ml_category not in ML_CLASSES:
        return False, f"Invalid ML category: '{ml_category}'. Must be one of {ML_CLASSES}"
        
    if not os.path.exists(src_path):
        return False, f"Source image does not exist: {src_path}"
        
    # Validate image file
    ext = os.path.splitext(src_path)[1].lower()
    allowed_exts = {".jpg", ".jpeg", ".png", ".webp"}
    if ext not in allowed_exts:
        return False, f"Unsupported file extension: {ext}. Allowed: {allowed_exts}"
        
    try:
        with Image.open(src_path) as img:
            img.verify()
    except Exception as e:
        return False, f"Corrupt or unreadable image file: {e}"
        
    file_hash = compute_file_hash(src_path)
    existing_hashes = get_existing_hashes()
    if file_hash in existing_hashes:
        return False, f"Duplicate image skipped (MD5: {file_hash[:8]})"
        
    # Generate unique target filename
    dest_filename = f"img_{ml_category}_{file_hash[:10]}{ext}"
    dest_dir = os.path.join(RAW_DIR, ml_category)
    dest_path = os.path.join(dest_dir, dest_filename)
    
    # Copy file (preserving original)
    shutil.copy2(src_path, dest_path)
    
    # Append to manifest
    rel_manifest_path = os.path.join("raw", ml_category, dest_filename).replace("\\", "/")
    with open(MANIFEST_PATH, "a", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([rel_manifest_path, ml_category, source, original_category, str(verified), notes])
        
    return True, f"Successfully imported: {rel_manifest_path}"

def import_from_civiccare_db():
    """Safely import compatible existing complaint images from SQLite database."""
    init_dataset_structure()
    db_path = os.path.join(BASE_DIR, "civiccare.db")
    if not os.path.exists(db_path):
        print(f"[Import Tool] DB file not found: {db_path}")
        return 0, 0, []

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, complaint_number, category, image_url FROM complaints WHERE image_url IS NOT NULL AND image_url != '';")
    rows = cursor.fetchall()
    
    # Explicit compatibility mapping
    SAFE_MAP = {
        "Road Damage": "Road_Damage",
        "Fire": "Fire",
        "Road Accident": "Road_Accident",
        "Garbage": "Garbage_Waste",
        "Garbage / Waste": "Garbage_Waste",
        "Street Light": "Broken_Streetlight",
        "Broken Streetlight": "Broken_Streetlight",
        "Water Supply": "Water_Leakage_Flooding",
        "Drainage": "Water_Leakage_Flooding",
        "Sewage": "Water_Leakage_Flooding",
        "Flood": "Water_Leakage_Flooding"
    }

    EXCLUDED_CATEGORIES = {"Police", "Medical", "Public Safety", "Electricity", "Public Transport"}

    imported_count = 0
    skipped_count = 0
    exclusions = []

    for cid, cnum, orig_cat, img_url in rows:
        filename = os.path.basename(img_url)
        possible_paths = [
            os.path.join(BASE_DIR, "uploads", filename),
            os.path.join(BASE_DIR, "static", "uploads", filename),
            os.path.join(os.path.dirname(BASE_DIR), "uploads", filename)
        ]
        
        found_path = None
        for p in possible_paths:
            if os.path.exists(p):
                found_path = p
                break

        if not found_path:
            exclusions.append((cnum, orig_cat, "File missing on disk"))
            continue

        if orig_cat in EXCLUDED_CATEGORIES:
            exclusions.append((cnum, orig_cat, f"Excluded Category '{orig_cat}' (Non-civic infrastructure / emergency dispatch)"))
            continue

        ml_cat = SAFE_MAP.get(orig_cat)
        if not ml_cat:
            exclusions.append((cnum, orig_cat, f"Ambiguous Category '{orig_cat}' (No safe default ML mapping)"))
            continue

        success, msg = import_image(
            src_path=found_path,
            ml_category=ml_cat,
            source=f"civiccare_db:{cnum}",
            original_category=orig_cat,
            verified=True,
            notes="Auto-imported from compatible DB complaint image"
        )
        
        if success:
            imported_count += 1
            print(f"  [IMPORTED] {cnum} ('{orig_cat}' -> '{ml_cat}')")
        else:
            skipped_count += 1
            print(f"  [SKIPPED]  {cnum}: {msg}")

    conn.close()
    return imported_count, skipped_count, exclusions

if __name__ == "__main__":
    print("=== CIVICCARE DATASET IMPORT TOOL ===\n")
    print("Importing eligible complaint images from SQLite DB ...")
    imp, skip, excl = import_from_civiccare_db()
    print(f"\nDB Import Summary:")
    print(f"  - Imported: {imp}")
    print(f"  - Skipped:  {skip}")
    print(f"  - Excluded: {len(excl)}")
    if excl:
        print("\nExcluded Complaint Records:")
        for cnum, cat, reason in excl:
            print(f"  - {cnum} ({cat}): {reason}")
