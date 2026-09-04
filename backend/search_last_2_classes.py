from huggingface_hub import HfApi, hf_hub_download
import pyarrow.parquet as pq

api = HfApi()

terms = [
    "streetlight",
    "street light",
    "streetlamp",
    "lamp",
    "tree",
    "fallen tree",
    "tree damage",
    "deforestation",
    "wood",
    "log"
]

print("=== SEARCHING HF FOR BROKEN_STREETLIGHT AND FALLEN_TREE ===\n")

for t in terms:
    try:
        results = list(api.list_datasets(search=t, limit=15))
        print(f"Term '{t}': Found {len(results)} datasets")
        for ds in results:
            repo_id = ds.id
            tags = ds.tags or []
            license_tag = [tag.replace('license:', '') for tag in tags if tag.startswith('license:')]
            lic = license_tag[0] if license_tag else "Unspecified"
            print(f"   - {repo_id:<55} | Lic: {lic}")
    except Exception as e:
        print(f"   - Failed for '{t}': {e}")
