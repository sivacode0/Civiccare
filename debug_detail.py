import sys
import os
sys.path.insert(0, os.path.join(os.getcwd(), 'backend'))

from main import SessionLocal, User, Complaint, HTTPException

db = SessionLocal()

u = db.query(User).filter(User.id == 215).first()
print("Found user by ID:", u)
if u:
    print("User role:", repr(u.role))
    print("User full_name:", repr(u.full_name))
    print("User email:", repr(u.email))
    print("User created_at:", repr(u.created_at))
    print("User created_at isoformat:", u.created_at.isoformat() if u.created_at else None)

complaints = db.query(Complaint).filter(Complaint.user_id == 215, Complaint.is_deleted == False).all()
print("Complaints count:", len(complaints))
for c in complaints:
    print("Complaint is_emergency:", repr(c.is_emergency))
    print("Complaint is_critical:", repr(c.is_critical))

db.close()
