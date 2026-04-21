"""
model_login.py - Authentication & authorization model.

Contains user registration, password hashing, login verification,
and JWT token encode/decode. Kept separate from model_main.py per
P6 rubric.
"""

import hashlib
import os
import sqlite3
import datetime
import jwt

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
_DAT_DIR = os.path.join(_THIS_DIR, "dat")
_DB_PATH = os.path.join(_DAT_DIR, "company.db")

# Secret key is set by app.py via app.config; we also read a fallback
# from env for scripts/console use.
SECRET_KEY = os.environ.get("TECHSALES_SECRET", "dev-secret-change-me")
JWT_ALGO = "HS256"
JWT_EXPIRE_MINUTES = 30


def set_secret(key):
    """Called from app.py so we all share the same secret."""
    global SECRET_KEY
    SECRET_KEY = key


def _connect():
    conn = sqlite3.connect(_DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _hash_password(password):
    """Hash a password with SHA-256 + salt. (Simple, matches exercise style.)"""
    salt = "techsalespro_salt"
    return hashlib.sha256((salt + password).encode("utf-8")).hexdigest()


# ---- User management ----

def ensure_users_table():
    """Create users table if it does not exist. Safe to call on every startup."""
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


# ---- JWT ----

def create_token(userinfo):
    """Encode JWT with user info + 30-minute expiration.
    Includes enough info so read_token does NOT need a DB query.
    """
    payload = {
        "id": userinfo["id"],
        "firstname": userinfo["firstname"],
        "lastname": userinfo["lastname"],
        "username": userinfo["username"],
        "level": userinfo["level"],
        "exp": datetime.datetime.utcnow() + datetime.timedelta(minutes=JWT_EXPIRE_MINUTES),
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm=JWT_ALGO)
    # PyJWT >=2 returns str; older versions return bytes
    if isinstance(token, bytes):
        token = token.decode("utf-8")
    return token


def read_token(token):
    """Decode JWT. Raises jwt.ExpiredSignatureError or jwt.InvalidTokenError
    on failure. Returns user info dict on success."""
    payload = jwt.decode(token, SECRET_KEY, algorithms=[JWT_ALGO])
    return {
        "id": payload.get("id"),
        "firstname": payload.get("firstname"),
        "lastname": payload.get("lastname"),
        "username": payload.get("username"),
        "level": payload.get("level"),
    }
