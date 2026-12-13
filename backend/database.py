import json
import os
import sqlite3
from pathlib import Path
from typing import List, Optional

DB_PATH = (
    Path("/tmp/labellie.db")
    if os.getenv("VERCEL")
    else Path(__file__).resolve().parent / "labellie.db"
)


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create SQLite tables if they do not exist."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_name TEXT NOT NULL,
                bs_score INTEGER NOT NULL,
                serving_size_g REAL NOT NULL,
                packet_weight_g REAL NOT NULL,
                audit_json TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sample_snacks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT UNIQUE NOT NULL,
                product_name TEXT NOT NULL,
                front_img_path TEXT NOT NULL,
                back_img_path TEXT NOT NULL,
                cached_audit_json TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_scan(
    product_name: str,
    bs_score: int,
    serving_size_g: float,
    packet_weight_g: float,
    audit_json: str,
) -> dict:
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO scans (product_name, bs_score, serving_size_g, packet_weight_g, audit_json)
            VALUES (?, ?, ?, ?, ?)
            """,
            (product_name, bs_score, serving_size_g, packet_weight_g, audit_json),
        )
        scan_id = cursor.lastrowid
        row = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone()
        conn.commit()
        return dict(row)


def list_scans(limit: int = 50) -> List[dict]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM scans ORDER BY created_at DESC, id DESC LIMIT ?",
            (limit,),
        ).fetchall()
        return [dict(r) for r in rows]


def get_scan(scan_id: int) -> Optional[dict]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone()
        return dict(row) if row else None


def delete_scan(scan_id: int) -> bool:
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM scans WHERE id = ?", (scan_id,))
        conn.commit()
        return cursor.rowcount > 0


def upsert_sample_snack(
    slug: str,
    product_name: str,
    front_img_path: str,
    back_img_path: str,
    cached_audit_json: str,
) -> None:
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO sample_snacks (slug, product_name, front_img_path, back_img_path, cached_audit_json)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(slug) DO UPDATE SET
                product_name = excluded.product_name,
                front_img_path = excluded.front_img_path,
                back_img_path = excluded.back_img_path,
                cached_audit_json = excluded.cached_audit_json
            """,
            (slug, product_name, front_img_path, back_img_path, cached_audit_json),
        )
        conn.commit()


def list_sample_snacks() -> List[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM sample_snacks ORDER BY id ASC").fetchall()
        return [dict(r) for r in rows]


def get_sample_snack(slug: str) -> Optional[dict]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM sample_snacks WHERE slug = ?", (slug,)
        ).fetchone()
        return dict(row) if row else None
