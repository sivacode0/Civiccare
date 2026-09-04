import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../backend')))
from main import SessionLocal, User
from main import get_password_hash

email = sys.argv[1]
password = sys.argv[2]
phone = sys.argv[3]
role = sys.argv[4] if len(sys.argv) > 4 else "citizen"

db = SessionLocal()
existing = db.query(User).filter(User.email == email).first()
if not existing:
    u = User(
        full_name="Test User",
        email=email,
        phone=phone,
        password_hash=get_password_hash(password),
        role=role,
        email_verified=True,
        city="Test City"
    )
    db.add(u)
    db.commit()
db.close()
