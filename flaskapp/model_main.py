"""
model_main.py - Data access layer for P7.

All database operations for professionals, categories, services.
Adds generic update/delete helpers so P7 REST routes stay thin.

NOTE: Anything touching password hashes or JWT lives in model_login.py,
not here. This file knows nothing about auth.
"""

import os
import shutil
import sqlite3
import datetime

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


# ---------- Table + field whitelisting ----------
# We never trust a raw "table" or "field" string in SQL; we whitelist what's
# allowed for each logical resource and translate to real SQL identifiers.

_TABLES = {
    "professional":     {"table": "professionals", "fields": {"name"},                    "image_prefix": "professional"},
    "service":          {"table": "services",      "fields": {"servicename", "categoryid"}, "image_prefix": None},
    "service_category": {"table": "categories",    "fields": {"name"},                    "image_prefix": "category"},
}


def _resource_info(resource):
    return _TABLES.get(resource)


# ---------- Reads ----------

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
                s.servicename AS servicename,
                s.categoryid AS service_categoryid
            FROM categories c
            LEFT JOIN services s ON s.categoryid = c.id
            ORDER BY c.id, s.id
        """).fetchall()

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
                    "categoryid": r["service_categoryid"],
                })
        return list(categories.values())
    finally:
        conn.close()


# ---------- Inserts (POST routes) ----------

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
        return new_id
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
        return new_id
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
        exists = conn.execute(
            "SELECT 1 FROM categories WHERE id = ?", (cid,)
        ).fetchone()
        if not exists:
            raise ValueError("Invalid category.")
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO services (categoryid, servicename) VALUES (?, ?)",
            (cid, servicename.strip()),
        )
        conn.commit()
        return cur.lastrowid
    except sqlite3.IntegrityError:
        raise ValueError("Invalid category.")
    finally:
        try:
            conn.close()
        except Exception:
            pass


# ---------- Generic update / delete ----------

def update_field(resource, id_, field, value):
    """Update a single whitelisted field on a row.

    `resource` must be a key of _TABLES, `field` must be in its allowed set.
    Raises ValueError on bad input. Returns True if a row was updated.
    """
    info = _resource_info(resource)
    if not info:
        raise ValueError("err_resource")
    if field not in info["fields"]:
        raise ValueError("err_field")

    if field in ("name", "servicename"):
        if not isinstance(value, str) or not value.strip():
            raise ValueError("err_value")
        value = value.strip()
    elif field == "categoryid":
        try:
            value = int(value)
        except (TypeError, ValueError):
            raise ValueError("err_value")

    table = info["table"]
    conn = _connect()
    try:
        # Moving a service to another category: verify target exists.
        if resource == "service" and field == "categoryid":
            exists = conn.execute(
                "SELECT 1 FROM categories WHERE id = ?", (value,)
            ).fetchone()
            if not exists:
                raise ValueError("err_value")

        cur = conn.execute(
            f"UPDATE {table} SET {field} = ? WHERE id = ?",
            (value, id_),
        )
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def update_image(resource, id_, image_file):
    """Replace a row's image file + image_ext column."""
    info = _resource_info(resource)
    if not info or not info["image_prefix"]:
        raise ValueError("err_resource")

    ext = _ext(getattr(image_file, "filename", ""))
    if ext not in _ALLOWED_IMAGE_EXTS:
        raise ValueError("Invalid image file type. Allowed: png, gif, jpg, jpeg.")

    table = info["table"]
    prefix = info["image_prefix"]

    conn = _connect()
    try:
        row = conn.execute(
            f"SELECT image_ext FROM {table} WHERE id = ?", (id_,)
        ).fetchone()
        if not row:
            return False

        old_ext = row["image_ext"]
        save_path = os.path.join(_IMG_DIR, f"{prefix}{id_}.{ext}")
        try:
            os.makedirs(_IMG_DIR, exist_ok=True)
            image_file.save(save_path)
        except Exception as e:
            raise Exception(f"Could not save image file: {e}")

        conn.execute(
            f"UPDATE {table} SET image_ext = ? WHERE id = ?",
            (ext, id_),
        )
        conn.commit()

        if old_ext and old_ext != ext:
            old_path = os.path.join(_IMG_DIR, f"{prefix}{id_}.{old_ext}")
            if os.path.exists(old_path):
                try:
                    os.remove(old_path)
                except Exception:
                    pass
        return True
    finally:
        conn.close()


def delete_row(resource, id_):
    """Delete a row (and its image file, and its dependent rows if any).

    For service_category, deletes all services in the category first.
    """
    info = _resource_info(resource)
    if not info:
        raise ValueError("err_resource")

    table = info["table"]
    prefix = info["image_prefix"]

    conn = _connect()
    try:
        row = conn.execute(
            f"SELECT image_ext FROM {table} WHERE id = ?", (id_,)
        ).fetchone()
        if not row:
            return False

        if resource == "service_category":
            conn.execute("DELETE FROM services WHERE categoryid = ?", (id_,))

        conn.execute(f"DELETE FROM {table} WHERE id = ?", (id_,))
        conn.commit()

        if prefix and row["image_ext"]:
            img_path = os.path.join(_IMG_DIR, f"{prefix}{id_}.{row['image_ext']}")
            if os.path.exists(img_path):
                try:
                    os.remove(img_path)
                except Exception:
                    pass
        return True
    finally:
        conn.close()


# ---------- Transactions (P8) ----------

# Allowed ttype values (enforced by DB CHECK constraint and by us for safety).
_TTYPES = {"charge", "credit", "payment", "refund", "adjustment", "note"}


def ensure_transactions_table():
    """Create the transactions table if it doesn't already exist.
    Called once at app startup so we don't break databases from P7."""
    conn = _connect()
    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY,
                userid INTEGER REFERENCES users(id),
                ttype TEXT CHECK(ttype IN ('charge', 'credit', 'payment', 'refund', 'adjustment', 'note')),
                date TEXT,
                amount REAL,
                memo TEXT,
                paymenttype TEXT,
                paymentnumber TEXT
            )
        """)
        conn.commit()
    finally:
        conn.close()


def get_users_namesonly():
    """Limited user info for level 2 users (names + ids only, no usernames or levels)."""
    conn = _connect()
    try:
        rows = conn.execute(
            "SELECT id, firstname, lastname FROM users ORDER BY firstname, lastname"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_transactions(userid, limitstart=0):
    """Return up to 5 transactions for a user, in reverse date order,
    starting at offset `limitstart`. Also returns total count so the
    front end can render pagination.

    Shape: { "transactions": [...], "total": N, "limitstart": N, "limit": 5 }
    """
    limit = 5
    try:
        limitstart = max(0, int(limitstart))
    except (TypeError, ValueError):
        limitstart = 0

    conn = _connect()
    try:
        # Use COUNT(*) OVER() so we can get total + page in a single query.
        rows = conn.execute(
            """
            SELECT id, userid, ttype, date, amount, memo, paymenttype, paymentnumber,
                   COUNT(*) OVER() AS total_count
            FROM transactions
            WHERE userid = ?
            ORDER BY date DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            (userid, limit, limitstart),
        ).fetchall()

        total = rows[0]["total_count"] if rows else 0
        txns = []
        for r in rows:
            d = dict(r)
            d.pop("total_count", None)
            txns.append(d)

        return {
            "transactions": txns,
            "total": total,
            "limitstart": limitstart,
            "limit": limit,
        }
    finally:
        conn.close()


def get_balance(userid):
    """Sum of all transaction amounts for a user.

    Positive = user owes money. Negative = user has a credit.
    """
    conn = _connect()
    try:
        row = conn.execute(
            "SELECT COALESCE(SUM(amount), 0) AS balance FROM transactions WHERE userid = ?",
            (userid,),
        ).fetchone()
        return float(row["balance"] or 0)
    finally:
        conn.close()


def transactions_add(userid, ttype, amount, memo="", paymenttype="", paymentnumber=""):
    """Add a transaction row. Date is computed automatically (UTC ISO 8601).

    Raises ValueError for bad ttype or amount.
    Returns the new transaction id.
    """
    if ttype not in _TTYPES:
        raise ValueError("err_ttype")
    try:
        amount = float(amount)
    except (TypeError, ValueError):
        raise ValueError("err_amount")

    now_iso = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    memo = (memo or "").strip()
    paymenttype = (paymenttype or "").strip()
    paymentnumber = (paymentnumber or "").strip()

    conn = _connect()
    try:
        cur = conn.execute(
            """
            INSERT INTO transactions
                (userid, ttype, date, amount, memo, paymenttype, paymentnumber)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (int(userid), ttype, now_iso, amount, memo, paymenttype, paymentnumber),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


# ---------- Backup / Restore ----------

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
