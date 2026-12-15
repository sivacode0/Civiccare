"""
Regression tests for CivicCare 8-class AI image classification and API hardening.

Uses an isolated temp-file SQLite database. Never touches civiccare.db or civiccare_test.db.
Run with:  py -m pytest tests/regression/test_ai_classifier_8class.py -v
"""
import atexit
import csv
import io
import os
import sys
import tempfile

import jwt as pyjwt
import pytest
from PIL import Image, ImageFilter

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BACKEND_DIR = os.path.join(REPO_ROOT, "backend")
sys.path.insert(0, REPO_ROOT)
sys.path.insert(0, BACKEND_DIR)

# Isolated temp DB BEFORE importing backend.main
_tmp_fd, _tmp_db_path = tempfile.mkstemp(suffix=".db", prefix="ai_8class_audit_")
os.close(_tmp_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db_path.replace(os.sep, '/')}"
os.environ["CIVICCARE_ENV"] = "test"
os.environ["NODE_ENV"] = "test"

import ai_classifier as ac  # noqa: E402
import backend.main as backend_main  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402


def _cleanup_temp_db():
    try:
        backend_main.engine.dispose()
    except Exception:
        pass
    try:
        if os.path.exists(_tmp_db_path):
            os.remove(_tmp_db_path)
    except Exception:
        pass


atexit.register(_cleanup_temp_db)


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    backend_main.Base.metadata.create_all(bind=backend_main.engine)
    yield
    backend_main.Base.metadata.drop_all(bind=backend_main.engine)
    _cleanup_temp_db()


client = TestClient(backend_main.app)


def _make_token(user_id: int = 999, email: str = "ai_citizen_test@example.com", role: str = "citizen") -> str:
    return pyjwt.encode(
        {"user_id": user_id, "email": email, "role": role, "exp": 9999999999},
        backend_main.JWT_SECRET_KEY,
        algorithm=backend_main.JWT_ALGORITHM,
    )


def _auth_headers(user_id: int = 999, email: str = "ai_citizen_test@example.com") -> dict[str, str]:
    return {"Authorization": f"Bearer {_make_token(user_id=user_id, email=email)}"}


def _make_jpeg_bytes(color=(120, 140, 160), size=(224, 224)) -> bytes:
    img = Image.new("RGB", size, color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def _pick_one_test_image_per_class() -> dict[str, str]:
    manifest = os.path.join(
        REPO_ROOT,
        "CivicCare ML Datasets",
        "training_8class",
        "split_manifest_8class.csv",
    )
    if not os.path.exists(manifest):
        pytest.skip("8-class split manifest not present in workspace")
    samples: dict[str, str] = {}
    with open(manifest, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row.get("split") == "test":
                c = row["target_class"]
                p = row["filepath"]
                if c not in samples and os.path.exists(p):
                    samples[c] = p
                if len(samples) == len(ac.CLASS_NAMES_8):
                    break
    return samples


def test_8class_model_loaded_and_all_classes_infer():
    model, _device = ac.get_model()
    assert model is not None
    assert len(ac.CLASS_NAMES_8) == 8

    samples = _pick_one_test_image_per_class()
    assert len(samples) == 8, f"Expected 8 test class samples, got {len(samples)}"

    for cls_name, path in samples.items():
        with open(path, "rb") as f:
            res = ac.analyze_image_bytes(f.read())
        assert "predicted_class" in res
        assert "confidence" in res
        assert "confidence_tier" in res
        assert res["confidence_tier"] in ("HIGH", "MEDIUM", "LOW", "UNCERTAIN")
        assert len(res["all_probabilities"]) == 8 or res["confidence_tier"] == "UNCERTAIN"


def test_quality_filters_return_uncertain_unrecognized():
    dark = _make_jpeg_bytes(color=(5, 5, 5))
    res_dark = ac.analyze_image_bytes(dark)
    assert res_dark["confidence_tier"] == "UNCERTAIN"
    assert res_dark["formatted_label"] == "Unrecognized Content"
    assert res_dark["confidence"] == 0.0
    assert res_dark["quality_checks"]["is_low_light"] is True

    solid = _make_jpeg_bytes(color=(120, 120, 120))
    res_solid = ac.analyze_image_bytes(solid)
    assert res_solid["confidence_tier"] == "UNCERTAIN"
    assert res_solid["quality_checks"]["is_non_natural"] is True

    samples = _pick_one_test_image_per_class()
    blurred_img = Image.open(samples["road_damage"]).convert("RGB").filter(ImageFilter.GaussianBlur(radius=12))
    buf = io.BytesIO()
    blurred_img.save(buf, format="JPEG")
    res_blur = ac.analyze_image_bytes(buf.getvalue())
    assert res_blur["confidence_tier"] == "UNCERTAIN"
    assert res_blur["quality_checks"]["is_blurry"] is True


def test_analyze_image_requires_authentication():
    resp_missing = client.post(
        "/ai/analyze-image",
        files={"file": ("sample.jpg", _make_jpeg_bytes(), "image/jpeg")},
    )
    assert resp_missing.status_code in (401, 403)

    resp_bad_jwt = client.post(
        "/ai/analyze-image",
        headers={"Authorization": "Bearer invalid.jwt.token"},
        files={"file": ("sample.jpg", _make_jpeg_bytes(), "image/jpeg")},
    )
    assert resp_bad_jwt.status_code == 401


def test_analyze_image_valid_empty_corrupt_and_size_limit():
    headers = _auth_headers(user_id=901, email="ai_valid@example.com")
    samples = _pick_one_test_image_per_class()

    # Valid authenticated image
    with open(samples["road_damage"], "rb") as f:
        r_ok = client.post(
            "/ai/analyze-image",
            headers=headers,
            files={"file": ("road.jpg", f.read(), "image/jpeg")},
        )
    assert r_ok.status_code == 200
    assert r_ok.json()["predicted_class"] == "road_damage"

    # Empty image -> clean 400 (NOT 503)
    r_empty = client.post(
        "/ai/analyze-image",
        headers=headers,
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert r_empty.status_code == 400
    assert "empty" in r_empty.json()["detail"].lower()

    # Corrupt image -> clean 400 without internal Python repr or paths
    r_corrupt = client.post(
        "/ai/analyze-image",
        headers=headers,
        files={"file": ("corrupt.jpg", b"not_an_image", "image/jpeg")},
    )
    assert r_corrupt.status_code == 400
    detail = r_corrupt.json()["detail"]
    for leaked in ["BytesIO", "0x", "Traceback", "civiccare", "C:\\"]:
        assert leaked.lower() not in detail.lower()

    # Oversized (> 10 MB) -> clean 413 BEFORE decoding
    oversized = b"\xff" * (10 * 1024 * 1024 + 1024)
    r_big = client.post(
        "/ai/analyze-image",
        headers=headers,
        files={"file": ("huge.jpg", oversized, "image/jpeg")},
    )
    assert r_big.status_code == 413


def test_analyze_image_sanitizes_runtime_and_unexpected_errors(monkeypatch):
    headers = _auth_headers(user_id=902, email="ai_err@example.com")

    def raise_runtime(_bytes):
        raise RuntimeError("C:\\secret\\model.pt missing")

    monkeypatch.setattr(ac, "analyze_image_bytes", raise_runtime)
    r_unavail = client.post(
        "/ai/analyze-image",
        headers=headers,
        files={"file": ("test.jpg", _make_jpeg_bytes(), "image/jpeg")},
    )
    assert r_unavail.status_code == 503
    assert r_unavail.json()["error"] == "AI_MODEL_UNAVAILABLE"
    assert "secret" not in r_unavail.text

    def raise_unexpected(_bytes):
        raise ZeroDivisionError("internal divide failure at /app/secret")

    monkeypatch.setattr(ac, "analyze_image_bytes", raise_unexpected)
    r_err = client.post(
        "/ai/analyze-image",
        headers=headers,
        files={"file": ("test.jpg", _make_jpeg_bytes(), "image/jpeg")},
    )
    assert r_err.status_code == 503
    assert r_err.json()["error"] == "INFERENCE_ERROR"
    assert "internal divide failure" not in r_err.text


def test_analyze_image_rate_limiting():
    orig_max = backend_main.ai_rate_limiter.max_requests
    backend_main.ai_rate_limiter.max_requests = 2
    backend_main.ai_rate_limiter.reset()
    try:
        headers = _auth_headers(user_id=903, email="ai_ratelimit@example.com")
        payload = _make_jpeg_bytes()
        r1 = client.post("/ai/analyze-image", headers=headers, files={"file": ("a.jpg", payload, "image/jpeg")})
        r2 = client.post("/ai/analyze-image", headers=headers, files={"file": ("b.jpg", payload, "image/jpeg")})
        r3 = client.post("/ai/analyze-image", headers=headers, files={"file": ("c.jpg", payload, "image/jpeg")})
        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r3.status_code == 429
    finally:
        backend_main.ai_rate_limiter.max_requests = orig_max
        backend_main.ai_rate_limiter.reset()


def test_complaint_creation_drops_945_fallback_and_unrecognized_predictions():
    db = backend_main.SessionLocal()
    try:
        user = backend_main.User(
            full_name="AI Audit Citizen",
            email="ai_citizen_submit@example.com",
            phone="+15550009999",
            password_hash="hashed",
            role="citizen",
            email_verified=True,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user_id = user.id
    finally:
        db.close()

    headers = _auth_headers(user_id=user_id, email="ai_citizen_submit@example.com")

    # 1. No AI prediction supplied -> ai_confidence must NOT be 94.5
    r_no_ai = client.post(
        "/complaints",
        headers=headers,
        json={
            "title": "Water pipe leak near park",
            "description": "Large leak at intersection",
            "category": "Water Supply",
            "location": "10 Main St",
            "priority": "Medium",
        },
    )
    assert r_no_ai.status_code == 201, r_no_ai.text
    cid_no_ai = int(r_no_ai.json()["id"])

    # 2. Unrecognized Content supplied -> must NOT be stored as genuine AI prediction
    r_unrec = client.post(
        "/complaints",
        headers=headers,
        json={
            "title": "Blurry street photo",
            "description": "Low light report",
            "category": "Street Light",
            "location": "20 Main St",
            "priority": "Low",
            "ai_predicted_issue": "Unrecognized Content",
            "ai_confidence": 0.0,
        },
    )
    assert r_unrec.status_code == 201, r_unrec.text
    cid_unrec = int(r_unrec.json()["id"])

    # 3. Genuine AI prediction supplied -> preserved accurately
    r_gen = client.post(
        "/complaints",
        headers=headers,
        json={
            "title": "Deep pothole",
            "description": "Damaged asphalt",
            "category": "Road Damage",
            "location": "30 Main St",
            "priority": "High",
            "ai_predicted_issue": "Road Damage",
            "ai_confidence": 88.5,
        },
    )
    assert r_gen.status_code == 201, r_gen.text
    cid_gen = int(r_gen.json()["id"])

    db = backend_main.SessionLocal()
    try:
        c_no_ai = db.query(backend_main.Complaint).filter(backend_main.Complaint.id == cid_no_ai).first()
        c_unrec = db.query(backend_main.Complaint).filter(backend_main.Complaint.id == cid_unrec).first()
        c_gen = db.query(backend_main.Complaint).filter(backend_main.Complaint.id == cid_gen).first()

        assert c_no_ai.ai_confidence in (None, 0.0)
        assert c_no_ai.ai_confidence != 94.5
        assert c_no_ai.ai_category == ""

        assert c_unrec.ai_confidence in (None, 0.0)
        assert c_unrec.ai_category == ""

        assert c_gen.ai_category == "Road Damage"
        assert c_gen.ai_confidence == 88.5
    finally:
        db.close()

    # Check detail endpoint serialization cleanly omits `ai` for non-AI complaints
    detail_no_ai = client.get(f"/complaints/{cid_no_ai}", headers=headers)
    assert detail_no_ai.status_code == 200
    assert detail_no_ai.json()["ai"] is None
