import json
from pathlib import Path
from typing import List

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from database import (
    delete_scan,
    get_scan,
    init_db,
    list_scans,
    save_scan,
)
from gemini_service import has_valid_api_key, run_gemini_audit
from barcode_service import audit_barcode_openfoodfacts
from models import AuditResponse, AuditResult, ScanRecord

MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg", "image/jpg", "image/webp"}

app = FastAPI(
    title="LabelLie API",
    description="AI Food-Label Lie Detector — Multimodal Nutrition & Marketing Audit API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "gemini_configured": has_valid_api_key(),
        "scans_count": len(list_scans(limit=1000)),
    }


def _validate_upload(file: UploadFile, data: bytes, label: str) -> None:
    if not data:
        raise HTTPException(status_code=400, detail=f"{label} image file is empty.")
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"{label} image exceeds maximum size of 10 MB.",
        )
    if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"{label} must be PNG, JPEG, or WebP (got {file.content_type}).",
        )


@app.post("/api/audit", response_model=AuditResponse)
async def audit_labels(
    front_image: UploadFile = File(...),
    back_image: UploadFile = File(...),
) -> AuditResponse:
    front_bytes = await front_image.read()
    back_bytes = await back_image.read()

    _validate_upload(front_image, front_bytes, "Front label")
    _validate_upload(back_image, back_bytes, "Back label")

    result = run_gemini_audit(
        front_bytes=front_bytes,
        back_bytes=back_bytes,
    )

    saved = save_scan(
        product_name=result.product_name,
        bs_score=result.bs_score,
        serving_size_g=result.serving_trick.claimed_serving_g,
        packet_weight_g=result.serving_trick.total_packet_g,
        audit_json=AuditResult(**result.model_dump()).model_dump_json(),
    )

    result.scan_id = saved["id"]
    result.created_at = str(saved["created_at"])
    return result


@app.post("/api/audit/barcode", response_model=AuditResponse)
def audit_by_barcode(barcode: str = Form(...)) -> AuditResponse:
    result = audit_barcode_openfoodfacts(barcode)
    saved = save_scan(
        product_name=result.product_name,
        bs_score=result.bs_score,
        serving_size_g=result.serving_trick.claimed_serving_g,
        packet_weight_g=result.serving_trick.total_packet_g,
        audit_json=AuditResult(**result.model_dump()).model_dump_json(),
    )
    result.scan_id = saved["id"]
    result.created_at = str(saved["created_at"])
    return result


@app.get("/api/scans", response_model=List[ScanRecord])
def get_scans(limit: int = 50) -> List[ScanRecord]:
    rows = list_scans(limit=limit)
    records: List[ScanRecord] = []
    for row in rows:
        records.append(
            ScanRecord(
                id=row["id"],
                product_name=row["product_name"],
                bs_score=row["bs_score"],
                serving_size_g=row["serving_size_g"],
                packet_weight_g=row["packet_weight_g"],
                audit=AuditResult.model_validate_json(row["audit_json"]),
                created_at=str(row["created_at"]),
            )
        )
    return records


@app.get("/api/scans/{scan_id}", response_model=ScanRecord)
def get_single_scan(scan_id: int) -> ScanRecord:
    row = get_scan(scan_id)
    if not row:
        raise HTTPException(status_code=404, detail="Scan not found.")
    return ScanRecord(
        id=row["id"],
        product_name=row["product_name"],
        bs_score=row["bs_score"],
        serving_size_g=row["serving_size_g"],
        packet_weight_g=row["packet_weight_g"],
        audit=AuditResult.model_validate_json(row["audit_json"]),
        created_at=str(row["created_at"]),
    )


@app.delete("/api/scans/{scan_id}")
def remove_scan(scan_id: int) -> dict:
    deleted = delete_scan(scan_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Scan not found.")
    return {"deleted": True, "id": scan_id}


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found.")
        return FileResponse(str(FRONTEND_DIST / "index.html"))
