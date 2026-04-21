"""
model.py - Data access layer for TechSales Pro (MVC Model).

P4 additions:
  - professionals_add(name, image_file)
  - services_add_category(name, image_file)
  - services_add(categoryid, servicename)

Each "add" function executes an INSERT, grabs the new id, attempts to
save the uploaded file at the required filename, and only commits if
the file save succeeds. If file save fails, the connection is closed
without committing and an exception is raised.
"""

import json
import os
import shutil
import sqlite3

# ---- Allowed image types ----
_ALLOWED_IMAGE_EXTS = {"png", "gif", "jpg", "jpeg"}


# ---- Paths ----
_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
_DAT_DIR = os.path.join(_THIS_DIR, "dat")
_IMG_DIR = os.path.join(_THIS_DIR, "static", "images")
_DB_PATH = os.path.join(_DAT_DIR, "company.db")
_BACKUP_PATH = os.path.join(_DAT_DIR, "backup.db")
_NAV_PATH = os.path.join(_DAT_DIR, "nav.dat")


def _connect():
    """Open a SQLite connection with dict-like rows and FK enforcement."""
    conn = sqlite3.connect(_DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _extract_ext(filename):
    """Return the lowercase extension (without dot) from a filename, or ''"""
    if not filename or "." not in filename:
        return ""
    return filename.rsplit(".", 1)[-1].lower()


# ---- Data fetchers ----

def get_navlinks():
    with open(_NAV_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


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
    """LEFT JOIN categories with services so empty categories still show up."""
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


# ---- Add functions (P4) ----

def professionals_add(name, image_file):
    """Insert a professional, then save image as professional{id}.{ext}.

    Commits only if the file save succeeds. On failure, closes connection
    without committing and raises an exception.
    """
    ext = _extract_ext(getattr(image_file, "filename", ""))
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
            # File save failed: abandon the insert without committing.
            conn.close()
            raise Exception(f"Could not save image file: {e}")

        conn.commit()
    finally:
        conn.close()


def services_add_category(name, image_file):
    """Insert a category, then save image as category{id}.{ext}."""
    ext = _extract_ext(getattr(image_file, "filename", ""))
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
    """Insert a service under a given category.

    The foreign key constraint on services.categoryid guarantees the
    category exists; if it doesn't, SQLite raises IntegrityError.
    """
    if not servicename or not servicename.strip():
        raise ValueError("Service name is required.")
    try:
        categoryid_int = int(categoryid)
    except (TypeError, ValueError):
        raise ValueError("Invalid category.")

    conn = _connect()
    try:
        conn.execute(
            "INSERT INTO services (categoryid, servicename) VALUES (?, ?)",
            (categoryid_int, servicename.strip()),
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


# ---- Backup / Restore ----

def data_backup():
    try:
        if not os.path.exists(_DB_PATH):
            return False, "Backup failed: company.db does not exist."
        shutil.copyfile(_DB_PATH, _BACKUP_PATH)
        return True, "Database backed up successfully to backup.db."
    except Exception as e:
        return False, "Backup failed: " + str(e)


def data_restore():
    try:
        if not os.path.exists(_BACKUP_PATH):
            return False, "Restore failed: backup.db does not exist."
        shutil.copyfile(_BACKUP_PATH, _DB_PATH)
        return True, "Database restored successfully from backup.db."
    except Exception as e:
        return False, "Restore failed: " + str(e)
