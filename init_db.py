"""
init_db.py - Creates dat/company.db with the required schema and data,
then creates a clean backup at dat/backup.db.

Run this once to initialize the database. You can re-run it safely
any time to reset to a clean state. It is NOT part of the runtime app.
"""

import os
import sqlite3
import shutil

DAT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dat")
DB_PATH = os.path.join(DAT_DIR, "company.db")
BACKUP_PATH = os.path.join(DAT_DIR, "backup.db")


def create_schema(conn):
    c = conn.cursor()
    # Enforce foreign keys for this connection (SQLite default is off)
    c.execute("PRAGMA foreign_keys = ON;")

    c.execute("DROP TABLE IF EXISTS services;")
    c.execute("DROP TABLE IF EXISTS professionals;")
    c.execute("DROP TABLE IF EXISTS categories;")

    c.execute("""
        CREATE TABLE professionals (
            id        INTEGER PRIMARY KEY,
            name      TEXT,
            image_ext TEXT
        );
    """)

    c.execute("""
        CREATE TABLE categories (
            id        INTEGER PRIMARY KEY,
            name      TEXT,
            image_ext TEXT
        );
    """)

    c.execute("""
        CREATE TABLE services (
            id          INTEGER PRIMARY KEY,
            categoryid  INTEGER,
            servicename TEXT NOT NULL,
            FOREIGN KEY (categoryid) REFERENCES categories(id)
        );
    """)

    conn.commit()


def populate(conn):
    c = conn.cursor()

    # 3 professionals
    c.executemany(
        "INSERT INTO professionals (id, name, image_ext) VALUES (?, ?, ?);",
        [
            (1, "Alex Carter",   "jpg"),
            (2, "James Rivera",  "jpg"),
            (3, "Maria Alvarez", "jpg"),
        ],
    )

    # 3 categories
    c.executemany(
        "INSERT INTO categories (id, name, image_ext) VALUES (?, ?, ?);",
        [
            (1, "Cloud & Infrastructure", "jpg"),
            (2, "Cybersecurity",          "jpg"),
            (3, "Data & Analytics",       "jpg"),
        ],
    )

    # 4 services per category (rubric: at least 3 per category)
    c.executemany(
        "INSERT INTO services (categoryid, servicename) VALUES (?, ?);",
        [
            (1, "Cloud Migration Assessment"),
            (1, "AWS / Azure / GCP Architecture Consulting"),
            (1, "Hybrid and Multi-Cloud Strategy"),
            (1, "Infrastructure Cost Optimization"),

            (2, "Security Posture Audit"),
            (2, "Endpoint Protection Rollout"),
            (2, "Identity & Access Management (IAM)"),
            (2, "Incident Response Planning"),

            (3, "Business Intelligence Platform Selection"),
            (3, "Data Warehouse Implementation"),
            (3, "Dashboard & KPI Design"),
            (3, "AI / ML Readiness Assessment"),
        ],
    )
    conn.commit()


def main():
    os.makedirs(DAT_DIR, exist_ok=True)

    # Remove any existing files so we start clean
    for p in (DB_PATH, BACKUP_PATH):
        if os.path.exists(p):
            os.remove(p)

    conn = sqlite3.connect(DB_PATH)
    create_schema(conn)
    populate(conn)
    conn.close()

    # Copy to backup.db so data_restore() has something to restore from
    shutil.copyfile(DB_PATH, BACKUP_PATH)

    print("Created", DB_PATH)
    print("Created", BACKUP_PATH)


if __name__ == "__main__":
    main()
