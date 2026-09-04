import os
import sys
import unittest
from datetime import datetime, timedelta

# Add backend directory to sys.path
backend_path = os.path.join(os.path.dirname(__file__), 'backend')
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

import jwt

from fastapi.testclient import TestClient
from backend.main import (
    app, 
    SessionLocal, 
    User, 
    Complaint, 
    StatusHistory, 
    AdminRemark,
    get_password_hash, 
    JWT_SECRET_KEY,
    JWT_ALGORITHM,
    get_department_for_category,
    calculate_sla_due_date,
    get_sla_status
)

client = TestClient(app)

class TestFinalSystemAudit(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = SessionLocal()
        
        # 1. Setup test citizen
        ts = int(datetime.utcnow().timestamp())
        cls.citizen_email = f"citizen_audit_{ts}@civiccare.com"
        cls.citizen_user = User(
            full_name="Audit Citizen User",
            email=cls.citizen_email,
            phone=f"987{ts % 10000000:07d}",
            password_hash=get_password_hash("password123"),
            role="citizen",
            is_active=True,
            email_verified=True
        )
        cls.db.add(cls.citizen_user)
        
        # 2. Setup second citizen for isolation tests
        cls.other_citizen_email = f"citizen_other_{ts}@civiccare.com"
        cls.other_citizen_user = User(
            full_name="Other Citizen User",
            email=cls.other_citizen_email,
            phone=f"988{ts % 10000000:07d}",
            password_hash=get_password_hash("password123"),
            role="citizen",
            is_active=True,
            email_verified=True
        )
        cls.db.add(cls.other_citizen_user)

        # 3. Setup test admin officer
        cls.admin_email = f"admin_officer_{ts}@civiccare.com"
        cls.admin_user = User(
            full_name="Municipal Admin Officer",
            email=cls.admin_email,
            phone=f"999{ts % 10000000:07d}",
            password_hash=get_password_hash("adminpass123"),
            role="admin",
            is_active=True,
            email_verified=True
        )
        cls.db.add(cls.admin_user)
        cls.db.commit()
        cls.db.refresh(cls.citizen_user)
        cls.db.refresh(cls.other_citizen_user)
        cls.db.refresh(cls.admin_user)

        exp = datetime.utcnow() + timedelta(days=1)
        cls.citizen_token = jwt.encode({"sub": cls.citizen_email, "user_id": cls.citizen_user.id, "email": cls.citizen_email, "role": "citizen", "exp": exp}, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
        cls.other_citizen_token = jwt.encode({"sub": cls.other_citizen_email, "user_id": cls.other_citizen_user.id, "email": cls.other_citizen_email, "role": "citizen", "exp": exp}, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
        cls.admin_token = jwt.encode({"sub": cls.admin_email, "user_id": cls.admin_user.id, "email": cls.admin_email, "role": "admin", "exp": exp}, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)

    @classmethod
    def tearDownClass(cls):
        try:
            cls.db.query(StatusHistory).delete()
            cls.db.query(AdminRemark).delete()
            cls.db.query(Complaint).filter(Complaint.user_id.in_([cls.citizen_user.id, cls.other_citizen_user.id])).delete()
            cls.db.query(User).filter(User.id.in_([cls.citizen_user.id, cls.other_citizen_user.id, cls.admin_user.id])).delete()
            cls.db.commit()
        except Exception as e:
            print(f"[TEARDOWN NOTICE] {e}")
        finally:
            cls.db.close()

    def test_01_department_and_sla_helper_logic(self):
        """Audit category-to-department mapping and SLA due-date calculation."""
        dept_road = get_department_for_category("Road Damage")
        self.assertEqual(dept_road, "Roads & Infrastructure")
        
        dept_garbage = get_department_for_category("Garbage / Waste")
        self.assertEqual(dept_garbage, "Sanitation & Waste")

        now = datetime.utcnow()
        due_critical = calculate_sla_due_date(now, "CRITICAL", is_emergency=False)
        self.assertAlmostEqual((due_critical - now).total_seconds(), 4 * 3600, delta=10)

        due_high = calculate_sla_due_date(now, "HIGH", is_emergency=False)
        self.assertAlmostEqual((due_high - now).total_seconds(), 24 * 3600, delta=10)

        due_low = calculate_sla_due_date(now, "LOW", is_emergency=False)
        self.assertAlmostEqual((due_low - now).total_seconds(), 120 * 3600, delta=10)

        # Audit SLA status check
        sla_on_time = get_sla_status(now + timedelta(hours=20), "IN_PROGRESS")
        self.assertEqual(sla_on_time, "ON TIME")

        sla_due_soon = get_sla_status(now + timedelta(hours=5), "IN_PROGRESS")
        self.assertEqual(sla_due_soon, "DUE SOON")

        sla_overdue = get_sla_status(now - timedelta(hours=2), "IN_PROGRESS")
        self.assertEqual(sla_overdue, "OVERDUE")

    def test_02_complaint_creation_with_department_assignment(self):
        """Audit citizen complaint submission and auto-assignment of municipal department."""
        headers = {"Authorization": f"Bearer {self.citizen_token}"}
        payload = {
            "title": "Audit Water Pipeline Burst",
            "description": "Clean water leakage near central station.",
            "category": "Water Supply",
            "priority": "HIGH",
            "location": "Central Station, Ward 4",
            "latitude": 12.9716,
            "longitude": 77.5946
        }
        res = client.post("/complaints", json=payload, headers=headers)
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertIn("complaint_number", data)
        complaint_id = int(data["id"])

        # Fetch detail and verify department & SLA fields
        res_detail = client.get(f"/complaints/{complaint_id}", headers=headers)
        self.assertEqual(res_detail.status_code, 200)
        detail_data = res_detail.json()
        self.assertEqual(detail_data["department"], "Water & Drainage")
        self.assertEqual(detail_data["priority"], "HIGH")
        self.assertIsNotNone(detail_data["due_date"])
        self.assertEqual(detail_data["sla_status"], "ON TIME")

    def test_03_admin_officer_and_department_management(self):
        """Audit Admin workflow for assigning officer, updating department/priority, and adding remarks."""
        headers_cit = {"Authorization": f"Bearer {self.citizen_token}"}
        headers_admin = {"Authorization": f"Bearer {self.admin_token}"}

        # 1. Citizen creates complaint
        payload = {
            "title": "Broken Streetlight Night Safety",
            "description": "Street lights unoperational on main street.",
            "category": "Street Light",
            "priority": "Medium",
            "location": "Main Street Ward 12"
        }
        res = client.post("/complaints", json=payload, headers=headers_cit)
        complaint_id = int(res.json()["id"])

        # 2. Admin assigns officer, department, updates status and priority, and leaves remark
        update_payload = {
            "status": "ASSIGNED",
            "department": "Electricity & Lighting",
            "priority": "HIGH",
            "assigned_admin_id": self.admin_user.id,
            "remark": "Inspection team dispatched to site."
        }
        res_update = client.put(f"/complaints/{complaint_id}", json=update_payload, headers=headers_admin)
        self.assertEqual(res_update.status_code, 200)

        # 3. Citizen fetches detail and verifies officer assignment and remark
        res_detail = client.get(f"/complaints/{complaint_id}", headers=headers_cit)
        self.assertEqual(res_detail.status_code, 200)
        detail = res_detail.json()
        self.assertEqual(detail["status"], "ASSIGNED")
        self.assertEqual(detail["department"], "Electricity & Lighting")
        self.assertEqual(detail["assigned_officer"]["name"], self.admin_user.full_name)
        self.assertTrue(len(detail["remarks"]) >= 1)
        self.assertEqual(detail["remarks"][0]["remark"], "Inspection team dispatched to site.")

    def test_04_rbac_security_isolation(self):
        """Audit RBAC security: non-admins cannot assign officers or alter status."""
        headers_other = {"Authorization": f"Bearer {self.other_citizen_token}"}
        headers_admin = {"Authorization": f"Bearer {self.admin_token}"}

        # Create complaint under citizen 1
        res = client.post("/complaints", json={
            "title": "Security Check Waste Dump",
            "description": "Unauthorized waste dump.",
            "category": "Garbage / Waste",
            "location": "Block 9"
        }, headers={"Authorization": f"Bearer {self.citizen_token}"})
        complaint_id = int(res.json()["id"])

        # Citizen 2 attempts to view Citizen 1's complaint -> 403 FORBIDDEN
        res_view = client.get(f"/complaints/{complaint_id}", headers=headers_other)
        self.assertEqual(res_view.status_code, 403)

        # Citizen 2 attempts to update status -> 403 FORBIDDEN
        res_admin_action = client.put(f"/complaints/{complaint_id}", json={"status": "RESOLVED"}, headers=headers_other)
        self.assertEqual(res_admin_action.status_code, 403)

    def test_05_admin_dashboard_kpis_and_department_workload(self):
        """Audit Admin Dashboard API for actionable KPIs and department breakdown."""
        headers_admin = {"Authorization": f"Bearer {self.admin_token}"}
        res = client.get("/admin/dashboard", headers=headers_admin)
        self.assertEqual(res.status_code, 200)
        stats = res.json()
        self.assertIn("totalUsers", stats)
        self.assertIn("totalComplaints", stats)
        self.assertIn("byStatus", stats)
        self.assertIn("byDepartment", stats)
        self.assertIn("slaPerformance", stats)



if __name__ == "__main__":
    unittest.main()
