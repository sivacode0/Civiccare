import os
import sys
from dotenv import load_dotenv

# Load env before importing main
load_dotenv()

from main import SessionLocal, User, get_password_hash

db = SessionLocal()

admin_email = os.getenv("CIVICCARE_ADMIN_EMAIL", "admin@civiccare.com")
admin_password = os.getenv("CIVICCARE_ADMIN_PASSWORD", "SecureAdminPass!2026")

user = db.query(User).filter(User.email == admin_email).first()

if user:
    print(f"EXISTS: True")
    print(f"CURRENT_ROLE: {user.role}")
    # Update role and password
    user.role = "admin"
    user.password_hash = get_password_hash(admin_password)
    user.email_verified = True
    db.commit()
    print("UPDATED: True")
    print(f"NEW_ROLE: {user.role}")
else:
    print(f"EXISTS: False")
    new_admin = User(
        full_name="Super Admin",
        email=admin_email,
        phone="0000000000",
        password_hash=get_password_hash(admin_password),
        role="admin",
        city="Central HQ",
        email_verified=True
    )
    db.add(new_admin)
    db.commit()
    print("CREATED: True")
    print(f"ROLE: {new_admin.role}")

print("PASSWORD_HASHED: True (using main.get_password_hash / bcrypt)")
print("DB_MODIFIED: civiccare.db")

db.close()
