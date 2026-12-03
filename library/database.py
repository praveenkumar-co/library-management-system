"""Database connectivity (Data Access Layer - SQLite connection helper)."""

import os
import sqlite3
from pathlib import Path

SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"


def default_db_path() -> str:
    if os.environ.get("VERCEL"):
        return "/tmp/library.db"
    return str(Path(__file__).resolve().parents[1] / "library.db")


def get_connection(db_path: str = ":memory:") -> sqlite3.Connection:
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
    return conn
