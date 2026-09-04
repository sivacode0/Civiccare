from huggingface_hub import HfApi, hf_hub_download
import pyarrow.parquet as pq
import io
from PIL import Image

api = HfApi()

test_repos = [
    ("AmanS/Flood_Detection_Dataset", "Water_Leakage_Flooding"),
    ("dmedhi/flood-detection", "Water_Leakage_Flooding"),
    ("Ubaidbhat/CarAccidentLaw", "Road_Accident"),
    ("TornikeO/CarAccidents", "Road_Accident"),
    ("Ryukijano/car-crash-detection", "Road_Accident"),
    ("keremberke/traffic-accident-detection", "Road_Accident"),
    ("keremberke/tree-detection", "Fallen_Tree"),
    ("keremberke/infrastructure-damage", "Damaged_Infrastructure"),
]

print("=== CHECKING SPECIFIC REPOS FOR MISSING CLASSES ===\n")

for repo, cat in test_repos:
    try:
        files = api.list_repo_files(repo, repo_type="dataset")
        img_files = [f for f in files if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
        pq_files = [f for f in files if f.endswith('.parquet')]
        print(f"Repo: {repo:<45} | Cat: {cat:<24} | Total Files: {len(files):<5} | Direct Imgs: {len(img_files):<5} | Parquets: {len(pq_files):<5}")
    except Exception as e:
        print(f"Repo: {repo:<45} | Cat: {cat:<24} | FAILED ({e})")
