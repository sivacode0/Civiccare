import requests
import io

print("0. Logging in")
login_resp = requests.post("http://localhost:3001/auth/login", json={"email": "user@civic.com", "password": "password123"})
token = login_resp.json()["token"]

print("\n1. Uploading dummy photo to /complaints/upload-image")
image_data = b"fake image bytes for testing"
files = {'complaintImage': ('testphoto.jpg', image_data, 'image/jpeg')}
headers = {'Authorization': f'Bearer {token}'}
upload_resp = requests.post("http://localhost:3001/complaints/upload-image", files=files, headers=headers)
print("HTTP status:", upload_resp.status_code)
image_url = upload_resp.json().get("image_url")
print("API photo URL:", image_url)

print("\n2. Getting full LAN URL for the image")
final_url = "http://localhost:3001" + image_url
print("Final constructed image URL:", final_url)

print("\n3. Requesting that exact image URL")
img_resp = requests.get(final_url)
print("HTTP status:", img_resp.status_code)
if img_resp.status_code == 200:
    print("Valid image content length:", len(img_resp.content))
    if img_resp.content == image_data:
        print("Image content matches exactly!")
else:
    print("Failed to fetch image:", img_resp.text)
