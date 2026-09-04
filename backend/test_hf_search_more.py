from huggingface_hub import HfApi, hf_hub_download
import pyarrow.parquet as pq
import io
from PIL import Image

api = HfApi()

terms = [
    "flood",
    "water",
    "accident",
    "crash",
    "tree",
    "damage",
    "infrastructure",
    "street"
]

print("=== DEEP SEARCH OF OPEN HF DATASETS ===\n")

for t in terms:
    try:
        datasets = list(api.list_datasets(search=t, limit=15))
        print(f"Term '{t}': Found {len(datasets)} datasets")
        for ds in datasets[:8]:
            repo_id = ds.id
            tags = ds.tags or []
            license_tag = [tag.replace('license:', '') for tag in tags if tag.startswith('license:')]
            lic = license_tag[0] if license_tag else "Unspecified"
            print(f"   - {repo_id:<55} | Lic: {lic}")
    except Exception as e:
        print(f"   - Failed for {t}: {e}")
