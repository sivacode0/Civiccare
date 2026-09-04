import sqlite3
import os

db_path = os.path.join("backend", "civiccare.db")
conn = sqlite3.connect(db_path)
c = conn.cursor()

try:
    c.execute("ALTER TABLE complaints ADD COLUMN is_critical BOOLEAN DEFAULT 0")
    c.execute("ALTER TABLE complaints ADD COLUMN critical_alert_acknowledged BOOLEAN DEFAULT 0")
    c.execute("ALTER TABLE complaints ADD COLUMN critical_alert_acknowledged_at DATETIME")
    c.execute("ALTER TABLE complaints ADD COLUMN critical_alert_acknowledged_by INTEGER")
    conn.commit()
    print("Migration successful.")
except Exception as e:
    print("Migration error:", e)

conn.close()
