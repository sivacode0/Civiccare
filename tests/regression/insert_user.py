import sys
import os
import sqlite3
import datetime
import bcrypt

email = sys.argv[1].lower().strip()
password = sys.argv[2]
phone = sys.argv[3]
role = sys.argv[4] if len(sys.argv) > 4 else "citizen"

# Default explicitly to test database. Never write to production database.
db_path = os.getenv("CIVICCARE_DB_PATH", os.path.abspath(os.path.join(os.path.dirname(__file__), '../../backend/civiccare_test.db')))
if os.path.basename(os.path.normpath(db_path)).lower() == "civiccare.db":
    raise RuntimeError(f"[DATABASE SAFETY VIOLATION] insert_user.py attempted to target production database: {db_path}. Tests must strictly use backend/civiccare_test.db.")

conn = sqlite3.connect(db_path)
cur = conn.cursor()

cur.execute("SELECT id FROM users WHERE email = ?", (email,))
row = cur.fetchone()
if not row:
    salt = bcrypt.gensalt()
    pw_hash = bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    cur.execute(
        """
        INSERT INTO users (full_name, email, phone, password_hash, role, is_active, email_verified, city, created_at, profile_image, address)
        VALUES (?, ?, ?, ?, ?, 1, 1, 'Test City', ?, '', '')
        """,
        ("Test User", email, phone, pw_hash, role, now)
    )
    conn.commit()
else:
    # Ensure active and verified
    cur.execute("UPDATE users SET is_active = 1, email_verified = 1 WHERE email = ?", (email,))
    conn.commit()

conn.close()
