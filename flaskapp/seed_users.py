"""
seed_users.py - Creates the three required test users and backs up the DB.
Run once after init_db.py. Safe to re-run (skips existing usernames).
"""

import sqlite3
import shutil
import os
import model_login

_THIS = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(_THIS, "dat", "company.db")
BAK = os.path.join(_THIS, "dat", "backup.db")


def main():
    model_login.ensure_users_table()
    users = [
        ("Client", "User", "test1", 1, "test1"),
        ("Staff",  "User", "test2", 2, "test2"),
        ("Admin",  "User", "test3", 3, "test3"),
    ]
    for u in users:
        try:
            model_login.users_add(*u)
            print(f"Added user: {u[2]} (level {u[3]})")
        except sqlite3.IntegrityError:
            print(f"User {u[2]} already exists, skipping.")
        except Exception as e:
            print(f"Error adding {u[2]}: {e}")

    # Verify
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    print("\nUsers in DB:")
    for r in conn.execute("SELECT id, firstname, lastname, username, level FROM users"):
        print(" ", dict(r))
    conn.close()

    # Back up DB so backup.db has these users too (rubric requirement)
    shutil.copyfile(DB, BAK)
    print(f"\nBacked up DB -> {BAK}")


if __name__ == "__main__":
    main()
