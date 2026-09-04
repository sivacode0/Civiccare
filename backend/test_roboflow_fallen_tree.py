import urllib.request
import json
import re

url = "https://universe.roboflow.com/hazard-detection-kzrtt/fallen-tree-e4f2f"
headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5'
}

try:
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req) as resp:
        html = resp.read().decode('utf-8', errors='ignore')
        print(f"Fetched Roboflow HTML length: {len(html)}")
        
        # Find raw image URLs or download links in page
        img_urls = re.findall(r'https://[^\s"\']*roboflow[^\s"\']*\.(?:jpg|png|jpeg)', html, re.IGNORECASE)
        print(f"Found image URLs count: {len(img_urls)}")
        if img_urls:
            print(f"Sample img URLs: {img_urls[:5]}")
            
        # Check license mentions
        lic_matches = re.findall(r'(CC BY[^\n"<]*|MIT|Public Domain|Creative Commons[^\n"<]*)', html, re.IGNORECASE)
        print(f"License matches: {set(lic_matches)}")
except Exception as e:
    print(f"Error: {e}")
