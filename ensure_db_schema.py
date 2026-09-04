import sqlite3
import os

db_paths = [
    os.path.join("backend", "civiccare.db"),
    "civiccare.db"
]

complaint_columns = [
    ("is_emergency", "BOOLEAN DEFAULT 0"),
    ("is_critical", "BOOLEAN DEFAULT 0"),
    ("critical_alert_acknowledged", "BOOLEAN DEFAULT 0"),
    ("critical_alert_acknowledged_at", "DATETIME"),
    ("critical_alert_acknowledged_by", "INTEGER")
]

user_columns = [
    ("profile_image", "VARCHAR DEFAULT ''"),
    ("push_notifications_enabled", "BOOLEAN DEFAULT 1"),
    ("email_verified", "BOOLEAN DEFAULT 0")
]

for db_path in db_paths:
    if not os.path.exists(db_path):
        continue
    print(f"Ensuring schema for {db_path}...")
    conn = sqlite3.connect(db_path)
    c = conn.cursor()

    # Check complaints table
    c.execute("PRAGMA table_info(complaints)")
    existing_c_cols = [row[1] for row in c.fetchall()]
    for col_name, col_def in complaint_columns:
        if col_name not in existing_c_cols:
            print(f"Adding column {col_name} to complaints in {db_path}")
            try:
                c.execute(f"ALTER TABLE complaints ADD COLUMN {col_name} {col_def}")
            except Exception as e:
                print(f"Error adding {col_name}: {e}")

    # Check users table
    c.execute("PRAGMA table_info(users)")
    existing_u_cols = [row[1] for row in c.fetchall()]
    for col_name, col_def in user_columns:
        if col_name not in existing_u_cols:
            print(f"Adding column {col_name} to users in {db_path}")
            try:
                c.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")
            except Exception as e:
                print(f"Error adding {col_name}: {e}")

    conn.commit()
    conn.close()

print("Database schema check complete.")
