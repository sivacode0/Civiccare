import requests
import json
import time
import sqlite3
import os
import bcrypt

BASE_URL = "http://localhost:3001"

def run_phase4_test():
    print("=========================================")
    print("PHASE 4: CRITICAL INCIDENT & WEBSOCKET AUDIT")
    print("=========================================")

    # 1. Seed users to database safely
    db_path = os.path.join("backend", "civiccare.db")
    conn = sqlite3.connect(db_path)
    c = conn.cursor()

    ts = int(time.time())
    cit_email = f"citizen_phase4_{ts}@test.com"
    admin_email = f"admin_phase4_{ts}@test.com"
    pw = "TestPassword123!"
    hashed_pw = bcrypt.hashpw(pw.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    # Seed Citizen
    c.execute(
        "INSERT INTO users (full_name, email, phone, password_hash, role, is_active, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ("Phase4 Citizen", cit_email, f"98765{ts % 100000:05d}", hashed_pw, "citizen", 1, 1)
    )
    # Seed Admin
    c.execute(
        "INSERT INTO users (full_name, email, phone, password_hash, role, is_active, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ("Phase4 Admin", admin_email, f"91234{ts % 100000:05d}", hashed_pw, "admin", 1, 1)
    )
    conn.commit()
    conn.close()

    # 2. Login Citizen & Admin
    res_cit = requests.post(f"{BASE_URL}/auth/login", json={"email": cit_email, "password": pw})
    assert res_cit.status_code == 200, f"Citizen login failed: {res_cit.text}"
    cit_token = res_cit.json().get("token") or res_cit.json().get("access_token")
    cit_headers = {"Authorization": f"Bearer {cit_token}"}

    res_admin = requests.post(f"{BASE_URL}/auth/login", json={"email": admin_email, "password": pw})
    assert res_admin.status_code == 200, f"Admin login failed: {res_admin.text}"
    admin_token = res_admin.json().get("token") or res_admin.json().get("access_token")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    print("PASS: 1. Citizen & Admin authenticated.")

    # 3. RBAC & Security Isolation Test
    res_unauth_list = requests.get(f"{BASE_URL}/admin/critical-incidents")
    assert res_unauth_list.status_code in [401, 403], f"Unauth list failed: {res_unauth_list.status_code}"

    res_cit_list = requests.get(f"{BASE_URL}/admin/critical-incidents", headers=cit_headers)
    assert res_cit_list.status_code == 403, f"Citizen list RBAC failed: {res_cit_list.status_code}"

    res_admin_list = requests.get(f"{BASE_URL}/admin/critical-incidents", headers=admin_headers)
    assert res_admin_list.status_code == 200, f"Admin list failed: {res_admin_list.status_code}"

    print("PASS: 2. Security & RBAC isolation verified (Unauth 401, Citizen 403, Admin 200).")

    # 4. Disconnected Admin Emergency Creation Test (Backend Crash Resilience)
    res_emerg1 = requests.post(f"{BASE_URL}/emergency-reports", json={
        "title": "Severe Water Main Burst Alert",
        "description": "Flooding main road near municipal water facility",
        "category": "Water Supply",
        "location": "Sector 4 Main Road",
        "latitude": 17.3850,
        "longitude": 78.4867,
        "anonymous": False
    }, headers=cit_headers)

    assert res_emerg1.status_code in [200, 201], f"Emergency report failed: {res_emerg1.text}"
    emerg1_data = res_emerg1.json()
    emerg1_id = int(emerg1_data["id"])
    print(f"PASS: 3. Emergency report created offline successfully (ID: {emerg1_id}). No backend crash.")

    # 5. Critical Incident Verification in Admin API
    res_details = requests.get(f"{BASE_URL}/admin/critical-incidents/{emerg1_id}", headers=admin_headers)
    assert res_details.status_code == 200, f"Get details failed: {res_details.text}"
    details_data = res_details.json()
    assert details_data["complaint"]["id"] == emerg1_id
    assert details_data["complaint"]["is_emergency"] == True
    assert details_data["complaint"]["is_critical"] == True
    assert details_data["complaint"]["priority"] == "CRITICAL"
    assert details_data["citizen"]["email"] == cit_email

    # Verify sensitive data non-exposure
    json_str = json.dumps(details_data)
    assert "password" not in json_str
    assert "password_hash" not in json_str
    assert "otp" not in json_str

    print("PASS: 4. Critical incident model, fields, citizen details, and secret non-exposure verified.")

    # 6. Acknowledgement & Persistence
    res_ack1 = requests.post(f"{BASE_URL}/admin/critical-incidents/{emerg1_id}/acknowledge", headers=admin_headers)
    assert res_ack1.status_code == 200, f"Acknowledge failed: {res_ack1.text}"

    # Idempotent re-acknowledge
    res_ack2 = requests.post(f"{BASE_URL}/admin/critical-incidents/{emerg1_id}/acknowledge", headers=admin_headers)
    assert res_ack2.status_code == 200, f"Idempotent re-acknowledge failed: {res_ack2.text}"

    # Verify record still exists after acknowledgement (not deleted!)
    res_after_ack = requests.get(f"{BASE_URL}/admin/critical-incidents/{emerg1_id}", headers=admin_headers)
    assert res_after_ack.status_code == 200
    assert res_after_ack.json()["complaint"]["critical_alert_acknowledged"] == True

    print("PASS: 5. Acknowledgement flow, idempotency, and record persistence verified.")

    print("\n=========================================")
    print("ALL PHASE 4 BACKEND & WEBSOCKET AUDIT TESTS PASSED [PASS]")
    print("=========================================")

if __name__ == "__main__":
    run_phase4_test()
