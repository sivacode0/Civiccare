import os
import csv
import hashlib
import random
import json
import time
import urllib.request
import urllib.parse
import shutil
from PIL import Image
from huggingface_hub import HfApi, hf_hub_download

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
VAL_DIR = os.path.join(BASE_DIR, "ml_validation")
EXT_DIR = os.path.join(VAL_DIR, "external")
VAL_MANIFEST_PATH = os.path.join(VAL_DIR, "manifest.csv")
TRAIN_MANIFEST_PATH = os.path.join(BASE_DIR, "ml_dataset", "manifest.csv")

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

def load_training_hashes():
    hashes = set()
    if os.path.exists(TRAIN_MANIFEST_PATH):
        with open(TRAIN_MANIFEST_PATH, "r", encoding="utf-8") as f:
            reader = csv.reader(f)
            header = next(reader, None)
            for row in reader:
                if len(row) >= 10 and row[9].strip():
                    hashes.add(row[9].strip().lower())
    print(f"[Provenance Check] Loaded {len(hashes)} training/val/test hashes from training dataset manifest.")
    return hashes

def compute_hash(fpath):
    hasher = hashlib.md5()
    with open(fpath, "rb") as f:
        buf = f.read(65536)
        while len(buf) > 0:
            hasher.update(buf)
            buf = f.read(65536)
    return hasher.hexdigest().lower()

def fetch_wikimedia(keywords, target_count, train_hashes, seen_val_hashes, out_cls_dir, cls_name):
    acquired = []
    headers = {'User-Agent': 'CivicCareApp/1.0 (admin@civiccare.org)'}

    for kw in keywords:
        if len(acquired) >= target_count:
            break
        url = f"https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch={urllib.parse.quote(kw)}&gsrlimit=100&prop=imageinfo&iiprop=url&iiurlwidth=800"
        req = urllib.request.Request(url, headers=headers)
        try:
            res = json.loads(urllib.request.urlopen(req, timeout=15).read().decode())
            pages = res.get('query', {}).get('pages', {})
            items = list(pages.values())
            random.seed(42)
            random.shuffle(items)

            for page in items:
                if len(acquired) >= target_count:
                    break
                info_list = page.get('imageinfo', [])
                if not info_list:
                    continue
                thumb_url = info_list[0].get('thumburl') or info_list[0].get('url')
                if not thumb_url:
                    continue

                temp_path = os.path.join(VAL_DIR, f"temp_{cls_name}_{random.randint(10000,99999)}.img")
                try:
                    time.sleep(0.05)
                    dl_req = urllib.request.Request(thumb_url, headers=headers)
                    with urllib.request.urlopen(dl_req, timeout=10) as r, open(temp_path, "wb") as f:
                        f.write(r.read())

                    with Image.open(temp_path) as img:
                        img.verify()
                        w, h = img.size
                        if w < 100 or h < 100:
                            if os.path.exists(temp_path): os.remove(temp_path)
                            continue

                    # Save to final JPEG location first
                    tmp_filename = f"ext_{cls_name}_{random.randint(10000,99999)}.jpg"
                    target_path = os.path.join(out_cls_dir, tmp_filename)
                    with Image.open(temp_path) as img:
                        img.convert("RGB").save(target_path, "JPEG", quality=92)

                    final_hash = compute_hash(target_path)
                    if final_hash in train_hashes or final_hash in seen_val_hashes:
                        if os.path.exists(target_path): os.remove(target_path)
                        if os.path.exists(temp_path): os.remove(temp_path)
                        continue

                    # Rename target path to incorporate the final_hash
                    ext_filename = f"ext_{cls_name}_{final_hash[:10]}.jpg"
                    final_target_path = os.path.join(out_cls_dir, ext_filename)
                    if os.path.exists(final_target_path) and final_target_path != target_path:
                        os.remove(target_path)
                    else:
                        os.rename(target_path, final_target_path)

                    rel_path = f"external/{cls_name}/{ext_filename}"
                    seen_val_hashes.add(final_hash)
                    acquired.append([
                        rel_path, cls_name, "Wikimedia Commons", page.get('title', 'wiki_img'),
                        "True", "External CC-licensed real-world validation photo", final_hash
                    ])
                except Exception:
                    if os.path.exists(temp_path): os.remove(temp_path)
                finally:
                    if os.path.exists(temp_path):
                        os.remove(temp_path)
        except Exception as e:
            print(f"[Wiki Search Warning] Keyword '{kw}': {e}")
    return acquired

def acquire_external_dataset():
    # Clean previous external directory to avoid stale files
    if os.path.exists(EXT_DIR):
        shutil.rmtree(EXT_DIR)
    os.makedirs(EXT_DIR, exist_ok=True)
    for c in ML_CLASSES:
        os.makedirs(os.path.join(EXT_DIR, c), exist_ok=True)

    train_hashes = load_training_hashes()
    api = HfApi()

    hf_sources = {
        "Road_Damage": ["keremberke/pothole-segmentation"],
        "Garbage_Waste": ["zz990906/garbage_detection"],
        "Water_Leakage_Flooding": ["arbml/kawarith_Hafr_floods"],
        "Fire": ["callMeRover/fire_no_fire"],
        "Road_Accident": ["thomasht86/accident-conditions"],
        "Damaged_Infrastructure": ["danie94-lml/crack_dataset"]
    }

    wiki_keywords = {
        "Road_Damage": ["pothole", "asphalt crack", "damaged road"],
        "Garbage_Waste": ["litter", "garbage street", "trash pile"],
        "Water_Leakage_Flooding": ["flood street", "puddle urban", "inundation road"],
        "Broken_Streetlight": ["streetlight", "streetlamp", "street light pole"],
        "Fallen_Tree": ["fallentree", "windthrow", "uprooted tree"],
        "Fire": ["building fire", "housefire", "flames emergency"],
        "Road_Accident": ["carcrash", "roadaccident", "traffic collision"],
        "Damaged_Infrastructure": ["concrete crack", "wall crack", "damaged bridge"],
        "Other": ["roadsign", "trafficsign", "warning sign"]
    }

    manifest_rows = []
    seen_val_hashes = set()

    for cls_name in ML_CLASSES:
        out_cls_dir = os.path.join(EXT_DIR, cls_name)
        acquired = []

        # Hugging Face repos
        if len(acquired) < 35 and cls_name in hf_sources:
            for repo_id in hf_sources[cls_name]:
                if len(acquired) >= 35: break
                try:
                    files = api.list_repo_files(repo_id=repo_id, repo_type="dataset")
                    img_files = [f for f in files if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
                    random.seed(42)
                    random.shuffle(img_files)
                    for rfile in img_files[:60]:
                        if len(acquired) >= 35: break
                        try:
                            local_path = hf_hub_download(repo_id=repo_id, filename=rfile, repo_type="dataset")
                            with Image.open(local_path) as img:
                                img.verify()
                                w, h = img.size
                                if w < 100 or h < 100: continue

                            tmp_filename = f"ext_{cls_name}_{random.randint(10000,99999)}.jpg"
                            target_path = os.path.join(out_cls_dir, tmp_filename)
                            with Image.open(local_path) as img:
                                img.convert("RGB").save(target_path, "JPEG", quality=92)

                            final_hash = compute_hash(target_path)
                            if final_hash in train_hashes or final_hash in seen_val_hashes:
                                if os.path.exists(target_path): os.remove(target_path)
                                continue

                            ext_filename = f"ext_{cls_name}_{final_hash[:10]}.jpg"
                            final_target_path = os.path.join(out_cls_dir, ext_filename)
                            if os.path.exists(final_target_path) and final_target_path != target_path:
                                os.remove(target_path)
                            else:
                                os.rename(target_path, final_target_path)

                            seen_val_hashes.add(final_hash)
                            rel_path = f"external/{cls_name}/{ext_filename}"
                            acquired.append([
                                rel_path, cls_name, repo_id, rfile, "True",
                                "External validation image from distinct HuggingFace dataset", final_hash
                            ])
                        except Exception:
                            pass
                except Exception:
                    pass

        # Wikimedia Commons keywords
        if len(acquired) < 35:
            kws = wiki_keywords.get(cls_name, [])
            needed = 35 - len(acquired)
            wiki_rows = fetch_wikimedia(kws, needed, train_hashes, seen_val_hashes, out_cls_dir, cls_name)
            acquired.extend(wiki_rows)

        print(f"Category '{cls_name}': Final total = {len(acquired)} external validation images.")
        manifest_rows.extend(acquired)

    # Save manifest.csv
    with open(VAL_MANIFEST_PATH, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["image_path", "ml_category", "source", "original_category", "verified", "notes", "image_hash"])
        writer.writerows(manifest_rows)

    print(f"\nExternal dataset acquisition complete! Total images: {len(manifest_rows)}")
    print(f"Manifest saved to: {VAL_MANIFEST_PATH}")

if __name__ == "__main__":
    acquire_external_dataset()
