import sys

file_path = 'c:\\\\civic__careee\\\\backend\\\\main.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('default="USER"', 'default="citizen"')
content = content.replace('role="ADMIN"', 'role="admin"')
content = content.replace('role != "ADMIN"', 'role != "admin"')
content = content.replace('role=="ADMIN"', 'role=="admin"')
content = content.replace('role == "ADMIN"', 'role == "admin"')
content = content.replace('role="USER"', 'role="citizen"')
content = content.replace('role == "USER"', 'role == "citizen"')
content = content.replace('role: "ADMIN"', 'role: "admin"')
content = content.replace('role: "USER"', 'role: "citizen"')
content = content.replace('"USER" or "ADMIN"', '"citizen" or "admin"')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

# Update database users
import sqlite3
import os
db_path = "c:\\\\civic__careee\\\\civiccare.db"
if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    try:
        cur.execute("UPDATE users SET role = 'citizen' WHERE role = 'USER'")
        cur.execute("UPDATE users SET role = 'admin' WHERE role = 'ADMIN'")
        conn.commit()
    except Exception as e:
        print(f"Failed to update db: {e}")
    finally:
        conn.close()
