"""
model.py - Data access layer (API-only for P5).

Same functions as P4. Returns plain Python dicts/lists, which are then
JSON-serialized by Flask at the route level.
"""

import json
import os
import shutil
import sqlite3

_ALLOWED_IMAGE_EXTS = {"png", "gif", "jpg", "jpeg"}

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
_DAT_DIR = os.path.join(_THIS_DIR, "dat")
_IMG_DIR = os.path.join(_THIS_DIR, "static", "images")
_DB_PATH = os.path.join(_DAT_DIR, "company.db")
_BACKUP_PATH = os.path.join(_DAT_DIR, "backup.db")


def _connect():
    conn = sqlite3.connect(_DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _ext(filename):
    if not filename or "." not in filename:
        return ""
    return filename.rsplit(".", 1)[-1].lower()


def get_professionals():
    conn = _connect()
    try:
        rows = conn.execute(
            "SELECT id, name, image_ext FROM professionals ORDER BY id"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_services():
    """Returns list of categories, each with nested services list."""
    conn = _connect()
    try:
        rows = conn.execute("""
            SELECT
                c.id AS category_id,
                c.name AS category_name,
                c.image_ext AS category_image_ext,
                s.id AS service_id,
                s.servicename AS servicename
            FROM categories c
            LEFT JOIN services s ON s.categoryid = c.id
            ORDER BY c.id, s.id
        """).fetchall()

        # Group by category into nested structure (easier for React to consume)
        categories = {}
        for r in rows:
            cid = r["category_id"]
            if cid not in categories:
                categories[cid] = {
                    "id": cid,
                    "name": r["category_name"],
                    "image_ext": r["category_image_ext"],
                    "services": [],
                }
            if r["servicename"] is not None:
                categories[cid]["services"].append({
                    "id": r["service_id"],
                    "servicename": r["servicename"],
                })
        return list(categories.values())
    finally:
        conn.close()


def professionals_add(name, image_file):
    ext = _ext(getattr(image_file, "filename", ""))
    if ext not in _ALLOWED_IMAGE_EXTS:
        raise ValueError("Invalid image file type. Allowed: png, gif, jpg, jpeg.")
    if not name or not name.strip():
        raise ValueError("Name is required.")

    conn = _connect()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO professionals (name, image_ext) VALUES (?, ?)",
            (name.strip(), ext),
        )
        new_id = cur.lastrowid
        save_path = os.path.join(_IMG_DIR, f"professional{new_id}.{ext}")
        try:
            os.makedirs(_IMG_DIR, exist_ok=True)
            image_file.save(save_path)
        except Exception as e:
            conn.close()
            raise Exception(f"Could not save image file: {e}")
        conn.commit()
    finally:
        conn.close()


def services_add_category(name, image_file):
    ext = _ext(getattr(image_file, "filename", ""))
    if ext not in _ALLOWED_IMAGE_EXTS:
        raise ValueError("Invalid image file type. Allowed: png, gif, jpg, jpeg.")
    if not name or not name.strip():
        raise ValueError("Category name is required.")

    conn = _connect()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO categories (name, image_ext) VALUES (?, ?)",
            (name.strip(), ext),
        )
        new_id = cur.lastrowid
        save_path = os.path.join(_IMG_DIR, f"category{new_id}.{ext}")
        try:
            os.makedirs(_IMG_DIR, exist_ok=True)
            image_file.save(save_path)
        except Exception as e:
            conn.close()
            raise Exception(f"Could not save image file: {e}")
        conn.commit()
    finally:
        conn.close()


def services_add(categoryid, servicename):
    if not servicename or not servicename.strip():
        raise ValueError("Service name is required.")
    try:
        cid = int(categoryid)
    except (TypeError, ValueError):
        raise ValueError("Invalid category.")
    conn = _connect()
    try:
        conn.execute(
            "INSERT INTO services (categoryid, servicename) VALUES (?, ?)",
            (cid, servicename.strip()),
        )
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        raise ValueError("Invalid category.")
    finally:
        try:
            conn.close()
        except Exception:
            pass


def data_backup():
    try:
        if not os.path.exists(_DB_PATH):
            return False, "Backup failed: company.db does not exist."
        shutil.copyfile(_DB_PATH, _BACKUP_PATH)
        return True, "Database backed up successfully."
    except Exception as e:
        return False, "Backup failed: " + str(e)


def data_restore():
    try:
        if not os.path.exists(_BACKUP_PATH):
            return False, "Restore failed: backup.db does not exist."
        shutil.copyfile(_BACKUP_PATH, _DB_PATH)
        return True, "Database restored successfully."
    except Exception as e:
        return False, "Restore failed: " + str(e)
