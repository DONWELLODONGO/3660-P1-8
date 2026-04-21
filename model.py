"""
model.py - Data access layer for TechSales Pro (MVC Model).

Now database-driven. Professionals, categories, and services come from
dat/company.db (SQLite). Nav still comes from dat/nav.dat (JSON) per
P3 rubric.

Also provides data_backup() and data_restore() for the /data_backup and
/data_restore admin routes.
"""

import json
import os
import shutil
import sqlite3

# ---- Paths ----
_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
_DAT_DIR = os.path.join(_THIS_DIR, "dat")
_DB_PATH = os.path.join(_DAT_DIR, "company.db")
_BACKUP_PATH = os.path.join(_DAT_DIR, "backup.db")
_NAV_PATH = os.path.join(_DAT_DIR, "nav.dat")


def _connect():
    """Open a SQLite connection that returns rows as dict-like objects."""
    conn = sqlite3.connect(_DB_PATH)
    conn.row_factory = sqlite3.Row
    # Enforce foreign keys per-connection (SQLite default is off)
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


# ---- Data fetchers ----

def get_navlinks():
    """Load nav links from JSON file (unchanged from P2)."""
    with open(_NAV_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def get_professionals():
    """Return professionals from the database as list of dicts."""
    conn = _connect()
    try:
        rows = conn.execute(
            "SELECT id, name, image_ext FROM professionals ORDER BY id"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_services():
    """Return categories with their services via LEFT JOIN.

    Rubric calls out: LEFT JOIN (not INNER JOIN) so categories with zero
    services still appear. Output shape: list of dicts, each representing
    one row of the join result:
        { 'category_id', 'category_name', 'category_image_ext',
          'service_id', 'servicename' }
    service_id and servicename are None for categories with no services.
    The template groups rows by category_id.
    """
    conn = _connect()
    try:
        rows = conn.execute("""
            SELECT
                c.id        AS category_id,
                c.name      AS category_name,
                c.image_ext AS category_image_ext,
                s.id        AS service_id,
                s.servicename AS servicename
            FROM categories c
            LEFT JOIN services s ON s.categoryid = c.id
            ORDER BY c.id, s.id
        """).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


# ---- Backup / Restore ----

def data_backup():
    """Copy company.db -> backup.db. Returns (ok, message)."""
    try:
        if not os.path.exists(_DB_PATH):
            return False, "Backup failed: company.db does not exist."
        shutil.copyfile(_DB_PATH, _BACKUP_PATH)
        return True, "Database backed up successfully to backup.db."
    except Exception as e:
        return False, "Backup failed: " + str(e)


def data_restore():
    """Copy backup.db -> company.db. Returns (ok, message)."""
    try:
        if not os.path.exists(_BACKUP_PATH):
            return False, "Restore failed: backup.db does not exist."
        shutil.copyfile(_BACKUP_PATH, _DB_PATH)
        return True, "Database restored successfully from backup.db."
    except Exception as e:
        return False, "Restore failed: " + str(e)
