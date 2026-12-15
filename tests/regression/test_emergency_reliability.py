"""
Comprehensive backend regression tests for:
- Emergency creation & notification dispatch
- Multiple distinct emergencies per citizen
- Idempotency on retries / timeouts & concurrent submissions
- Multi-admin WebSocket CRITICAL_ALERT delivery, disconnect/reconnect state, and CRITICAL_ACKNOWLEDGED
- Normal complaints not triggering emergency alerts
- Admin/citizen status & assignment synchronization without duplicate notifications

Runs exclusively against an isolated temp-file SQLite database (never touches civiccare.db).
"""
import os
import tempfile
import secrets
import threading
import pytest
import jwt as pyjwt
from fastapi.testclient import TestClient
from sqlalchemy import text

# Create an isolated temp database BEFORE importing backend.main
_fd, _test_db_path = tempfile.mkstemp(suffix=".db", prefix="emg_rel_test_")
os.close(_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_test_db_path}"
os.environ["CIVICCARE_ENV"] = "test"
os.environ["NODE_ENV"] = "test"

from backend.main import (
    app,
    Base,
    engine,
    SessionLocal,
    User,
    Complaint,
    Notification,
    StatusHistory,
    get_password_hash,
    JWT_SECRET_KEY,
    JWT_ALGORITHM,
)


@pytest.fixture(scope="module", autouse=True)
def setup_isolated_db():
    Base.metadata.create_all(bind=engine)
    with engine.connect() as conn:
        conn.execute(text(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_complaints_user_idempotency "
            "ON complaints (user_id, idempotency_key) "
            "WHERE user_id IS NOT NULL AND idempotency_key IS NOT NULL"
        ))
        conn.execute(text(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_complaints_anon_idempotency "
            "ON complaints (idempotency_key) "
            "WHERE user_id IS NULL AND idempotency_key IS NOT NULL"
        ))
        conn.commit()
    yield
    Base.metadata.drop_all(bind=engine)
    try:
        os.unlink(_test_db_path)
    except Exception:
        pass


@pytest.fixture(scope="module")
def client(setup_isolated_db):
    with TestClient(app) as c:
        yield c


def _make_user(email: str, phone: str, role: str = "citizen"):
    db = SessionLocal()
    try:
        u = User(
            full_name=f"User {email}",
            email=email,
            phone=phone,
            password_hash=get_password_hash("TestPass123!"),
            role=role,
            is_active=True,
            email_verified=True,
        )
        db.add(u)
        db.commit()
        db.refresh(u)
        token = pyjwt.encode(
            {"user_id": u.id, "email": u.email, "role": u.role},
            JWT_SECRET_KEY,
            algorithm=JWT_ALGORITHM,
        )
        return u.id, token
    finally:
        db.close()


@pytest.fixture(scope="module")
def actors(setup_isolated_db):
    # Genuine IDs (not matching regtest_/test_ patterns) so WS broadcast does not suppress
    citizen1_id, citizen1_token = _make_user("citizen.one@civicdomain.org", "9100000001", "citizen")
    citizen2_id, citizen2_token = _make_user("citizen.two@civicdomain.org", "9100000002", "citizen")
    admin1_id, admin1_token = _make_user("admin.one@civicdomain.org", "9100000003", "admin")
    admin2_id, admin2_token = _make_user("admin.two@civicdomain.org", "9100000004", "admin")
    return {
        "citizen1": (citizen1_id, citizen1_token),
        "citizen2": (citizen2_id, citizen2_token),
        "admin1": (admin1_id, admin1_token),
        "admin2": (admin2_id, admin2_token),
    }


def _auth(token: str):
    return {"Authorization": f"Bearer {token}"}


def test_01_new_emergency_and_multiple_distinct_emergencies_per_user(client, actors):
    cid, token = actors["citizen1"]

    res1 = client.post(
        "/emergency-reports",
        json={
            "title": "Emergency: Fire",
            "description": "Transformer fire near Market Rd",
            "category": "Fire",
            "location": "Market Rd",
            "priority": "HIGH",
            "anonymous": False,
            "idempotency_key": f"emg-1-{secrets.token_hex(6)}",
        },
        headers=_auth(token),
    )
    assert res1.status_code == 201, res1.text
    d1 = res1.json()
    assert d1["is_emergency"] is True
    assert d1["priority"] == "CRITICAL"
    assert d1["complaint_number"].startswith("EC-")

    # Second distinct emergency from the SAME user must succeed immediately
    res2 = client.post(
        "/emergency-reports",
        json={
            "title": "Emergency: Gas Leak",
            "description": "Strong gas smell near Elm Street",
            "category": "Gas Leak",
            "location": "Elm Street",
            "priority": "HIGH",
            "anonymous": False,
            "idempotency_key": f"emg-2-{secrets.token_hex(6)}",
        },
        headers=_auth(token),
    )
    assert res2.status_code == 201, res2.text
    d2 = res2.json()
    assert d2["id"] != d1["id"]
    assert d2["complaint_number"] != d1["complaint_number"]
    assert d2["is_emergency"] is True


def test_02_idempotent_retry_and_concurrent_submissions(client, actors):
    cid, token = actors["citizen1"]
    _, token2 = actors["citizen2"]
    shared_key = f"emg-retry-{secrets.token_hex(6)}"
    payload = {
        "title": "Emergency: Medical",
        "description": "Person collapsed near Metro Gate 2",
        "category": "Medical",
        "location": "Metro Gate 2",
        "priority": "HIGH",
        "anonymous": False,
        "idempotency_key": shared_key,
    }

    r1 = client.post("/emergency-reports", json=payload, headers=_auth(token))
    r2 = client.post("/emergency-reports", json=payload, headers=_auth(token))
    assert r1.status_code == 201
    assert r2.status_code == 201
    assert r1.json()["id"] == r2.json()["id"]
    assert r1.json()["complaint_number"] == r2.json()["complaint_number"]

    # Evict memory cache to verify restart-safe DB lookup replay also returns same record
    from backend.main import complaint_idempotency_cache
    complaint_idempotency_cache.cache.pop(f"{cid}:{shared_key}", None)
    r3 = client.post("/emergency-reports", json=payload, headers=_auth(token))
    assert r3.status_code == 201
    assert r3.json()["id"] == r1.json()["id"]
    assert r3.json().get("_idempotent_replay") is True

    # Verify only 1 complaint row and 1 citizen notification were created for that retry
    db = SessionLocal()
    try:
        comp_count = db.query(Complaint).filter(Complaint.idempotency_key == shared_key).count()
        assert comp_count == 1
        notif_count = (
            db.query(Notification)
            .filter(
                Notification.complaint_id == int(r1.json()["id"]),
                Notification.user_id == cid,
                Notification.type == "emergency_created",
            )
            .count()
        )
        assert notif_count == 1
    finally:
        db.close()

    # Concurrent distinct emergency requests must BOTH succeed without complaint_number 409 collisions
    results = []
    errors = []

    def submit_distinct(tok, idx):
        try:
            resp = client.post(
                "/emergency-reports",
                json={
                    "title": f"Emergency: Flood {idx}",
                    "description": f"Severe flooding sector {idx}",
                    "category": "Flood",
                    "location": f"Sector {idx}",
                    "priority": "HIGH",
                    "anonymous": False,
                    "idempotency_key": f"conc-{idx}-{secrets.token_hex(6)}",
                },
                headers=_auth(tok),
            )
            results.append(resp)
        except Exception as exc:
            errors.append(exc)

    t1 = threading.Thread(target=submit_distinct, args=(token, 1))
    t2 = threading.Thread(target=submit_distinct, args=(token2, 2))
    t1.start()
    t2.start()
    t1.join()
    t2.join()
    assert not errors
    assert len(results) == 2
    assert all(r.status_code == 201 for r in results)
    assert results[0].json()["id"] != results[1].json()["id"]


def test_03_multi_admin_ws_delivery_reconnect_sync_ack_and_normal_isolation(client, actors):
    _, citizen_token = actors["citizen2"]
    _, admin1_token = actors["admin1"]
    _, admin2_token = actors["admin2"]

    with client.websocket_connect(f"/ws/admin?token={admin1_token}") as ws1, \
         client.websocket_connect(f"/ws/admin?token={admin2_token}") as ws2:
        # 1. Normal complaint must NOT broadcast CRITICAL_ALERT to admins
        norm_res = client.post(
            "/complaints",
            json={
                "title": "Broken bench in park",
                "description": "Wooden slat needs repair",
                "category": "Other",
                "location": "Central Park",
                "priority": "Low",
                "anonymous": False,
                "idempotency_key": f"norm-{secrets.token_hex(6)}",
            },
            headers=_auth(citizen_token),
        )
        assert norm_res.status_code == 201
        assert norm_res.json()["complaint_number"].startswith("CC-")
        norm_detail = client.get(f"/complaints/{norm_res.json()['id']}", headers=_auth(citizen_token))
        assert norm_detail.status_code == 200
        assert norm_detail.json()["is_emergency"] is False

        # 2. Emergency complaint MUST broadcast CRITICAL_ALERT to BOTH admins
        emg_key = f"ws-emg-{secrets.token_hex(6)}"
        emg_payload = {
            "title": "Emergency: Road Accident",
            "description": "Multi-vehicle collision on Highway 9",
            "category": "Road Accident",
            "location": "Highway 9 Mile 4",
            "priority": "HIGH",
            "anonymous": False,
            "idempotency_key": emg_key,
        }
        emg_res = client.post("/emergency-reports", json=emg_payload, headers=_auth(citizen_token))
        assert emg_res.status_code == 201
        emg_id = int(emg_res.json()["id"])

        msg1 = ws1.receive_json()
        msg2 = ws2.receive_json()
        assert msg1["type"] == "CRITICAL_ALERT"
        assert msg2["type"] == "CRITICAL_ALERT"
        assert msg1["complaint_id"] == emg_id
        assert msg2["complaint_id"] == emg_id

        # 3. Retrying same emergency request must NOT rebroadcast CRITICAL_ALERT
        retry_res = client.post("/emergency-reports", json=emg_payload, headers=_auth(citizen_token))
        assert retry_res.status_code == 201
        assert retry_res.json()["id"] == str(emg_id)

        # 4. Acknowledging broadcasts CRITICAL_ACKNOWLEDGED and persists in DB
        ack_res = client.post(f"/admin/critical-incidents/{emg_id}/acknowledge", headers=_auth(admin1_token))
        assert ack_res.status_code == 200
        ack_msg1 = ws1.receive_json()
        ack_msg2 = ws2.receive_json()
        assert ack_msg1["type"] == "CRITICAL_ACKNOWLEDGED"
        assert ack_msg2["type"] == "CRITICAL_ACKNOWLEDGED"
        assert ack_msg1["complaint_id"] == emg_id

    # Verify reconnect / critical-incidents query shows acknowledged=True and no replay occurs
    crit_res = client.get("/admin/critical-incidents", headers=_auth(admin1_token))
    assert crit_res.status_code == 200
    found = next(i for i in crit_res.json() if i["id"] == emg_id)
    assert found["critical_alert_acknowledged"] is True


def test_04_admin_citizen_status_sync_without_duplicate_notifications(client, actors):
    cid, citizen_token = actors["citizen1"]
    admin_id, admin_token = actors["admin1"]

    emg_res = client.post(
        "/emergency-reports",
        json={
            "title": "Emergency: Power Outage",
            "description": "Hospital feeder outage",
            "category": "Power Outage",
            "location": "North Avenue",
            "priority": "HIGH",
            "anonymous": False,
            "idempotency_key": f"sync-{secrets.token_hex(6)}",
        },
        headers=_auth(citizen_token),
    )
    assert emg_res.status_code == 201
    comp_id = int(emg_res.json()["id"])

    # Update status to IN_PROGRESS
    u1 = client.put(
        f"/admin/complaints/{comp_id}/status",
        json={"status": "IN_PROGRESS", "remarks": "Crew dispatched"},
        headers=_auth(admin_token),
    )
    assert u1.status_code == 200

    # Repeat the exact same status without remark -> must NOT insert duplicate notification
    u2 = client.put(
        f"/admin/complaints/{comp_id}/status",
        json={"status": "IN_PROGRESS"},
        headers=_auth(admin_token),
    )
    assert u2.status_code == 200

    # Repeat identical assign twice -> must NOT insert duplicate notification
    a1 = client.put(
        f"/admin/complaints/{comp_id}/assign",
        json={"assigned_admin_id": admin_id},
        headers=_auth(admin_token),
    )
    a2 = client.put(
        f"/admin/complaints/{comp_id}/assign",
        json={"assigned_admin_id": admin_id},
        headers=_auth(admin_token),
    )
    assert a1.status_code == 200 and a2.status_code == 200

    # Citizen sees updated status immediately via API
    c_detail = client.get(f"/complaints/{comp_id}", headers=_auth(citizen_token))
    assert c_detail.status_code == 200
    assert c_detail.json()["status"] == "ASSIGNED"

    db = SessionLocal()
    try:
        status_notifs = (
            db.query(Notification)
            .filter(
                Notification.complaint_id == comp_id,
                Notification.user_id == cid,
                Notification.type == "status_update",
            )
            .count()
        )
        # Expect exactly 2 status notifications: IN_PROGRESS + ASSIGNED (not 4)
        assert status_notifs == 2
        history_count = db.query(StatusHistory).filter(StatusHistory.complaint_id == comp_id).count()
        # SUBMITTED + IN_PROGRESS + ASSIGNED = 3 (not 5)
        assert history_count == 3
    finally:
        db.close()
