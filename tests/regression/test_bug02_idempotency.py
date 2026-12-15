"""
BUG-02 Regression Tests - Backend-enforced idempotency for complaint submissions.

Uses an isolated temp-file SQLite database. Never touches civiccare.db.
Run with:  python -m pytest tests/regression/test_bug02_idempotency.py -v
"""
import os
import sys
import hashlib
import secrets
import threading
import tempfile

import pytest

# Ensure backend module is importable
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

# Create an isolated temp database BEFORE importing the backend
_test_db_fd, _test_db_path = tempfile.mkstemp(suffix=".db", prefix="bug02_test_")
os.close(_test_db_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_test_db_path}"
os.environ["CIVICCARE_ENV"] = "test"
os.environ["NODE_ENV"] = "test"

from backend.main import (
    app, Base, engine, SessionLocal, User, Complaint,
    complaint_idempotency_cache,
    get_password_hash, JWT_SECRET_KEY, JWT_ALGORITHM,
)
import jwt as pyjwt
from fastapi.testclient import TestClient
from sqlalchemy import text


# ---- Fixtures ----

@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    """Create all tables in the temp DB, tear down after."""
    Base.metadata.create_all(bind=engine)
    # Create the partial unique index for idempotency
    try:
        with engine.connect() as conn:
            conn.execute(text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_complaints_user_idempotency "
                "ON complaints (user_id, idempotency_key) "
                "WHERE idempotency_key IS NOT NULL"
            ))
            conn.commit()
    except Exception:
        pass
    yield
    Base.metadata.drop_all(bind=engine)
    # Clean up temp file
    try:
        os.unlink(_test_db_path)
    except Exception:
        pass


@pytest.fixture(scope="module")
def client(setup_test_db):
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def citizen_token(setup_test_db):
    """Create a citizen user and return (token, user_id)."""
    db = SessionLocal()
    try:
        user = User(
            full_name="Test Citizen",
            email="bug02_citizen@test.com",
            phone="9000000001",
            password_hash=get_password_hash("TestPass123!"),
            role="citizen",
            is_active=True,
            email_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        token = pyjwt.encode(
            {"user_id": user.id, "email": user.email, "role": user.role},
            JWT_SECRET_KEY,
            algorithm=JWT_ALGORITHM,
        )
        return token, user.id
    finally:
        db.close()


@pytest.fixture(scope="module")
def citizen2_token(setup_test_db):
    """A second citizen for cross-user isolation tests."""
    db = SessionLocal()
    try:
        user = User(
            full_name="Other Citizen",
            email="bug02_citizen2@test.com",
            phone="9000000002",
            password_hash=get_password_hash("TestPass123!"),
            role="citizen",
            is_active=True,
            email_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        token = pyjwt.encode(
            {"user_id": user.id, "email": user.email, "role": user.role},
            JWT_SECRET_KEY,
            algorithm=JWT_ALGORITHM,
        )
        return token, user.id
    finally:
        db.close()


def make_headers(token):
    return {"Authorization": f"Bearer {token}"}


def base_payload(**overrides):
    return {
        "title": "Road pothole near school",
        "description": "Large pothole causing accidents near the school entrance.",
        "category": "Road Damage",
        "location": "Main Street, Ward 4",
        "priority": "Medium",
        "anonymous": False,
        **overrides,
    }


# ---- TC-01: Single submission ----
class TestSingleSubmission:
    def test_creates_one_complaint(self, client, citizen_token):
        token, _ = citizen_token
        key = f"single-{secrets.token_hex(8)}"
        resp = client.post("/complaints", json=base_payload(idempotency_key=key),
                           headers=make_headers(token))
        assert resp.status_code == 201, resp.text
        data = resp.json()
        assert "id" in data
        assert "complaint_number" in data

        db = SessionLocal()
        try:
            count = db.query(Complaint).filter(Complaint.idempotency_key == key).count()
            assert count == 1
        finally:
            db.close()


# ---- TC-02: Retry with same key ----
class TestIdempotencyRetry:
    def test_retry_returns_same_result(self, client, citizen_token):
        token, _ = citizen_token
        key = f"retry-{secrets.token_hex(8)}"
        payload = base_payload(idempotency_key=key)

        r1 = client.post("/complaints", json=payload, headers=make_headers(token))
        assert r1.status_code == 201
        d1 = r1.json()

        r2 = client.post("/complaints", json=payload, headers=make_headers(token))
        assert r2.status_code in (200, 201)
        d2 = r2.json()

        assert d1["complaint_number"] == d2["complaint_number"]
        assert d1["id"] == d2["id"]

        db = SessionLocal()
        try:
            count = db.query(Complaint).filter(Complaint.idempotency_key == key).count()
            assert count == 1
        finally:
            db.close()


# ---- TC-03: Concurrent duplicates ----
class TestConcurrentDuplicates:
    def test_concurrent_same_key(self, client, citizen_token):
        token, _ = citizen_token
        key = f"concurrent-{secrets.token_hex(8)}"
        payload = base_payload(idempotency_key=key)
        complaint_idempotency_cache.cache.pop(key, None)

        results = []

        def submit():
            try:
                r = client.post("/complaints", json=payload, headers=make_headers(token))
                results.append(r.status_code)
            except Exception:
                pass

        threads = [threading.Thread(target=submit) for _ in range(5)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        db = SessionLocal()
        try:
            count = db.query(Complaint).filter(Complaint.idempotency_key == key).count()
            assert count == 1, f"Concurrent requests created {count} complaints instead of 1"
        finally:
            db.close()


# ---- TC-04: Different key creates new complaint ----
class TestNewKeyCreatesNew:
    def test_different_keys(self, client, citizen_token):
        token, _ = citizen_token
        key1 = f"newk-a-{secrets.token_hex(8)}"
        key2 = f"newk-b-{secrets.token_hex(8)}"

        r1 = client.post("/complaints", json=base_payload(idempotency_key=key1),
                         headers=make_headers(token))
        r2 = client.post("/complaints", json=base_payload(idempotency_key=key2),
                         headers=make_headers(token))

        assert r1.status_code == 201
        assert r2.status_code == 201
        assert r1.json()["complaint_number"] != r2.json()["complaint_number"]


# ---- TC-05: Payload mismatch preserves original ----
class TestPayloadMismatch:
    def test_returns_original(self, client, citizen_token):
        token, _ = citizen_token
        key = f"mismatch-{secrets.token_hex(8)}"

        r1 = client.post("/complaints",
                         json=base_payload(idempotency_key=key, title="Original Title"),
                         headers=make_headers(token))
        assert r1.status_code == 201
        orig_num = r1.json()["complaint_number"]

        r2 = client.post("/complaints",
                         json=base_payload(idempotency_key=key, title="Altered Title"),
                         headers=make_headers(token))
        assert r2.status_code in (200, 201)
        assert r2.json()["complaint_number"] == orig_num

        db = SessionLocal()
        try:
            stored = db.query(Complaint).filter(Complaint.idempotency_key == key).first()
            assert stored.title == "Original Title"
        finally:
            db.close()


# ---- TC-06: Timeout retry (cache cleared) ----
class TestTimeoutRetry:
    def test_post_commit_retry(self, client, citizen_token):
        token, _ = citizen_token
        key = f"timeout-{secrets.token_hex(8)}"

        r1 = client.post("/complaints", json=base_payload(idempotency_key=key),
                         headers=make_headers(token))
        assert r1.status_code == 201

        # Clear cache to simulate server restart
        complaint_idempotency_cache.cache.pop(key, None)

        r2 = client.post("/complaints", json=base_payload(idempotency_key=key),
                         headers=make_headers(token))
        assert r2.status_code in (200, 201)
        assert r2.json()["complaint_number"] == r1.json()["complaint_number"]

        db = SessionLocal()
        try:
            count = db.query(Complaint).filter(Complaint.idempotency_key == key).count()
            assert count == 1
        finally:
            db.close()


# ---- TC-07: Emergency report idempotency ----
class TestEmergencyIdempotency:
    def test_emergency_retry_no_duplicate(self, client, citizen_token):
        token, _ = citizen_token
        key = f"emg-{secrets.token_hex(8)}"
        payload = base_payload(idempotency_key=key, title="Gas leak",
                               category="Public Safety")

        r1 = client.post("/emergency-reports", json=payload, headers=make_headers(token))
        assert r1.status_code == 201

        complaint_idempotency_cache.cache.pop(key, None)

        r2 = client.post("/emergency-reports", json=payload, headers=make_headers(token))
        assert r2.status_code in (200, 201)
        assert r2.json()["complaint_number"] == r1.json()["complaint_number"]

        db = SessionLocal()
        try:
            count = db.query(Complaint).filter(Complaint.idempotency_key == key).count()
            assert count == 1
        finally:
            db.close()


# ---- TC-08: Anonymous tracking token preserved ----
class TestAnonymousTracking:
    def test_anonymous_returns_token(self, client, citizen_token):
        token, _ = citizen_token
        key = f"anon-{secrets.token_hex(8)}"
        r = client.post("/complaints",
                        json=base_payload(idempotency_key=key, anonymous=True),
                        headers=make_headers(token))
        assert r.status_code == 201
        data = r.json()
        assert "tracking_token" in data
        assert len(data["tracking_token"]) > 0

        db = SessionLocal()
        try:
            complaint = db.query(Complaint).filter(Complaint.idempotency_key == key).first()
            assert complaint.user_id is None
            assert complaint.tracking_token_hash is not None
            expected_hash = hashlib.sha256(data["tracking_token"].encode()).hexdigest()
            assert complaint.tracking_token_hash == expected_hash
        finally:
            db.close()


# ---- TC-09: Cross-user key isolation ----
class TestCrossUserIsolation:
    def test_same_key_different_users(self, client, citizen_token, citizen2_token):
        token1, uid1 = citizen_token
        token2, uid2 = citizen2_token
        key = f"crossuser-{secrets.token_hex(8)}"

        r1 = client.post("/complaints",
                         json=base_payload(idempotency_key=key, title="User1"),
                         headers=make_headers(token1))
        r2 = client.post("/complaints",
                         json=base_payload(idempotency_key=key, title="User2"),
                         headers=make_headers(token2))

        assert r1.status_code == 201
        assert r2.status_code == 201
        assert r1.json()["complaint_number"] != r2.json()["complaint_number"]


# ---- TC-10: No key still works ----
class TestNoKeySubmission:
    def test_no_idempotency_key(self, client, citizen_token):
        token, _ = citizen_token
        payload = {
            "title": "Streetlight broken",
            "description": "Streetlight is out on Park Avenue.",
            "category": "Street Light",
            "location": "Park Avenue, Ward 2",
            "priority": "Low",
            "anonymous": False,
        }
        r = client.post("/complaints", json=payload, headers=make_headers(token))
        assert r.status_code == 201
        assert "complaint_number" in r.json()


# ---- TC-11: Auth regression guard ----
class TestAuthorizationIntact:
    def test_no_token_rejected(self, client):
        r = client.post("/complaints", json=base_payload())
        assert r.status_code in (401, 403)

    def test_invalid_token_rejected(self, client):
        r = client.post("/complaints", json=base_payload(),
                        headers={"Authorization": "Bearer invalid.token.here"})
        assert r.status_code in (401, 403)


# ---- TC-12: Listing and stats regression ----
class TestListingAndStats:
    def test_my_complaints(self, client, citizen_token):
        token, _ = citizen_token
        r = client.get("/complaints/my", headers=make_headers(token))
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_stats_endpoint(self, client, citizen_token):
        token, _ = citizen_token
        r = client.get("/stats", headers=make_headers(token))
        assert r.status_code == 200
