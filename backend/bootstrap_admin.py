"""
CivicCare Secure Administrator Bootstrap Utility
Safe, trusted CLI for initializing the first system administrator.
Enforces strong password policy and bcrypt hashing.
Does NOT expose passwords in logs.
"""
import os
import sys
import re
import argparse
import getpass
from datetime import datetime

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from main import SessionLocal, User, get_password_hash

def validate_password_strength(password: str) -> bool:
    """Password must be at least 8 chars with 1 upper, 1 lower, 1 digit, 1 special char."""
    pwd_regex = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
    return bool(re.match(pwd_regex, password))

def validate_email(email: str) -> bool:
    email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
    return bool(re.match(email_regex, email))

def bootstrap_admin(email: str, password: str, full_name: str = "System Administrator", phone: str = "0000000000"):
    email_clean = email.strip().lower()
    
    if not validate_email(email_clean):
        raise ValueError(f"Invalid email format: '{email_clean}'")
        
    if not validate_password_strength(password):
        raise ValueError("Password must be at least 8 characters, containing 1 uppercase, 1 lowercase, 1 digit, and 1 special character (@$!%*?&).")

    db = SessionLocal()
    try:
        # Check if user with this email already exists
        existing = db.query(User).filter(User.email == email_clean).first()
        if existing:
            if existing.role == "admin":
                print(f"[BOOTSTRAP] Administrator '{email_clean}' already exists (ID: {existing.id}).")
                return existing.id
            else:
                raise ValueError(f"User with email '{email_clean}' already exists as a citizen. Cannot overwrite.")

        # Create new Administrator
        pw_hash = get_password_hash(password)
        admin_user = User(
            full_name=full_name.strip(),
            email=email_clean,
            phone=phone.strip(),
            password_hash=pw_hash,
            role="admin",
            city="Central HQ",
            address="Civic Operations",
            email_verified=True,
            is_active=True,
            created_at=datetime.utcnow()
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        
        print(f"==================================================")
        print(f"✅ Administrator Created Successfully")
        print(f"   User ID : {admin_user.id}")
        print(f"   Name    : {admin_user.full_name}")
        print(f"   Email   : {admin_user.email}")
        print(f"   Role    : {admin_user.role}")
        print(f"   Verified: {admin_user.email_verified}")
        print(f"   Active  : {admin_user.is_active}")
        print(f"==================================================")
        return admin_user.id
    finally:
        db.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="CivicCare Secure Administrator Bootstrap")
    parser.add_argument("--email", required=False, help="Admin email address")
    parser.add_argument("--password", required=False, help="Admin password (leave blank for secure prompt)")
    parser.add_argument("--name", default="System Administrator", help="Admin display name")
    parser.add_argument("--phone", default="0000000000", help="Admin phone number")
    args = parser.parse_args()

    email = args.email
    if not email:
        email = input("Enter Administrator Email: ").strip()

    password = args.password
    if not password:
        password = getpass.getpass("Enter Administrator Password: ")
        confirm = getpass.getpass("Confirm Administrator Password: ")
        if password != confirm:
            print("❌ Passwords do not match.")
            sys.exit(1)

    try:
        bootstrap_admin(email, password, args.name, args.phone)
    except Exception as e:
        print(f"❌ Bootstrap Error: {e}")
        sys.exit(1)

