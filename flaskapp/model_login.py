"""
model_login.py - Authentication, authorization, and user management.

Contains user CRUD, password hashing, login verification, JWT encode/decode,
and the access-checking helpers described in Exercise 7.1.

Kept separate from model_main.py per rubric: anything related to auth
(passwords, JWT, access checks) lives here.
"""

import hashlib
import os
import sqlite3
import datetime
import jwt

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
_DAT_DIR = os.path.join(_THIS_DIR, "dat")
_DB_PATH = os.path.join(_DAT_DIR, "company.db")

SECRET_KEY = os.environ.get("TECHSALES_SECRET", "dev-secret-change-me")
JWT_ALGO = "HS256"
JWT_EXPIRE_MINUTES = 30

# Fields on the users table that the PATCH /user/<id>/<field> route will accept.
# "level" is included but is checked separately in the route (level 3+ only).
_USER_FIELDS = {"firstname", "lastname", "username", "level"}


def set_secret(key):
    global SECRET_KEY
    SECRET_KEY = key


def _connect():
    conn = sqlite3.connect(_DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _hash_password(password):
    salt = "techsalespro_salt"
    return hashlib.sha256((salt + password).encode("utf-8")).hexdigest()


# ---------- User table ----------

def ensure_users_table():
    conn = _connect()
    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                firstname TEXT NOT NULL,
                lastname TEXT NOT NULL,
                username TEXT UNIQUE NOT NULL,
                level INTEGER,
                password_hash TEXT NOT NULL
            )
        """)
        conn.commit()
    finally:
        conn.close()


def users_add(firstname, lastname, username, level, password):
    """Insert a user row. Raises on duplicate username."""
    if not (firstname and lastname and username and password):
        raise ValueError("All fields are required.")
    pwhash = _hash_password(password)
    conn = _connect()
    try:
        conn.execute(
            "INSERT INTO users (firstname, lastname, username, level, password_hash) "
            "VALUES (?, ?, ?, ?, ?)",
            (firstname.strip(), lastname.strip(), username.strip(), int(level), pwhash),
        )
        conn.commit()
    finally:
        conn.close()


def check_login(username, password):
    """Return user dict if credentials match, else None."""
    pwhash = _hash_password(password)
    conn = _connect()
    try:
        row = conn.execute(
            "SELECT id, firstname, lastname, username, level "
            "FROM users WHERE username = ? AND password_hash = ?",
            (username.strip(), pwhash),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def get_users():
    """Return all users (without password hashes)."""
    conn = _connect()
    try:
        rows = conn.execute(
            "SELECT id, firstname, lastname, username, level FROM users ORDER BY id"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_user_by_id(user_id):
    conn = _connect()
    try:
        row = conn.execute(
            "SELECT id, firstname, lastname, username, level FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


# ---------- User updates ----------

def update_user_field(user_id, field, value):
    """Update firstname, lastname, username, or level on one user.

    Does NOT handle password — use update_user_password for that.
    Raises ValueError("err_field") if field is not allowed.
    Raises ValueError("err_taken") if username is already taken.
    Returns True if a row was updated.
    """
    if field not in _USER_FIELDS:
        raise ValueError("err_field")

    if field in ("firstname", "lastname", "username"):
        if not isinstance(value, str) or not value.strip():
            raise ValueError("err_value")
        value = value.strip()
    elif field == "level":
        try:
            value = int(value)
        except (TypeError, ValueError):
            raise ValueError("err_value")
        if value < 1 or value > 3:
            raise ValueError("err_value")

    conn = _connect()
    try:
        cur = conn.execute(
            f"UPDATE users SET {field} = ? WHERE id = ?",
            (value, user_id),
        )
        conn.commit()
        return cur.rowcount > 0
    except sqlite3.IntegrityError:
        # UNIQUE constraint on username
        raise ValueError("err_taken")
    finally:
        conn.close()


def update_user_password(user_id, new_password):
    """Set a new password for a user. Hashes before storing."""
    if not new_password or not isinstance(new_password, str):
        raise ValueError("err_value")
    pwhash = _hash_password(new_password)
    conn = _connect()
    try:
        cur = conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (pwhash, user_id),
        )
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def verify_password_for_id(user_id, password):
    """Return True if `password` matches the stored hash for user_id."""
    if not password:
        return False
    pwhash = _hash_password(password)
    conn = _connect()
    try:
        row = conn.execute(
            "SELECT 1 FROM users WHERE id = ? AND password_hash = ?",
            (user_id, pwhash),
        ).fetchone()
        return row is not None
    finally:
        conn.close()


def delete_user(user_id):
    conn = _connect()
    try:
        cur = conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


# ---------- JWT ----------

def create_token(userinfo):
    """Encode JWT with user info + 30-minute expiration."""
    payload = {
        "id": userinfo["id"],
        "firstname": userinfo["firstname"],
        "lastname": userinfo["lastname"],
        "username": userinfo["username"],
        "level": userinfo["level"],
        "exp": datetime.datetime.utcnow() + datetime.timedelta(minutes=JWT_EXPIRE_MINUTES),
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm=JWT_ALGO)
    if isinstance(token, bytes):
        token = token.decode("utf-8")
    return token


def read_token(token):
    """Decode JWT. Raises jwt.ExpiredSignatureError / InvalidTokenError on failure."""
    payload = jwt.decode(token, SECRET_KEY, algorithms=[JWT_ALGO])
    return {
        "id": payload.get("id"),
        "firstname": payload.get("firstname"),
        "lastname": payload.get("lastname"),
        "username": payload.get("username"),
        "level": payload.get("level"),
    }


# ---------- Access helpers (inspired by Exercise 7.1 check_level / check_username / check_password) ----------
# These are intended to be called from routes that need more than @access_required can express,
# e.g. "this user OR level 3+".

def extract_token_user(auth_header):
    """Given an 'Authorization: Bearer xxx' header string, return the decoded
    user dict or None if missing / invalid / expired.
    """
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    token = auth_header[7:].strip()
    if not token:
        return None
    try:
        return read_token(token)
    except Exception:
        return None


def check_level(token_user, min_level):
    """Return True if token_user is at least min_level."""
    if not token_user:
        return False
    return (token_user.get("level") or 0) >= min_level


def check_user_id(token_user, user_id):
    """Return True if the decoded token's user id matches `user_id`."""
    if not token_user:
        return False
    try:
        return int(token_user.get("id")) == int(user_id)
    except (TypeError, ValueError):
        return False


def check_user_id_or_level(token_user, user_id, min_level):
    """Return True if the token user IS the user, OR has level >= min_level."""
    return check_user_id(token_user, user_id) or check_level(token_user, min_level)
