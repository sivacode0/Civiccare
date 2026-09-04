import os
import sys
import unittest
import jwt
from datetime import datetime, timedelta
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backend'))

from backend.main import (
    app, 
    SessionLocal, 
    User, 
    Complaint, 
    StatusHistory, 
    get_password_hash, 
    JWT_SECRET_KEY, 
    JWT_ALGORITHM
)

def create_access_token(user_id: int, email: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(days=1)
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)

class TestPhase5ComplaintTrackingSecurity(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db = SessionLocal()

        # Seed test users
        cls.citizen_a = cls.get_or_create_user("citizen_a_tracking@test.com", "Citizen A", "citizen")
        cls.citizen_b = cls.get_or_create_user("citizen_b_tracking@test.com", "Citizen B", "citizen")
        cls.admin = cls.get_or_create_user("admin_tracking@test.com", "Admin Officer", "admin")

        # Generate tokens
        cls.token_a = create_access_token(cls.citizen_a.id, cls.citizen_a.email, "citizen")
        cls.token_b = create_access_token(cls.citizen_b.id, cls.citizen_b.email, "citizen")
        cls.token_admin = create_access_token(cls.admin.id, cls.admin.email, "admin")

        # Headers
        cls.headers_a = {"Authorization": f"Bearer {cls.token_a}"}
        cls.headers_b = {"Authorization": f"Bearer {cls.token_b}"}
        cls.headers_admin = {"Authorization": f"Bearer {cls.token_admin}"}

        # Seed complaints
        cls.complaint_a = cls.create_test_complaint(cls.citizen_a.id, "Pothole in Main St", "Road Damage", "CC-TEST-0000A")
        cls.complaint_b = cls.create_test_complaint(cls.citizen_b.id, "Garbage accumulation", "Garbage / Waste", "CC-TEST-0000B")

    @classmethod
    def get_or_create_user(cls, email, full_name, role):
        user = cls.db.query(User).filter(User.email == email).first()
        if not user:
            user = User(
                email=email,
                full_name=full_name,
                phone=f"+1555{datetime.utcnow().microsecond:06d}",
                password_hash=get_password_hash("Password123!"),
                role=role,
                is_active=True
            )
            cls.db.add(user)
            cls.db.commit()
            cls.db.refresh(user)
        return user

    @classmethod
    def create_test_complaint(cls, user_id, title, category, ref_num):
        c = cls.db.query(Complaint).filter(Complaint.complaint_number == ref_num).first()
        if not c:
            c = Complaint(
                user_id=user_id,
                complaint_number=ref_num,
                title=title,
                description="Testing complaint tracking security and status history.",
                category=category,
                priority="Medium",
                status="SUBMITTED",
                address="123 Civic Ave",
                is_deleted=False
            )
            cls.db.add(c)
            cls.db.commit()
            cls.db.refresh(c)

            sh = StatusHistory(complaint_id=c.id, status="SUBMITTED", changed_by=user_id)
            cls.db.add(sh)
            cls.db.commit()
        return c

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_01_citizen_a_my_complaints_isolation(self):
        res = self.client.get("/complaints/my", headers=self.headers_a)
        self.assertEqual(res.status_code, 200)
        items = res.json()
        if isinstance(items, dict):
            items = items.get("items", [])
        
        user_ids = {c["userId"] for c in items}
        complaint_numbers = [c["complaint_number"] for c in items]

        self.assertIn(self.complaint_a.complaint_number, complaint_numbers)
        self.assertNotIn(self.complaint_b.complaint_number, complaint_numbers)
        for uid in user_ids:
            self.assertEqual(str(uid), str(self.citizen_a.id))
        print("1. [PASS] Citizen A ONLY sees Citizen A's complaints.")

    def test_02_citizen_b_my_complaints_isolation(self):
        res = self.client.get("/complaints/my", headers=self.headers_b)
        self.assertEqual(res.status_code, 200)
        items = res.json()
        if isinstance(items, dict):
            items = items.get("items", [])
        
        user_ids = {c["userId"] for c in items}
        complaint_numbers = [c["complaint_number"] for c in items]

        self.assertIn(self.complaint_b.complaint_number, complaint_numbers)
        self.assertNotIn(self.complaint_a.complaint_number, complaint_numbers)
        for uid in user_ids:
            self.assertEqual(str(uid), str(self.citizen_b.id))
        print("2. [PASS] Citizen B ONLY sees Citizen B's complaints.")

    def test_03_citizen_cross_access_denied(self):
        # Citizen A tries to view Citizen B's complaint details
        res = self.client.get(f"/complaints/{self.complaint_b.id}", headers=self.headers_a)
        self.assertEqual(res.status_code, 403)
        self.assertIn("Access denied", res.json()["detail"])

        # Citizen B tries to view Citizen A's complaint details
        res2 = self.client.get(f"/complaints/{self.complaint_a.id}", headers=self.headers_b)
        self.assertEqual(res2.status_code, 403)
        self.assertIn("Access denied", res2.json()["detail"])
        print("3. [PASS] Cross-citizen access to complaint detail strictly returns 403 Forbidden.")

    def test_04_unauthenticated_request_denied(self):
        res1 = self.client.get("/complaints/my")
        self.assertIn(res1.status_code, [401, 403])

        res2 = self.client.get(f"/complaints/{self.complaint_a.id}")
        self.assertIn(res2.status_code, [401, 403])
        print("4. [PASS] Unauthenticated access requests are properly blocked.")

    def test_05_admin_access_allowed(self):
        res_a = self.client.get(f"/complaints/{self.complaint_a.id}", headers=self.headers_admin)
        self.assertEqual(res_a.status_code, 200)

        res_b = self.client.get(f"/complaints/{self.complaint_b.id}", headers=self.headers_admin)
        self.assertEqual(res_b.status_code, 200)
        print("5. [PASS] Admin officer can view both complaint records for management.")

    def test_06_status_update_timeline_tracking(self):
        # Admin updates Complaint A status to IN_PROGRESS
        res = self.client.put(
            f"/complaints/{self.complaint_a.id}", 
            json={"status": "IN_PROGRESS"}, 
            headers=self.headers_admin
        )
        self.assertEqual(res.status_code, 200)

        # Citizen A fetches complaint detail
        res_detail = self.client.get(f"/complaints/{self.complaint_a.id}", headers=self.headers_a)
        self.assertEqual(res_detail.status_code, 200)
        data = res_detail.json()

        self.assertEqual(data["status"], "IN_PROGRESS")
        self.assertTrue("timeline" in data)
        self.assertTrue("updates" in data)
        
        # Check timeline stage completion
        stages_done = [item["stage"] for item in data["timeline"] if item["done"]]
        self.assertIn("Submitted", stages_done)
        self.assertIn("In Progress", stages_done)
        print("6. [PASS] Status update correctly generates timeline history entries.")

    def test_07_invalid_complaint_id(self):
        res = self.client.get("/complaints/999999", headers=self.headers_a)
        self.assertEqual(res.status_code, 404)
        print("7. [PASS] Non-existent complaint ID returns 404 Not Found.")

if __name__ == "__main__":
    unittest.main()
