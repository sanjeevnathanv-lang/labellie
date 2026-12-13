import io
from fastapi.testclient import TestClient
from PIL import Image

from main import app

client = TestClient(app)


def _make_png_bytes() -> bytes:
    img = Image.new("RGB", (64, 64), (240, 240, 240))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"


def test_audit_requires_api_key_when_unconfigured(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    png = _make_png_bytes()
    res = client.post(
        "/api/audit",
        files={
            "front_image": ("front.png", png, "image/png"),
            "back_image": ("back.png", png, "image/png"),
        },
    )
    assert res.status_code == 503
    assert "GEMINI_API_KEY" in res.json()["detail"]


def test_audit_rejects_invalid_mime():
    res = client.post(
        "/api/audit",
        files={
            "front_image": ("notes.txt", b"hello", "text/plain"),
            "back_image": ("back.png", _make_png_bytes(), "image/png"),
        },
    )
    assert res.status_code == 415


def test_scans_list():
    res = client.get("/api/scans")
    assert res.status_code == 200
    assert isinstance(res.json(), list)
