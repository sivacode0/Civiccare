import os
import zipfile
import urllib.request
import io
from PIL import Image

ZIP_URL = "https://zenodo.org/records/14833532/files/flooded_cars.zip?download=1"
CACHE_PATH = "backend/ml_dataset/source_cache/flooded_cars.zip"

print("=== DOWNLOADING STURM-FLOODDEPTH ZIP FROM ZENODO (CC BY 4.0) ===")
os.makedirs("backend/ml_dataset/source_cache", exist_ok=True)

if not os.path.exists(CACHE_PATH):
    req = urllib.request.Request(ZIP_URL, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
    with urllib.request.urlopen(req) as resp, open(CACHE_PATH, "wb") as out_f:
        shutil_copy = resp.read()
        out_f.write(shutil_copy)
    print("Download complete.")
else:
    print("Cache file exists.")

z = zipfile.ZipFile(CACHE_PATH)
img_members = [m for m in z.namelist() if m.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
print(f"Total image files in ZIP: {len(img_members)}")

for m in img_members[:5]:
    img_b = z.read(m)
    with Image.open(io.BytesIO(img_b)) as pil_img:
        print(f"  Decoded: {m} | size: {pil_img.size} | format: {pil_img.format}")
