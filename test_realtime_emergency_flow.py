import asyncio
import json
import websockets
import requests
import sys

BASE_URL = "http://localhost:3001"
WS_URL = "ws://localhost:3001/ws/admin"

def main():
    print("=========================================")
    print("REAL-TIME EMERGENCY ALERT WEBSOCKET FLOW")
    print("=========================================")

    # 1. Admin Login
    print("\n1. Logging in as Admin...")
    admin_login_res = requests.post(f"{BASE_URL}/auth/login", json={
        "email": "admin@civiccare.com",
        "password": "Admin@123"
    })
    if admin_login_res.status_code != 200:
        print(f"FAILED: Admin login failed: {admin_login_res.status_code} {admin_login_res.text}")
        sys.exit(1)
    
    admin_token = admin_login_res.json().get("token")
    print(f"PASS: Admin authenticated. Token received.")

    # 2. Citizen Login / Register
    print("\n2. Registering/Logging in as Citizen...")
    import time
    ts = int(time.time())
    email = f"citizen_rt_{ts}@civiccare.org"
    reg_res = requests.post(f"{BASE_URL}/auth/register", json={
        "full_name": f"Citizen Realtime {ts}",
        "email": email,
        "phone": f"987{ts % 10000000:07d}",
        "password": "Password123!",
        "city": "Metro City"
    })
    print(f"REG RES: {reg_res.status_code} {reg_res.text}")
    otp = reg_res.json().get("dev_otp") or reg_res.json().get("otp") or "123456"
    ver_res = requests.post(f"{BASE_URL}/auth/register/verify-otp", json={
        "email": email,
        "otp": str(otp)
    })
    print(f"VER RES: {ver_res.status_code} {ver_res.text}")
    login_res = requests.post(f"{BASE_URL}/auth/login", json={
        "email": email,
        "password": "Password123!"
    })
    citizen_token = login_res.json().get("token")
    print(f"PASS: Citizen authenticated. Email: {email}, Token length: {len(citizen_token or '')}")

    # 3. Test Async WebSocket Listener + Emergency Creation
    async def run_ws_test():
        url = f"{WS_URL}?token={admin_token}"
        print(f"\n3. Connecting Admin WebSocket to: {url}")

        async with websockets.connect(url) as ws:
            print("PASS: Admin WebSocket connected successfully!")

            # Trigger emergency report creation in a separate task
            await asyncio.sleep(0.5)
            print("\n4. Submitting Emergency Report from Citizen...")
            emerg_res = requests.post(
                f"{BASE_URL}/emergency-reports",
                json={
                    "title": "Severe Gas Leak & Explosion Hazard",
                    "description": "Gas smell leaking heavily near municipal main pipeline.",
                    "category": "Emergency",
                    "priority": "CRITICAL",
                    "location": "Sector 14 Main Junction",
                    "anonymous": False
                },
                headers={"Authorization": f"Bearer {citizen_token}"}
            )

            if emerg_res.status_code != 201:
                print(f"FAILED: Emergency submission failed: {emerg_res.status_code} {emerg_res.text}")
                sys.exit(1)

            emerg_data = emerg_res.json()
            complaint_id = int(emerg_data["id"])
            print(f"PASS: Emergency report submitted. ID: {complaint_id}, Complaint Number: {emerg_data.get('complaint_number')}")

            # Listen for CRITICAL_ALERT message
            print("\n5. Listening for CRITICAL_ALERT WebSocket event...")
            msg_raw = await asyncio.wait_for(ws.recv(), timeout=5.0)
            msg = json.loads(msg_raw)
            print(f"RECEIVED MSG: {json.dumps(msg, indent=2)}")

            assert msg.get("type") == "CRITICAL_ALERT", f"Expected CRITICAL_ALERT, got {msg.get('type')}"
            assert msg.get("complaint_id") == complaint_id, "Complaint ID mismatch"
            assert msg.get("citizen") is not None, "Citizen metadata missing"
            print("PASS: Real-time CRITICAL_ALERT event received over WebSocket with complete metadata!")

            # 6. Acknowledge Incident
            print("\n6. Acknowledging Critical Incident as Admin...")
            ack_res = requests.post(
                f"{BASE_URL}/admin/critical-incidents/{complaint_id}/acknowledge",
                headers={"Authorization": f"Bearer {admin_token}"}
            )
            assert ack_res.status_code == 200, f"Acknowledgement failed: {ack_res.status_code}"
            print("PASS: Incident acknowledged.")

            # Listen for CRITICAL_ACKNOWLEDGED message
            print("\n7. Listening for CRITICAL_ACKNOWLEDGED WebSocket event...")
            ack_msg_raw = await asyncio.wait_for(ws.recv(), timeout=5.0)
            ack_msg = json.loads(ack_msg_raw)
            print(f"RECEIVED ACK MSG: {json.dumps(ack_msg, indent=2)}")
            assert ack_msg.get("type") == "CRITICAL_ACKNOWLEDGED", f"Expected CRITICAL_ACKNOWLEDGED, got {ack_msg.get('type')}"
            print("PASS: Real-time CRITICAL_ACKNOWLEDGED event received over WebSocket!")

    asyncio.run(run_ws_test())
    print("\n=========================================")
    print("ALL REAL-TIME WEBSOCKET FLOW CHECKS PASSED [PASS]")
    print("=========================================")

if __name__ == "__main__":
    main()
