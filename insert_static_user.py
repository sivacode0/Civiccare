import sqlite3
import os
import bcrypt

db_path = os.path.join("backend", "civiccare.db")
conn = sqlite3.connect(db_path)
c = conn.cursor()

password = "Password123!"
hashed_pw = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

c.execute("DELETE FROM users WHERE email='test_manual@example.com'")
c.execute(
    "INSERT INTO users (full_name, email, phone, password_hash, role, is_active, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ("Test Manual", "test_manual@example.com", "9998887776", hashed_pw, "citizen", 1, 1)
)
conn.commit()
conn.close()
print("Inserted static user: test_manual@example.com / Password123!")
