import os
import re
import io
import jwt
import time
import random
import smtplib
import bcrypt
from datetime import datetime, timedelta
from typing import List, Optional
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from fastapi import FastAPI, Depends, HTTPException, status, Security, File, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import (
    create_engine, Column, Integer, String, Boolean, Float, DateTime, ForeignKey, Text, desc, func, or_, text
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session, relationship

import os
from dotenv import load_dotenv
load_dotenv()

# ==========================================
# ENVIRONMENT CONFIGURATION
# ==========================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_DB_PATH = os.path.join(BASE_DIR, "civiccare.db").replace("\\", "/")
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "civiccare_super_secret_jwt_key_2026")
JWT_ALGORITHM = "HS256"

# Brevo Primary SMTP Configuration
BREVO_SMTP_HOST = os.getenv("BREVO_SMTP_HOST", "smtp-relay.brevo.com")
BREVO_SMTP_PORT = int(os.getenv("BREVO_SMTP_PORT", "587"))
BREVO_SMTP_USER = os.getenv("BREVO_SMTP_USER", "")
BREVO_SMTP_PASS = os.getenv("BREVO_SMTP_PASS", "")
BREVO_FROM_NAME = os.getenv("BREVO_FROM_NAME", "CivicCare")
BREVO_FROM_EMAIL = os.getenv("BREVO_FROM_EMAIL", BREVO_SMTP_USER)

# Gmail / Secondary Fallback SMTP Configuration
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "CivicCare")
SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL", SMTP_USER)

# ==========================================
# DATABASE SETUP (SQLAlchemy)
# ==========================================
engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Ensure SQLite table schema migration for added columns
try:
    with engine.connect() as conn:
        res = conn.execute(text("PRAGMA table_info(complaints)"))
        existing_c_cols = [row[1] for row in res.fetchall()]
        for col_name, col_def in [
            ("is_emergency", "BOOLEAN DEFAULT 0"),
            ("is_critical", "BOOLEAN DEFAULT 0"),
            ("critical_alert_acknowledged", "BOOLEAN DEFAULT 0"),
            ("critical_alert_acknowledged_at", "DATETIME"),
            ("critical_alert_acknowledged_by", "INTEGER")
        ]:
            if col_name not in existing_c_cols:
                conn.execute(text(f"ALTER TABLE complaints ADD COLUMN {col_name} {col_def}"))

        res_u = conn.execute(text("PRAGMA table_info(users)"))
        existing_u_cols = [row[1] for row in res_u.fetchall()]
        for col_name, col_def in [
            ("profile_image", "VARCHAR DEFAULT ''"),
            ("push_notifications_enabled", "BOOLEAN DEFAULT 1"),
            ("email_verified", "BOOLEAN DEFAULT 0")
        ]:
            if col_name not in existing_u_cols:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}"))

        conn.commit()
except Exception as _e:
    pass


# ==========================================
# PASSWORD HASHING
# ==========================================
def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

# ==========================================
# DATABASE MODELS
# ==========================================
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="citizen") # USER or ADMIN
    profile_image = Column(String, default="")
    address = Column(String, default="")
    city = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_active = Column(Boolean, default=True)
    email_verified = Column(Boolean, default=False)
    push_notifications_enabled = Column(Boolean, default=True)

    # Relationships
    complaints = relationship("Complaint", back_populates="creator", foreign_keys="Complaint.user_id")
    assigned_complaints = relationship("Complaint", back_populates="assignee", foreign_keys="Complaint.assigned_admin_id")
    notifications = relationship("Notification", back_populates="user")
    devices = relationship("UserDevice", back_populates="user")

class UserDevice(Base):
    __tablename__ = "user_devices"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    push_token = Column(String, unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_used = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="devices")

class Complaint(Base):
    __tablename__ = "complaints"
    
    id = Column(Integer, primary_key=True, index=True)
    complaint_number = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Nullable for anonymous
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String, nullable=False)
    priority = Column(String, default="Medium")
    status = Column(String, default="SUBMITTED") # SUBMITTED, UNDER_REVIEW, ASSIGNED, IN_PROGRESS, RESOLVED, REJECTED
    is_emergency = Column(Boolean, default=False)  # New flag for emergency reports
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    address = Column(String, nullable=False)
    image_url = Column(String, default="")
    is_deleted = Column(Boolean, default=False)
    
    # Critical Alert System
    is_critical = Column(Boolean, default=False)
    critical_alert_acknowledged = Column(Boolean, default=False)
    critical_alert_acknowledged_at = Column(DateTime, nullable=True)
    critical_alert_acknowledged_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    # AI Fields
    ai_category = Column(String, default="")
    ai_severity = Column(String, default="")
    ai_confidence = Column(Float, default=0.0)
    ai_detected_objects = Column(String, default="")
    ai_recommendation = Column(String, default="")
    ai_analyzed_at = Column(DateTime, nullable=True)
    
    assigned_admin_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    department = Column(String, default="Roads & Infrastructure")
    due_date = Column(DateTime, nullable=True)
    assigned_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    # Relationships
    creator = relationship("User", back_populates="complaints", foreign_keys=[user_id])
    assignee = relationship("User", back_populates="assigned_complaints", foreign_keys=[assigned_admin_id])
    notifications = relationship("Notification", back_populates="complaint")

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=True)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    type = Column(String, nullable=False) # e.g. status_update, achievement, broadcast
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="notifications")
    complaint = relationship("Complaint", back_populates="notifications")

class ComplaintConfirmation(Base):
    __tablename__ = "complaint_confirmations"
    
    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class StatusHistory(Base):
    __tablename__ = "status_history"
    
    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False)
    status = Column(String, nullable=False)
    changed_at = Column(DateTime, default=datetime.utcnow)
    changed_by = Column(Integer, ForeignKey("users.id"), nullable=True)

class ComplaintFeedback(Base):
    __tablename__ = "complaint_feedback"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    rating = Column(Integer, nullable=False)  # 1-5 stars
    result = Column(String, nullable=False)  # yes, partially, no
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    complaint = relationship("Complaint", backref="feedback")
    user = relationship("User", backref="feedbacks")

class AdminRemark(Base):
    __tablename__ = "admin_remarks"
    
    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False)
    admin_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    remark = Column(Text, nullable=False)
    is_public = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class OTPRecord(Base):
    __tablename__ = "otps"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, index=True, nullable=False)
    otp = Column(String, nullable=False)
    expires_at = Column(Float, nullable=False) # timestamp
    attempts = Column(Integer, default=0)
    verified = Column(Boolean, default=False)

class PendingRegistration(Base):
    __tablename__ = "pending_registrations"
    
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, index=True, nullable=False)
    phone = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    otp_hash = Column(String, nullable=False)
    otp_expires_at = Column(Float, nullable=False) # timestamp
    otp_attempts = Column(Integer, default=0)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class ChatMessage(Base):
    __tablename__ = "chatbot_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    text = Column(Text, nullable=False)
    sender = Column(String, nullable=False) # "user" or "ai"
    timestamp = Column(DateTime, default=datetime.utcnow)

class ChatContext(Base):
    __tablename__ = "chatbot_contexts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    state = Column(String, default="NONE") # NONE, AWAITING_CATEGORY, AWAITING_LOCATION, AWAITING_DESCRIPTION, AWAITING_CONFIRMATION
    category = Column(String, nullable=True)
    location = Column(String, nullable=True)
    description = Column(String, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# Create Database tables
Base.metadata.create_all(bind=engine)

# ==========================================
# PYDANTIC MODEL SCHEMAS
# ==========================================
class UserRegister(BaseModel):
    name: str = Field(..., alias="full_name")
    email: EmailStr
    phone: str
    password: str
    address: Optional[str] = ""
    city: Optional[str] = ""
    ward: Optional[str] = ""

    class Config:
         populate_by_name = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenData(BaseModel):
    user_id: int
    email: str
    role: str

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, alias="name")
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    ward: Optional[str] = None
    profile_image: Optional[str] = None
    push_notifications_enabled: Optional[bool] = None

    class Config:
         populate_by_name = True

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class VerifyOTPRequest(BaseModel):
    email: EmailStr = Field(..., alias="identifier")
    otp: str
    purpose: str = "reset"

    class Config:
        populate_by_name = True

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str
    newPassword: str

class ComplaintCreate(BaseModel):
    title: str
    description: str
    category: str
    location: str = Field(..., alias="address")
    priority: Optional[str] = "Medium"
    anonymous: Optional[bool] = False
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    imageUri: Optional[str] = ""

    class Config:
        populate_by_name = True

class ComplaintEdit(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    location: Optional[str] = Field(None, alias="address")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    imageUri: Optional[str] = ""

    class Config:
        populate_by_name = True

class ComplaintUpdateInput(BaseModel):
    status: Optional[str] = None
    message: Optional[str] = None
    assigned_admin_id: Optional[int] = None
    department: Optional[str] = None
    priority: Optional[str] = None
    remark: Optional[str] = None
    is_public_remark: Optional[bool] = True

class ComplaintUpdateStatus(BaseModel):
    status: str # SUBMITTED, UNDER_REVIEW, ASSIGNED, IN_PROGRESS, RESOLVED, REJECTED
    remarks: Optional[str] = None
    message: Optional[str] = None

class RemarkCreate(BaseModel):
    remark: str
    is_public: bool = False

class ComplaintAssign(BaseModel):
    assigned_admin_id: int

class VerifyRegisterOTPRequest(BaseModel):
    email: EmailStr
    otp: str

class ResendRegisterOTPRequest(BaseModel):
    email: EmailStr

class PushTokenRegister(BaseModel):
    token: str

# ==========================================
# BACKEND UTILITIES & DEPS
# ==========================================
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

security = HTTPBearer()

def get_current_user_data(credentials: HTTPAuthorizationCredentials = Security(security)) -> TokenData:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id: int = payload.get("user_id")
        email: str = payload.get("email")
        role: str = payload.get("role")
        if user_id is None or email is None or role is None:
            raise HTTPException(status_code=401, detail="Invalid session token payload")
        return TokenData(user_id=user_id, email=email, role=role)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Session expired or invalid token")

def require_admin(current_user: TokenData = Depends(get_current_user_data)):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403, 
            detail="Access denied. Administrator privileges required."
        )
    return current_user

import hashlib

def hash_otp(otp: str) -> str:
    return hashlib.sha256(otp.encode('utf-8')).hexdigest()

def verify_otp_hash(otp: str, hashed_otp: str) -> bool:
    if not hashed_otp:
        return False
    return hashlib.sha256(otp.encode('utf-8')).hexdigest() == hashed_otp

def generate_otp() -> str:
    env = os.getenv("NODE_ENV", os.getenv("CIVICCARE_ENV", "production")).lower()
    if env in ["development", "test"]:
        return "123456"
    return f"{random.randint(100000, 999999)}"

def send_email_otp(to_email: str, otp: str, subject: str = "CivicCare Email Verification OTP", body: str = None):
    import urllib.request
    import json

    to_email = to_email.strip().lower()

    if not body:
        body = (
            f"CivicCare Email Verification\n\n"
            f"Your verification code is: {otp}\n\n"
            f"This OTP expires in 10 minutes.\n\n"
            f"If you did not request this verification, ignore this email."
        )

    html_content = f"""<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px; margin: 0;">
  <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
    <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 32px 24px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 900;">&#128205; CivicCare</h1>
      <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0 0; font-size: 13px;">Email Verification</p>
    </div>
    <div style="padding: 32px 24px;">
      <p style="color: #374151; font-size: 15px; margin: 0 0 20px 0;">Welcome to CivicCare.</p>
      <p style="color: #374151; font-size: 15px; margin: 0 0 8px 0;"><strong>Your verification code is:</strong></p>
      <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; border: 2px dashed #6366f1;">
        <span style="font-size: 42px; font-weight: 900; color: #6366f1; letter-spacing: 10px; font-family: monospace;">{otp}</span>
      </div>
      <p style="color: #6b7280; font-size: 13px;">&#9203; This OTP expires in <strong>10 minutes</strong>.</p>
      <p style="color: #6b7280; font-size: 13px;">If you did not request this verification, ignore this email.</p>
    </div>
    <div style="background: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #e5e7eb;">
      <p style="color: #9ca3af; font-size: 12px; margin: 0;">Regards, <strong>CivicCare Team</strong></p>
    </div>
  </div>
</body>
</html>"""

    email_sent = False
    last_error = None

    # ==========================================
    # 1. PRIMARY PROVIDER: Brevo Transactional SMTP
    # ==========================================
    if BREVO_SMTP_HOST and BREVO_SMTP_USER and BREVO_SMTP_PASS:
        try:
            print("[OTP EMAIL] Provider: Brevo (SMTP)")
            print(f"[OTP EMAIL] Recipient: {to_email}")

            from_addr = BREVO_FROM_EMAIL or BREVO_SMTP_USER
            from_name = BREVO_FROM_NAME or "CivicCare"

            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{from_name} <{from_addr}>"
            msg["To"] = to_email

            msg.attach(MIMEText(body, "plain"))
            msg.attach(MIMEText(html_content, "html"))

            with smtplib.SMTP(BREVO_SMTP_HOST, BREVO_SMTP_PORT, timeout=15) as server:
                server.starttls()
                server.login(BREVO_SMTP_USER, BREVO_SMTP_PASS)
                print("[OTP EMAIL] SMTP authentication: SUCCESS")
                server.sendmail(from_addr, [to_email], msg.as_string())

            print("[OTP EMAIL] Delivery submission: SUCCESS")
            email_sent = True
            return
        except Exception as e:
            last_error = str(e)
            print("[OTP EMAIL] SMTP authentication/submission: FAILED")
            print(f"[OTP EMAIL] Delivery error: {last_error}")
            print("[OTP EMAIL] Falling back to next available delivery method...")

    # ==========================================
    # 2. SECONDARY PROVIDER: Brevo HTTP API (if Key is configured)
    # ==========================================
    brevo_key = os.getenv("BREVO_API_KEY")
    if not email_sent and brevo_key:
        try:
            print("[OTP EMAIL] Provider: Brevo (API)")
            print(f"[OTP EMAIL] Recipient: {to_email}")

            url = "https://api.brevo.com/v3/smtp/email"
            headers = {
                "api-key": brevo_key,
                "Content-Type": "application/json",
                "Accept": "application/json"
            }
            data = {
                "sender": {"name": BREVO_FROM_NAME or "CivicCare", "email": BREVO_FROM_EMAIL or "noreply@civiccare.app"},
                "to": [{"email": to_email}],
                "subject": subject,
                "htmlContent": html_content
            }
            req = urllib.request.Request(
                url, 
                data=json.dumps(data).encode("utf-8"), 
                headers=headers,
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=15) as response:
                res_body = response.read().decode("utf-8")
                print("[OTP EMAIL] Delivery submission: SUCCESS")
                email_sent = True
                return
        except Exception as e:
            last_error = str(e)
            print("[OTP EMAIL] Delivery submission: FAILED")
            print(f"[OTP EMAIL] Delivery error: {last_error}")
            print("[OTP EMAIL] Falling back to Gmail SMTP...")

    # ==========================================
    # 3. FALLBACK PROVIDER: Gmail SMTP
    # ==========================================
    if not email_sent and SMTP_HOST and SMTP_USER and SMTP_PASS:
        try:
            print("[OTP EMAIL] Provider: Gmail (SMTP Fallback)")
            print(f"[OTP EMAIL] Recipient: {to_email}")

            from_addr = SMTP_FROM_EMAIL or SMTP_USER
            from_name = SMTP_FROM_NAME or "CivicCare"

            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{from_name} <{from_addr}>"
            msg["To"] = to_email

            msg.attach(MIMEText(body, "plain"))
            msg.attach(MIMEText(html_content, "html"))

            with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as server:
                server.starttls()
                server.login(SMTP_USER, SMTP_PASS)
                print("[OTP EMAIL] SMTP authentication: SUCCESS")
                server.sendmail(from_addr, [to_email], msg.as_string())

            print("[OTP EMAIL] Delivery submission: SUCCESS")
            email_sent = True
            return
        except smtplib.SMTPAuthenticationError as e:
            last_error = str(e)
            print("[OTP EMAIL] SMTP authentication: FAILED")
            print(f"[OTP EMAIL] Delivery error: {last_error}")
        except Exception as e:
            last_error = str(e)
            print("[OTP EMAIL] Delivery submission: FAILED")
            print(f"[OTP EMAIL] Delivery error: {last_error}")

    # ==========================================
    # 4. FAILURE HANDLING
    # ==========================================
    if not email_sent:
        print("[OTP EMAIL] Delivery submission: FAILED")
        print(f"[OTP EMAIL] All providers failed. Last error: {last_error}")
        raise HTTPException(
            status_code=503,
            detail=f"Unable to send verification email. Error: {last_error}"
        )

# ==========================================
# PUSH NOTIFICATION UTILITY
# ==========================================
import urllib.request
import json
import threading

def _send_push_worker(expo_push_token: str, title: str, body: str, data: dict):
    url = "https://exp.host/--/api/v2/push/send"
    payload = {
        "to": expo_push_token,
        "title": title,
        "body": body,
        "sound": "emergency-buzzer.mp3",
        "priority": "high",
        "channelId": "emergency-alerts",
        "badge": 1
    }
    if data:
        payload["data"] = data
        
    try:
        req = urllib.request.Request(
            url, 
            data=json.dumps(payload).encode("utf-8"), 
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            pass
    except Exception as e:
        print(f"[PUSH ERROR] Failed to send push notification to {expo_push_token}: {e}")

def send_push_notification_sync(expo_push_token: str, title: str, body: str, data: dict = None):
    threading.Thread(target=_send_push_worker, args=(expo_push_token, title, body, data), daemon=True).start()

# ==========================================
# MUNICIPAL DEPARTMENT & SLA UTILITIES
# ==========================================
CATEGORY_DEPARTMENT_MAP = {
    "Road Damage": "Roads & Infrastructure",
    "Damaged_Infrastructure": "Roads & Infrastructure",
    "Garbage / Waste": "Sanitation & Waste",
    "Garbage_Waste": "Sanitation & Waste",
    "Water Supply": "Water & Drainage",
    "Water_Leakage_Flooding": "Water & Drainage",
    "Drainage": "Water & Drainage",
    "Sewage": "Water & Drainage",
    "Street Light": "Electricity & Lighting",
    "Broken_Streetlight": "Electricity & Lighting",
    "Electricity": "Electricity & Lighting",
    "Public Transport": "Traffic & Transportation",
    "Traffic": "Traffic & Transportation",
    "Road_Accident": "Traffic & Transportation",
    "Public Safety": "Public Safety",
    "Fallen_Tree": "Public Safety",
    "Fire": "Emergency Services",
    "Other": "General Municipal Services"
}

def get_department_for_category(category: str) -> str:
    if not category:
        return "General Municipal Services"
    if category in CATEGORY_DEPARTMENT_MAP:
        return CATEGORY_DEPARTMENT_MAP[category]
    for k, v in CATEGORY_DEPARTMENT_MAP.items():
        if k.lower() == category.lower():
            return v
    return "General Municipal Services"

def calculate_sla_due_date(created_at: datetime, priority: str, is_emergency: bool = False, is_critical: bool = False) -> datetime:
    if not created_at:
        created_at = datetime.utcnow()
    p = priority.upper() if priority else "MEDIUM"
    if is_emergency or is_critical or p == "CRITICAL":
        hours = 4  # 4 hours SLA
    elif p == "HIGH":
        hours = 24  # 24 hours SLA
    elif p == "LOW":
        hours = 120 # 5 days SLA
    else:
        hours = 72  # 3 days SLA
    return created_at + timedelta(hours=hours)

def get_sla_status(due_date: datetime, status: str, resolved_at: datetime = None) -> str:
    if not due_date:
        return "ON TIME"
    norm_status = status.upper() if status else ""
    if norm_status == "RESOLVED":
        if resolved_at and resolved_at > due_date:
            return "OVERDUE"
        return "ON TIME"
    
    now = datetime.utcnow()
    if now > due_date:
        return "OVERDUE"
    elif (due_date - now) <= timedelta(hours=12):
        return "DUE SOON"
    return "ON TIME"

def ensure_db_schema_and_backfill():
    try:
        from sqlalchemy import inspect, text
        inspector = inspect(engine)
        if "complaints" in inspector.get_table_names():
            columns = [c["name"] for c in inspector.get_columns("complaints")]
            with engine.connect() as conn:
                if "department" not in columns:
                    conn.execute(text("ALTER TABLE complaints ADD COLUMN department VARCHAR DEFAULT 'General Municipal Services'"))
                if "due_date" not in columns:
                    conn.execute(text("ALTER TABLE complaints ADD COLUMN due_date DATETIME"))
                if "assigned_at" not in columns:
                    conn.execute(text("ALTER TABLE complaints ADD COLUMN assigned_at DATETIME"))
                conn.commit()

        # Backfill existing missing values
        db = SessionLocal()
        try:
            complaints = db.query(Complaint).all()
            updated = False
            for c in complaints:
                if not getattr(c, "department", None):
                    c.department = get_department_for_category(c.category)
                    updated = True
                if not getattr(c, "due_date", None):
                    c.due_date = calculate_sla_due_date(c.created_at, c.priority, c.is_emergency, c.is_critical)
                    updated = True
            if updated:
                db.commit()
        finally:
            db.close()
    except Exception as e:
        print(f"[DB INIT] Schema auto-migration notice: {e}")

# Run schema check immediately on module load
ensure_db_schema_and_backfill()

# ==========================================
# FASTAPI APP INITIALIZATION
# ==========================================
app = FastAPI(title="CivicCare Complete API Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory to serve images
uploads_dir = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# SEED DEFAULT DATA & RUN MIGRATIONS
@app.on_event("startup")
def seed_data():
    print(f"SMTP_HOST configured: {'YES' if SMTP_HOST else 'NO'}")
    print(f"SMTP_PORT configured: {'YES' if SMTP_PORT else 'NO'}")
    print(f"SMTP_USERNAME configured: {'YES' if SMTP_USER else 'NO'}")
    print(f"SMTP_PASSWORD configured: {'YES' if SMTP_PASS else 'NO'}")
    print(f"EMAIL_FROM configured: {'YES' if SMTP_FROM_EMAIL else 'NO'}")
    
    # 1. Run migration for missing column
    try:
        from sqlalchemy import inspect, text
        inspector = inspect(engine)
        user_columns = [col["name"] for col in inspector.get_columns("users")]
        if "email_verified" not in user_columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN email_verified BOOLEAN DEFAULT 1"))
            print("[MIGRATION] Added email_verified column to users table")
        
        complaint_columns = [col["name"] for col in inspector.get_columns("complaints")]
        if "is_deleted" not in complaint_columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE complaints ADD COLUMN is_deleted BOOLEAN DEFAULT 0"))
            print("[MIGRATION] Added is_deleted column to complaints table")

        ensure_db_schema_and_backfill()

    except Exception as e:
        print("[MIGRATION WARNING] Failed to run migration:", e)

    # 2. Seed default data
    db = SessionLocal()
    try:
        # Seed Super Admin
        admin_email = os.getenv("CIVICCARE_ADMIN_EMAIL", "admin@civiccare.com")
        admin_password = os.getenv("CIVICCARE_ADMIN_PASSWORD", "adminpassword")
        admin = db.query(User).filter(User.email == admin_email).first()
        if not admin:
            admin_user = User(
                full_name="Super Admin",
                email=admin_email,
                phone="0000000000",
                password_hash=get_password_hash(admin_password),
                role="admin",
                city="Central HQ",
                email_verified=True
            )
            db.add(admin_user)
            db.commit()
            print(f"[SEED] Created Admin Account: {admin_email}")
        else:
            # Enforce verified
            if not getattr(admin, "email_verified", True):
                admin.email_verified = True
                db.commit()

    except Exception as e:
        print("[SEED ERROR] Seeding failed:", e)
    finally:
        db.close()

# ==========================================
# AUTH ENDPOINTS & HEALTH
# ==========================================
@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        user_count = db.query(func.count(User.id)).scalar()
        return {
            "status": "ok",
            "database": "connected",
            "user_count": user_count
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Database connection failed: {str(e)}"
        )

class EmailTestRequest(BaseModel):
    email: str

@app.post("/health/email-test")
def email_test(req: EmailTestRequest):
    try:
        send_email_otp(
            to_email=req.email,
            otp="TESTING",
            subject="CivicCare Email Test",
            body="CivicCare email service is working correctly."
        )
        return {"status": "success", "message": f"Test email sent to {req.email}"}
    except Exception as e:
        # send_email_otp will raise HTTPException(503) if it fails, which FastAPI will catch and return nicely
        raise e

@app.post("/auth/register")
@app.post("/auth/signup")
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    email_clean = user_data.email.lower().strip()
    print(f"[OTP DEBUG] User entered email: {email_clean}")
    print(f"[OTP DEBUG] SMTP sender: configured ({SMTP_FROM_EMAIL})")
    print(f"[OTP DEBUG] SMTP recipient: {email_clean}")
    
    # 1. Validate unique email in permanent users table
    existing_email = db.query(User).filter(User.email == email_clean).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please login.")
        
    # 2. Validate unique phone in permanent users table
    existing_phone = db.query(User).filter(User.phone == user_data.phone.strip()).first()
    if existing_phone:
        raise HTTPException(status_code=400, detail="Phone number already registered")

    # 3. Validate password strength
    pwd_regex = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
    if not re.match(pwd_regex, user_data.password):
        raise HTTPException(
            status_code=400, 
            detail="Password must contain at least 8 characters, 1 uppercase, 1 lowercase, 1 number, and 1 special character."
        )

    # 4. Generate OTP (Secure random 6-digit or fixed in dev)
    otp = generate_otp()
    otp_hash_val = hash_otp(otp)
    expires_at = time.time() + 300 # 5 minutes

    # 5. Clean up any existing pending registrations for this email
    db.query(PendingRegistration).filter(PendingRegistration.email == email_clean).delete()

    # 6. Save details to pending_registrations table
    pending = PendingRegistration(
        full_name=user_data.name.strip(),
        email=email_clean,
        phone=user_data.phone.strip(),
        password_hash=get_password_hash(user_data.password),
        otp_hash=otp_hash_val,
        otp_expires_at=expires_at,
        otp_attempts=0,
        is_verified=False
    )
    try:
        db.add(pending)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Registration failed during database initialization.")

    # 7. Send OTP professional email
    subject = "CivicCare – Verify Your Email"
    body = (
        f"Hello {user_data.name.strip()},\n\n"
        f"Thank you for registering with CivicCare.\n\n"
        f"Your verification OTP is:\n\n"
        f"{otp}\n\n"
        f"This OTP will expire in 5 minutes.\n\n"
        f"If you did not create this account, please ignore this email.\n\n"
        f"Regards,\n"
        f"CivicCare Team"
    )
    send_email_otp(email_clean, otp, subject, body)
    
    return {"message": "OTP sent successfully. Check your email."}

@app.post("/auth/register/verify-otp")
def register_verify_otp(req: VerifyRegisterOTPRequest, db: Session = Depends(get_db)):
    email_clean = req.email.lower().strip()
    
    # 1. Fetch pending registration
    pending = db.query(PendingRegistration).filter(PendingRegistration.email == email_clean).first()
    if not pending:
        raise HTTPException(status_code=400, detail="No pending registration found for this email.")
        
    # 2. Check maximum attempts
    if pending.otp_attempts >= 5:
        db.delete(pending)
        db.commit()
        raise HTTPException(status_code=400, detail="Too many attempts. Please request a new OTP.")
        
    pending.otp_attempts += 1
    
    # 3. Check expiration
    if time.time() > pending.otp_expires_at:
        db.delete(pending)
        db.commit()
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new OTP.")
        
    # 4. Check correctness
    if not verify_otp_hash(req.otp.strip(), pending.otp_hash):
        db.commit() # save incremented attempt count
        raise HTTPException(status_code=400, detail="Invalid OTP. Please try again.")
        
    # 5. Success! Double check user email race conditions
    existing_email = db.query(User).filter(User.email == email_clean).first()
    if existing_email:
        db.delete(pending)
        db.commit()
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please login.")

    # Create permanent User record
    new_user = User(
        full_name=pending.full_name,
        email=pending.email,
        phone=pending.phone,
        password_hash=pending.password_hash,
        role="citizen",
        email_verified=True,
        city="Ward 7"
    )
    try:
        db.add(new_user)
        db.delete(pending)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Verification completed but user record creation failed.")
        
    return {"message": "Email verified successfully!"}

@app.post("/auth/register/resend-otp")
def register_resend_otp(req: ResendRegisterOTPRequest, db: Session = Depends(get_db)):
    email_clean = req.email.lower().strip()
    
    pending = db.query(PendingRegistration).filter(PendingRegistration.email == email_clean).first()
    if not pending:
        raise HTTPException(status_code=400, detail="No pending registration found for this email.")
        
    # Cooldown check: enforce minimum 60 seconds? 
    # Usually handled by client, but we allow instant refresh to generate new OTP for robust developer testing.
    
    # Generate new OTP
    otp = generate_otp()
    pending.otp_hash = hash_otp(otp)
    pending.otp_expires_at = time.time() + 300
    pending.otp_attempts = 0
    
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to regenerate OTP. Please try again.")
        
    subject = "CivicCare – Verify Your Email"
    body = (
        f"Hello {pending.full_name},\n\n"
        f"Thank you for registering with CivicCare.\n\n"
        f"Your verification OTP is:\n\n"
        f"{otp}\n\n"
        f"This OTP will expire in 5 minutes.\n\n"
        f"If you did not create this account, please ignore this email.\n\n"
        f"Regards,\n"
        f"CivicCare Team"
    )
    send_email_otp(email_clean, otp, subject, body)
    
    return {"message": "OTP resent successfully."}

@app.post("/auth/login")
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    email_clean = login_data.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Account not found. Please register first.")
        
    if not verify_password(login_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect password.")
        
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")
        
    if not getattr(user, "email_verified", True):
        raise HTTPException(status_code=400, detail="Please verify your email before logging in.")

    # Generate JWT token
    payload = {
        "user_id": user.id,
        "email": user.email,
        "role": user.role,
        "exp": datetime.utcnow() + timedelta(days=7)
    }
    token = jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    
    return {
        "token": token,
        "user": {
            "id": str(user.id),
            "name": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "role": user.role.lower(),
            "city": user.city
        }
    }

@app.post("/auth/forgot-password")
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email_clean = req.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Account not found. Please register first.")
        
    # Generate OTP
    otp = generate_otp()
    otp_hash_val = hash_otp(otp)
    
    # Store OTP hash in DB (expires in 5 minutes)
    otp_record = db.query(OTPRecord).filter(OTPRecord.email == email_clean).first()
    if otp_record:
        otp_record.otp = otp_hash_val
        otp_record.expires_at = time.time() + 300
        otp_record.attempts = 0
        otp_record.verified = False
    else:
        otp_record = OTPRecord(
            email=email_clean,
            otp=otp_hash_val,
            expires_at=time.time() + 300,
            attempts=0,
            verified=False
        )
        db.add(otp_record)
        
    db.commit()
    send_email_otp(email_clean, otp)
    return {"message": "OTP sent successfully. Check your email."}

@app.post("/auth/verify-otp")
def verify_otp(req: VerifyOTPRequest, db: Session = Depends(get_db)):
    email_clean = req.email.lower().strip()
    otp_record = db.query(OTPRecord).filter(OTPRecord.email == email_clean).first()
    
    if not otp_record:
        raise HTTPException(status_code=400, detail="No OTP request found for this account.")
        
    if otp_record.attempts >= 5:
        db.delete(otp_record)
        db.commit()
        raise HTTPException(status_code=429, detail="Maximum attempts reached. Request a new OTP.")
        
    otp_record.attempts += 1
    
    if time.time() > otp_record.expires_at:
        db.delete(otp_record)
        db.commit()
        raise HTTPException(status_code=410, detail="OTP has expired. Request a new OTP.")
        
    if not verify_otp_hash(req.otp.strip(), otp_record.otp):
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid OTP verification code.")
        
    otp_record.verified = True
    db.commit()
    return {"message": "OTP verified successfully."}

@app.post("/auth/reset-password")
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    email_clean = req.email.lower().strip()
    otp_record = db.query(OTPRecord).filter(OTPRecord.email == email_clean).first()
    
    if not otp_record or not otp_record.verified or not verify_otp_hash(req.otp.strip(), otp_record.otp):
        raise HTTPException(status_code=400, detail="OTP has not been verified yet.")
        
    user = db.query(User).filter(User.email == email_clean).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
        
    # Validation check for strong password
    pwd_regex = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
    if not re.match(pwd_regex, req.newPassword):
        raise HTTPException(
            status_code=400, 
            detail="Password must contain at least 8 characters, 1 uppercase, 1 lowercase, 1 number, and 1 special character."
        )

    # Hash new password
    user.password_hash = get_password_hash(req.newPassword)
    db.delete(otp_record)
    db.commit()
    return {"message": "Password reset successfully."}

# ==========================================
# USER PROFILE ENDPOINTS
# ==========================================
@app.get("/users/me")
def get_profile(current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == current_user.user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="Session invalid: User no longer exists")
    return {
        "id": str(user.id),
        "name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "address": user.address,
        "city": user.city,
        "profile_image": user.profile_image,
        "profileImage": user.profile_image,
        "push_notifications_enabled": getattr(user, "push_notifications_enabled", True),
        "role": user.role.lower()
    }

@app.put("/users/me")
@app.put("/users/{user_id}")
def update_profile(
    user_id: Optional[int] = None,
    profile_data: UserProfileUpdate = None, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    target_id = user_id if user_id is not None else current_user.user_id
    
    # Access control check
    if current_user.role != "admin" and current_user.user_id != target_id:
        raise HTTPException(status_code=403, detail="Access denied. You cannot edit other users' profiles.")
        
    user = db.query(User).filter(User.id == target_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if profile_data.full_name is not None:
        user.full_name = profile_data.full_name.strip()
    if profile_data.phone is not None:
        user.phone = profile_data.phone.strip()
    if profile_data.address is not None:
        user.address = profile_data.address.strip()
    if profile_data.city is not None:
        user.city = profile_data.city.strip()
    if profile_data.ward is not None:
        user.city = profile_data.ward.strip() # Map ward to city/ward field
    if profile_data.profile_image is not None:
        user.profile_image = profile_data.profile_image
    if profile_data.push_notifications_enabled is not None:
        user.push_notifications_enabled = profile_data.push_notifications_enabled
        
    db.commit()
    db.refresh(user)
    return {
        "id": str(user.id),
        "name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "address": user.address,
        "city": user.city,
        "profile_image": user.profile_image,
        "profileImage": user.profile_image,
        "push_notifications_enabled": getattr(user, "push_notifications_enabled", True),
        "role": user.role.lower()
    }

@app.post("/users/me/push-token")
def register_push_token(req: PushTokenRegister, current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    existing = db.query(UserDevice).filter(UserDevice.push_token == req.token).first()
    if existing:
        if existing.user_id != current_user.user_id:
            existing.user_id = current_user.user_id
        existing.last_used = datetime.utcnow()
    else:
        new_device = UserDevice(
            user_id=current_user.user_id,
            push_token=req.token
        )
        db.add(new_device)
    db.commit()
    return {"status": "ok"}

@app.post("/admin/push-token")
def register_admin_push_token(req: PushTokenRegister, current_user: TokenData = Depends(require_admin), db: Session = Depends(get_db)):
    if not req.token:
        raise HTTPException(status_code=400, detail="Push token is required")
    existing = db.query(UserDevice).filter(UserDevice.push_token == req.token).first()
    if existing:
        if existing.user_id != current_user.user_id:
            existing.user_id = current_user.user_id
        existing.last_used = datetime.utcnow()
    else:
        new_device = UserDevice(
            user_id=current_user.user_id,
            push_token=req.token
        )
        db.add(new_device)
    db.commit()
    return {"status": "ok", "message": "Admin push token registered successfully"}

# Profile image upload
@app.put("/users/{user_id}/profile-image")
async def upload_profile_image(
    user_id: int,
    profileImage: UploadFile = File(...),
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    # Access control
    if current_user.role != "admin" and current_user.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Validate file type
    allowed = ["image/jpeg", "image/png", "image/webp"]
    if profileImage.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, and WebP images are allowed.")

    # Create uploads directory
    uploads_dir = os.path.join(os.path.dirname(__file__), "uploads")
    os.makedirs(uploads_dir, exist_ok=True)

    # Delete old file if exists
    if user.profile_image:
        old_path = os.path.join(os.path.dirname(__file__), user.profile_image.lstrip("/"))
        if os.path.exists(old_path):
            try:
                os.remove(old_path)
            except Exception:
                pass

    # Save new file — use millisecond timestamp + random suffix to guarantee uniqueness
    # even when multiple uploads happen within the same second
    import random
    import string
    rand_suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=6))
    ms_timestamp = int(time.time() * 1000)
    ext = os.path.splitext(profileImage.filename)[1] or ".jpg"
    filename = f"profile_{user_id}_{ms_timestamp}_{rand_suffix}{ext}"
    filepath = os.path.join(uploads_dir, filename)

    contents = await profileImage.read()
    with open(filepath, "wb") as f:
        f.write(contents)

    user.profile_image = f"/uploads/{filename}"
    db.commit()
    db.refresh(user)

    return {
        "id": str(user.id),
        "name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "address": user.address,
        "city": user.city,
        "profileImage": user.profile_image,
        "profile_image": user.profile_image,
        "role": user.role.lower()
    }

# Profile image delete
@app.delete("/users/{user_id}/profile-image")
def delete_profile_image(
    user_id: int,
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    # Access control
    if current_user.role != "admin" and current_user.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied.")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Delete the file from disk
    if user.profile_image:
        filepath = os.path.join(os.path.dirname(__file__), user.profile_image.lstrip("/"))
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except Exception:
                pass

    user.profile_image = ""
    db.commit()
    db.refresh(user)

    return {
        "id": str(user.id),
        "name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "address": user.address,
        "city": user.city,
        "profileImage": "",
        "profile_image": "",
        "role": user.role.lower()
    }

# Complaint image upload
@app.post("/complaints/upload-image")
async def upload_complaint_image(
    complaintImage: UploadFile = File(...),
    current_user: TokenData = Depends(get_current_user_data)
):
    allowed = ["image/jpeg", "image/png", "image/webp"]
    if complaintImage.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, and WebP images are allowed.")

    uploads_dir = os.path.join(os.path.dirname(__file__), "uploads")
    os.makedirs(uploads_dir, exist_ok=True)

    import random
    import string
    import time
    
    rand_suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=6))
    ms_timestamp = int(time.time() * 1000)
    ext = os.path.splitext(complaintImage.filename)[1] or ".jpg"
    filename = f"complaint_{current_user.user_id}_{ms_timestamp}_{rand_suffix}{ext}"
    filepath = os.path.join(uploads_dir, filename)

    contents = await complaintImage.read()
    with open(filepath, "wb") as f:
        f.write(contents)

    return {"image_url": f"/uploads/{filename}"}

# Serve uploaded files
from fastapi.staticfiles import StaticFiles
_uploads_dir = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(_uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=_uploads_dir), name="uploads")

# ==========================================
# CITIZEN COMPLAINT ENDPOINTS
# ==========================================
@app.post("/complaints", status_code=201)
async def create_complaint(
    complaint_data: ComplaintCreate, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    year = datetime.utcnow().year
    count = db.query(func.count(Complaint.id)).scalar() or 0
    complaint_num = f"CC-{year}-{str(count + 1).zfill(6)}"
    while db.query(Complaint).filter(Complaint.complaint_number == complaint_num).first() is not None:
        count += 1
        complaint_num = f"CC-{year}-{str(count + 1).zfill(6)}"
    
    # Auto-infer department and calculate SLA due date
    department = get_department_for_category(complaint_data.category)
    now = datetime.utcnow()
    is_emerg_or_crit = complaint_data.priority == "CRITICAL" or getattr(complaint_data, "is_emergency", False)
    due_date = calculate_sla_due_date(now, complaint_data.priority, is_emergency=is_emerg_or_crit, is_critical=is_emerg_or_crit)

    # Save to db
    new_complaint = Complaint(
        complaint_number=complaint_num,
        user_id=None if complaint_data.anonymous else current_user.user_id,
        title=complaint_data.title.strip(),
        description=complaint_data.description.strip(),
        category=complaint_data.category,
        department=department,
        due_date=due_date,
        priority=complaint_data.priority,
        status="SUBMITTED",
        address=complaint_data.location.strip(),
        image_url=complaint_data.imageUri,
        latitude=complaint_data.latitude,
        longitude=complaint_data.longitude
    )
    
    # Setup initial mock AI values for API consistency
    new_complaint.ai_category = complaint_data.category
    new_complaint.ai_severity = complaint_data.priority
    new_complaint.ai_confidence = 94.5
    new_complaint.ai_recommendation = f"Route to {department} for immediate dispatch."
    new_complaint.ai_analyzed_at = datetime.utcnow()
    
    # Handle emergency / critical flag if submitted via standard complaints endpoint
    if complaint_data.priority == "CRITICAL" or getattr(complaint_data, "is_emergency", False):
        new_complaint.is_emergency = True
        new_complaint.is_critical = True
    
    db.add(new_complaint)
    db.commit()
    db.refresh(new_complaint)

    # Broadcast to admins if critical or emergency
    if new_complaint.is_critical or new_complaint.is_emergency:
        import asyncio
        try:
            citizen_info = None
            if not complaint_data.anonymous and current_user.user_id:
                user_record = db.query(User).filter(User.id == current_user.user_id).first()
                if user_record:
                    citizen_info = {
                        "full_name": user_record.full_name,
                        "phone": user_record.phone,
                        "email": user_record.email,
                        "user_id": user_record.id
                    }

            await ws_manager.broadcast_to_admins({
                "type": "CRITICAL_ALERT",
                "complaint_id": new_complaint.id,
                "complaint_number": new_complaint.complaint_number,
                "title": new_complaint.title,
                "category": new_complaint.category,
                "priority": new_complaint.priority,
                "location": new_complaint.address,
                "timestamp": format_datetime_iso(getattr(new_complaint, "created_at", None)),
                "citizen": citizen_info
            }, db)
        except Exception as e:
            print(f"[WS DEBUG] Broadcast trigger error in POST /complaints: {e}")
    
    # Seed notification
    if not complaint_data.anonymous:
        notif = Notification(
            user_id=current_user.user_id,
            complaint_id=new_complaint.id,
            title="Complaint Submitted",
            message=f"Your complaint {new_complaint.complaint_number} has been submitted successfully.",
            type="complaint_submitted"
        )
        db.add(notif)
        db.commit()
        db.refresh(new_complaint)
        
        # Push notification
        current_user_record = db.query(User).filter(User.id == current_user.user_id).first()
        if current_user_record and getattr(current_user_record, "push_notifications_enabled", True):
            for device in current_user_record.devices:
                send_push_notification_sync(
                    device.push_token, 
                    "CivicCare", 
                    f"Your complaint #{new_complaint.id} has been submitted successfully.", 
                    {"complaint_id": new_complaint.id, "type": "complaint_submitted"}
                )
    
    # Create StatusHistory entry
    status_history = StatusHistory(
        complaint_id=new_complaint.id,
        status="SUBMITTED",
        changed_by=current_user.user_id
    )
    db.add(status_history)
    db.commit()

    # Form details response
    return {
        "id": str(new_complaint.id),
        "complaint_number": new_complaint.complaint_number,
        "title": new_complaint.title,
        "status": new_complaint.status,
        "priority": new_complaint.priority,
        "category": new_complaint.category
    }


@app.post("/emergency-reports", status_code=201)
async def create_emergency_report(
    complaint_data: ComplaintCreate,
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    year = datetime.utcnow().year
    count = db.query(func.count(Complaint.id)).scalar() or 0
    complaint_num = f"EC-{year}-{str(count + 1).zfill(6)}"
    while db.query(Complaint).filter(Complaint.complaint_number == complaint_num).first() is not None:
        count += 1
        complaint_num = f"EC-{year}-{str(count + 1).zfill(6)}"

    dept = get_department_for_category(complaint_data.category)
    now = datetime.utcnow()
    due_date = calculate_sla_due_date(now, "CRITICAL", is_emergency=True, is_critical=True)

    # Create emergency complaint with high priority and flag
    new_complaint = Complaint(
        complaint_number=complaint_num,
        user_id=None if complaint_data.anonymous else current_user.user_id,
        title=complaint_data.title.strip(),
        description=complaint_data.description.strip(),
        category=complaint_data.category,
        department=dept,
        due_date=due_date,
        priority="HIGH",
        status="SUBMITTED",
        address=complaint_data.location.strip(),
        image_url=complaint_data.imageUri,
        latitude=complaint_data.latitude,
        longitude=complaint_data.longitude,
        is_emergency=True,
    )

    # Mock AI values for consistency
    new_complaint.ai_category = complaint_data.category
    new_complaint.ai_severity = "CRITICAL"
    new_complaint.ai_confidence = 99.9
    new_complaint.ai_recommendation = "Immediate response required"
    new_complaint.ai_analyzed_at = datetime.utcnow()
    
    # Mark as critical incident
    new_complaint.is_critical = True
    new_complaint.priority = "CRITICAL"

    db.add(new_complaint)
    db.commit()
    db.refresh(new_complaint)

    # Notification for the citizen if not anonymous
    if not complaint_data.anonymous:
        notif = Notification(
            user_id=current_user.user_id,
            complaint_id=new_complaint.id,
            title="Emergency Report Created",
            message=f"Your emergency report {new_complaint.complaint_number} has been received.",
            type="emergency_created",
        )
        db.add(notif)
        db.commit()
        # Push notification
        user_record = db.query(User).filter(User.id == current_user.user_id).first()
        if user_record and getattr(user_record, "push_notifications_enabled", True):
            for device in user_record.devices:
                send_push_notification_sync(
                    device.push_token,
                    "CivicCare",
                    f"Emergency report #{new_complaint.complaint_number} submitted.",
                    {"complaint_id": new_complaint.id, "type": "emergency_submitted"}
                )

    # Create StatusHistory entry
    status_history = StatusHistory(
        complaint_id=new_complaint.id,
        status="SUBMITTED",
        changed_by=current_user.user_id,
    )
    db.add(status_history)
    db.commit()
    
    # Create admin notification for all admins & dispatch native push notifications
    admins = db.query(User).filter(User.role == "admin", User.is_active == True).all()
    for admin in admins:
        admin_notif = Notification(
            user_id=admin.id,
            complaint_id=new_complaint.id,
            title="🚨 CRITICAL INCIDENT",
            message=f"A critical complaint requires immediate attention. Complaint: {new_complaint.complaint_number}",
            type="critical_alert"
        )
        db.add(admin_notif)
        
        # Dispatch native push to admin devices
        if hasattr(admin, "devices") and admin.devices:
            for device in admin.devices:
                if device.push_token:
                    send_push_notification_sync(
                        device.push_token,
                        "🚨 CRITICAL EMERGENCY",
                        f"Emergency report #{new_complaint.complaint_number}: {new_complaint.title}",
                        {
                            "complaint_id": new_complaint.id,
                            "complaint_number": new_complaint.complaint_number,
                            "category": new_complaint.category,
                            "priority": new_complaint.priority,
                            "location": new_complaint.address,
                            "type": "CRITICAL_ALERT"
                        }
                    )
    db.commit()

    # Trigger async WebSocket to all admins
    import asyncio
    try:
        citizen_info = None
        if not complaint_data.anonymous and current_user.user_id:
            user_record = db.query(User).filter(User.id == current_user.user_id).first()
            if user_record:
                citizen_info = {
                    "full_name": user_record.full_name,
                    "phone": user_record.phone,
                    "email": user_record.email,
                    "user_id": user_record.id
                }

        await ws_manager.broadcast_to_admins({
            "type": "CRITICAL_ALERT",
            "complaint_id": new_complaint.id,
            "complaint_number": new_complaint.complaint_number,
            "title": new_complaint.title,
            "category": new_complaint.category,
            "priority": new_complaint.priority,
            "location": new_complaint.address,
            "timestamp": new_complaint.created_at.isoformat() + "Z" if new_complaint.created_at else None,
            "citizen": citizen_info
        }, db)
    except Exception as e:
        print(f"[WS DEBUG] Broadcast trigger error in POST /emergency-reports: {e}")

    return {
        "id": str(new_complaint.id),
        "complaint_number": new_complaint.complaint_number,
        "title": new_complaint.title,
        "description": new_complaint.description,
        "status": new_complaint.status,
        "priority": new_complaint.priority,
        "category": new_complaint.category,
        "is_emergency": new_complaint.is_emergency,
        "userId": str(new_complaint.user_id) if new_complaint.user_id else None,
        "location": new_complaint.address,
        "createdAt": new_complaint.created_at.isoformat() + "Z" if new_complaint.created_at else None,
    }

@app.get("/complaints")
def get_complaints(
    userId: Optional[int] = None, 
    status: Optional[str] = None, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    query = db.query(Complaint).filter(Complaint.is_deleted == False)
    
    # Regular users can only see their own complaints
    if current_user.role != "admin":
        query = query.filter(Complaint.user_id == current_user.user_id)
    elif userId is not None:
        query = query.filter(Complaint.user_id == userId)
        
    if status and status != "All":
        query = query.filter(Complaint.status == status)
        
    results = query.order_by(desc(Complaint.created_at)).all()
    
    output = []
    for c in results:
        output.append({
            "id": str(c.id),
            "userId": str(c.user_id),
            "complaint_number": c.complaint_number,
            "title": c.title,
            "description": c.description,
            "category": c.category,
            "priority": c.priority,
            "status": c.status,
            "location": c.address,
            "address": c.address,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "imageUri": c.image_url,
            "createdAt": c.created_at.isoformat() + "Z"
        })
    return output


import math

def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0 # km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

@app.get("/complaints/nearby")
def get_nearby_complaints(
    lat: float, 
    lon: float, 
    radius: float = 5.0, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    # Fetch all complaints that have lat/lon
    results = db.query(Complaint).filter(Complaint.is_deleted == False, Complaint.latitude.isnot(None), Complaint.longitude.isnot(None)).all()
    
    output = []
    for c in results:
        dist = haversine(lat, lon, c.latitude, c.longitude)
        if dist <= radius:
            output.append({
                "id": str(c.id),
                "complaint_number": c.complaint_number,
                "title": c.title,
                "description": c.description,
                "category": c.category,
                "priority": c.priority,
                "status": c.status,
                "location": c.address,
                "address": c.address,
                "latitude": c.latitude,
                "longitude": c.longitude,
                "imageUri": c.image_url,
                "distance": round(dist, 2),
                "createdAt": c.created_at.isoformat() + "Z"
            })
    
    # Sort by distance
    output.sort(key=lambda x: x['distance'])
    return output

@app.post("/complaints/{complaint_id}/confirm")
def confirm_complaint(
    complaint_id: int, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    # Check if already confirmed
    existing = db.query(ComplaintConfirmation).filter(
        ComplaintConfirmation.complaint_id == complaint_id, 
        ComplaintConfirmation.user_id == current_user.user_id
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="You have already confirmed this complaint.")
        
    conf = ComplaintConfirmation(
        complaint_id=complaint_id,
        user_id=current_user.user_id
    )
    db.add(conf)
    db.commit()
    
    count = db.query(func.count(ComplaintConfirmation.id)).filter(ComplaintConfirmation.complaint_id == complaint_id).scalar()
    return {"success": True, "message": "Complaint confirmed successfully.", "confirmations": count}


@app.get("/complaints/my")
def get_my_complaints(
    page: int = 1,
    limit: int = 50,
    search: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    query = db.query(Complaint).filter(Complaint.user_id == current_user.user_id, Complaint.is_deleted == False)
    
    if status and status.lower() != "all":
        norm_status = status.upper().replace(" ", "_")
        query = query.filter(func.upper(Complaint.status) == norm_status)
        
    if category and category.lower() != "all":
        query = query.filter(func.lower(Complaint.category) == category.lower())
        
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Complaint.title.ilike(term),
                Complaint.complaint_number.ilike(term),
                Complaint.address.ilike(term),
                Complaint.category.ilike(term),
                Complaint.description.ilike(term)
            )
        )
        
    total = query.count()
    limit = max(1, min(limit, 100))
    page = max(1, page)
    offset = (page - 1) * limit
    
    results = query.order_by(desc(Complaint.created_at)).offset(offset).limit(limit).all()
    
    output = []
    for c in results:
        output.append({
            "id": str(c.id),
            "userId": str(c.user_id),
            "complaint_number": c.complaint_number,
            "title": c.title,
            "description": c.description,
            "category": c.category,
            "priority": c.priority,
            "status": c.status,
            "is_emergency": bool(c.is_emergency),
            "is_critical": bool(getattr(c, "is_critical", False)),
            "location": c.address,
            "address": c.address,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "imageUri": c.image_url,
            "createdAt": c.created_at.isoformat() + "Z" if c.created_at else None,
            "updatedAt": c.updated_at.isoformat() + "Z" if c.updated_at else None
        })
    
    return output

@app.get("/complaints/{complaint_id}")
def get_complaint_by_id(
    complaint_id: int, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    # Security: Citizen can only view their own complaint unless they are an ADMIN
    if current_user.role != "admin" and c.user_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="Access denied. You do not own this complaint record.")

    # Fetch Status History
    history_records = db.query(StatusHistory).filter(StatusHistory.complaint_id == c.id).order_by(StatusHistory.changed_at.asc()).all()
    history_map = {rec.status: rec.changed_at for rec in history_records}

    # Timeline builder
    stages = ["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "IN_PROGRESS", "RESOLVED"]
    curr_idx = -1
    try:
        curr_idx = stages.index(c.status)
    except ValueError:
        pass
        
    timeline = []
    for idx, stage in enumerate(stages):
        is_done = idx <= curr_idx
        time_str = history_map[stage].isoformat() + "Z" if stage in history_map else (c.created_at.isoformat() + "Z" if idx == 0 and c.created_at else None)
        timeline.append({
            "stage": stage.replace("_", " ").title(),
            "time": time_str,
            "done": is_done
        })

    # Updates builder
    updates = []
    for rec in history_records:
        updates.append({
            "time": rec.changed_at.isoformat() + "Z" if rec.changed_at else None,
            "status": rec.status,
            "message": f"Complaint status changed to {rec.status.replace('_', ' ').title()}."
        })

    # Remarks builder
    admin_remarks = []
    remarks_query = db.query(AdminRemark).filter(AdminRemark.complaint_id == c.id).order_by(AdminRemark.created_at.desc()).all()
    for r in remarks_query:
        if r.is_public or current_user.role == "admin":
            admin_user = db.query(User).filter(User.id == r.admin_id).first()
            admin_remarks.append({
                "id": str(r.id),
                "remark": r.remark,
                "is_public": r.is_public,
                "admin_name": admin_user.full_name if admin_user else "Admin Officer",
                "created_at": r.created_at.isoformat() + "Z" if r.created_at else None
            })

    # Fetch assigned officer safely without exposing password hashes or tokens
    assigned_officer_data = None
    if c.assigned_admin_id:
        officer = db.query(User).filter(User.id == c.assigned_admin_id).first()
        if officer:
            assigned_officer_data = {
                "id": str(officer.id),
                "name": officer.full_name,
                "email": officer.email,
                "role": officer.role
            }

    due_date_iso = c.due_date.isoformat() + "Z" if getattr(c, "due_date", None) else None
    assigned_at_iso = c.assigned_at.isoformat() + "Z" if getattr(c, "assigned_at", None) else None
    sla_status_str = get_sla_status(getattr(c, "due_date", None), c.status, getattr(c, "resolved_at", None))
    dept_name = getattr(c, "department", None) or get_department_for_category(c.category)

    return {
        "id": str(c.id),
        "userId": str(c.user_id) if c.user_id else None,
        "complaint_number": c.complaint_number,
        "title": c.title,
        "description": c.description,
        "category": c.category,
        "department": dept_name,
        "priority": c.priority,
        "status": c.status,
        "is_emergency": bool(c.is_emergency),
        "is_critical": bool(getattr(c, "is_critical", False)),
        "location": c.address,
        "address": c.address,
        "latitude": c.latitude,
        "longitude": c.longitude,
        "imageUri": c.image_url,
        "assigned_admin_id": c.assigned_admin_id,
        "assigned_officer": assigned_officer_data,
        "assigned_at": assigned_at_iso,
        "due_date": due_date_iso,
        "sla_status": sla_status_str,
        "createdAt": c.created_at.isoformat() + "Z" if c.created_at else None,
        "updatedAt": c.updated_at.isoformat() + "Z" if c.updated_at else None,
        "ai": {
            "category": c.ai_category,
            "severity": c.ai_severity,
            "confidence": c.ai_confidence,
            "recommendation": c.ai_recommendation,
            "analyzedAt": c.ai_analyzed_at.isoformat() + "Z" if c.ai_analyzed_at else None
        },
        "timeline": timeline,
        "updates": updates,
        "remarks": admin_remarks
    }

@app.put("/complaints/{complaint_id}")
def update_complaint_general(
    complaint_id: int,
    update_data: ComplaintUpdateInput,
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    # Enforce role control: citizens cannot change status or assignments
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied. Only Administrators can update complaint status or assignments.")
        
    old_status = c.status
    status_changed = False
    if update_data.status is not None and update_data.status != old_status:
        c.status = update_data.status
        c.updated_at = datetime.utcnow()
        status_changed = True
        if update_data.status == "RESOLVED":
            c.resolved_at = datetime.utcnow()
        else:
            c.resolved_at = None

    if update_data.department is not None:
        c.department = update_data.department

    if update_data.priority is not None and update_data.priority != c.priority:
        c.priority = update_data.priority
        c.due_date = calculate_sla_due_date(c.created_at, c.priority, c.is_emergency, c.is_critical)
        c.updated_at = datetime.utcnow()

    officer_assigned_name = None
    if update_data.assigned_admin_id is not None and update_data.assigned_admin_id != c.assigned_admin_id:
        admin_user = db.query(User).filter(User.id == update_data.assigned_admin_id, User.role == "admin").first()
        if not admin_user:
            raise HTTPException(status_code=400, detail="Assigned officer is not an active Administrator.")
        c.assigned_admin_id = update_data.assigned_admin_id
        c.assigned_at = datetime.utcnow()
        c.updated_at = datetime.utcnow()
        officer_assigned_name = admin_user.full_name

        # If status was SUBMITTED or UNDER_REVIEW, auto update status to ASSIGNED if not explicitly set
        if update_data.status is None and c.status in ["SUBMITTED", "UNDER_REVIEW"]:
            c.status = "ASSIGNED"
            status_changed = True

    # Record Admin Remark if provided
    if update_data.remark and update_data.remark.strip():
        new_remark = AdminRemark(
            complaint_id=c.id,
            admin_id=current_user.user_id,
            remark=update_data.remark.strip(),
            is_public=bool(update_data.is_public_remark if update_data.is_public_remark is not None else True)
        )
        db.add(new_remark)
        
        if c.user_id:
            db.add(Notification(
                user_id=c.user_id,
                complaint_id=c.id,
                title="Official Remark Added",
                message=f"An official remark was added to your complaint {c.complaint_number}.",
                type="admin_remark"
            ))

    db.commit()
    db.refresh(c)
    
    # Record status history and notify citizen
    if status_changed:
        status_history = StatusHistory(
            complaint_id=c.id,
            status=c.status,
            changed_by=current_user.user_id
        )
        db.add(status_history)
        
        if c.user_id:
            status_map = {
                "SUBMITTED": ("Complaint Update", f"Your complaint {c.complaint_number} has been submitted.", "status_submitted"),
                "UNDER_REVIEW": ("Complaint Under Review", f"Your complaint {c.complaint_number} is now under review by officials.", "status_under_review"),
                "ASSIGNED": ("Officer Assigned", f"Your complaint {c.complaint_number} has been assigned to officer {officer_assigned_name or 'an inspecting officer'}.", "status_assigned"),
                "IN_PROGRESS": ("Complaint In Progress", f"Work has started on your complaint {c.complaint_number}.", "status_in_progress"),
                "RESOLVED": ("Complaint Resolved", f"Your complaint {c.complaint_number} has been resolved. Please provide your feedback.", "status_resolved"),
                "REJECTED": ("Complaint Update", f"Your complaint {c.complaint_number} has been rejected.", "status_rejected")
            }
            if c.status in status_map:
                n_title, n_msg, n_type = status_map[c.status]
                notif = Notification(
                    user_id=c.user_id,
                    complaint_id=c.id,
                    title=n_title,
                    message=n_msg,
                    type=n_type
                )
                db.add(notif)
        db.commit()
        
    return {
        "id": str(c.id),
        "complaint_number": c.complaint_number,
        "title": c.title,
        "status": c.status,
        "priority": c.priority,
        "category": c.category
    }


@app.put("/complaints/{complaint_id}/citizen")
def update_complaint_citizen(
    complaint_id: int,
    update_data: ComplaintEdit,
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    if c.user_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="You can only edit your own complaints.")
        
    if c.status not in ["SUBMITTED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Complaint cannot be edited once processing has started.")
        
    if update_data.title is not None:
        c.title = update_data.title
    if update_data.description is not None:
        c.description = update_data.description
    if update_data.category is not None:
        c.category = update_data.category
    if update_data.location is not None:
        c.address = update_data.location
    if update_data.latitude is not None:
        c.latitude = update_data.latitude
    if update_data.longitude is not None:
        c.longitude = update_data.longitude
    if update_data.imageUri is not None and update_data.imageUri != c.image_url:
        old_image = c.image_url
        c.image_url = update_data.imageUri
        if old_image:
            filepath = os.path.join(os.path.dirname(__file__), old_image.lstrip("/"))
            if os.path.exists(filepath):
                try:
                    os.remove(filepath)
                except Exception:
                    pass
        
    c.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(c)
    return {"message": "Complaint updated successfully."}

@app.delete("/complaints/{complaint_id}")
def delete_complaint_citizen(
    complaint_id: int,
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    if c.user_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="You can only delete your own complaints.")
        
    if c.status not in ["SUBMITTED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Complaint cannot be deleted once processing has started.")
        
    if c.image_url:
        filepath = os.path.join(os.path.dirname(__file__), c.image_url.lstrip("/"))
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except Exception:
                pass
                
    db.query(StatusHistory).filter(StatusHistory.complaint_id == c.id).delete()
    db.query(Notification).filter(Notification.complaint_id == c.id).delete()
    db.query(ComplaintConfirmation).filter(ComplaintConfirmation.complaint_id == c.id).delete()
    db.query(AdminRemark).filter(AdminRemark.complaint_id == c.id).delete()
    
    db.delete(c)
    db.commit()
    return {"message": "Complaint deleted successfully."}

# ==========================================
# NOTIFICATIONS ENDPOINTS
# ==========================================
@app.get("/notifications")
def get_my_notifications(current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    notifs = db.query(Notification).filter(Notification.user_id == current_user.user_id).order_by(desc(Notification.created_at)).all()
    
    return [{
        "id": str(n.id),
        "title": n.title,
        "message": n.message,
        "type": n.type,
        "complaint_id": str(n.complaint_id) if n.complaint_id else None,
        "is_read": n.is_read,
        "created_at": n.created_at.isoformat() + "Z"
    } for n in notifs]

@app.patch("/notifications/{notification_id}/read")
@app.put("/notifications/{notification_id}/read")
@app.put("/notifications/{notification_id}")
def mark_notification_read(
    notification_id: int, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    notif = db.query(Notification).filter(Notification.id == notification_id, Notification.user_id == current_user.user_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    return {"success": True, "message": "Notification marked as read."}

@app.post("/notifications/read-all")
def mark_all_notifications_read(
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    db.query(Notification).filter(Notification.user_id == current_user.user_id, Notification.is_read == False).update({"is_read": True})
    db.commit()
    return {"success": True, "message": "All notifications marked as read."}

@app.get("/notifications/unread-count")
def get_unread_notifications_count(
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    count = db.query(Notification).filter(Notification.user_id == current_user.user_id, Notification.is_read == False).count()
    return {"count": count}

# ==========================================
# STATS ENDPOINTS (Global summary)
# ==========================================
@app.get("/stats")
def get_summary_stats(
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    query = db.query(Complaint).filter(Complaint.is_deleted == False)
    
    if current_user.role != "admin":
        query = query.filter(Complaint.user_id == current_user.user_id)
        
    total = query.with_entities(func.count(Complaint.id)).scalar()
    resolved = query.filter(Complaint.status == "RESOLVED").with_entities(func.count(Complaint.id)).scalar()
    in_progress = query.filter(Complaint.status == "IN_PROGRESS").with_entities(func.count(Complaint.id)).scalar()
    pending = query.filter(Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW", "ASSIGNED"])).with_entities(func.count(Complaint.id)).scalar()
    rejected = query.filter(Complaint.status == "REJECTED").with_entities(func.count(Complaint.id)).scalar()
    
    return {
        "totalComplaints": total,
        "resolved": resolved,
        "inProgress": in_progress,
        "pending": pending,
        "rejected": rejected
    }

@app.get("/users/me/stats")
def get_user_stats(current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    reported = db.query(func.count(Complaint.id)).filter(Complaint.user_id == current_user.user_id).scalar()
    resolved = db.query(func.count(Complaint.id)).filter(Complaint.user_id == current_user.user_id, Complaint.status == "RESOLVED").scalar()
    pending = db.query(func.count(Complaint.id)).filter(Complaint.user_id == current_user.user_id, Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW", "ASSIGNED"])).scalar()
    confirmed = db.query(func.count(ComplaintConfirmation.id)).filter(ComplaintConfirmation.user_id == current_user.user_id).scalar()
    
    return {
        "reported": reported,
        "resolved": resolved,
        "pending": pending,
        "confirmed": confirmed
    }

# ==========================================
# ADMIN ENDPOINTS (Requires role ADMIN)
# ==========================================
@app.get("/admin/dashboard", dependencies=[Depends(require_admin)])
def admin_dashboard(db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.id)).filter(User.role == "citizen", User.is_active == True).scalar()
    total_complaints = db.query(func.count(Complaint.id)).filter(Complaint.is_deleted == False).scalar()
    
    pending = db.query(func.count(Complaint.id)).filter(Complaint.is_deleted == False, Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW"])).scalar()
    assigned = db.query(func.count(Complaint.id)).filter(Complaint.is_deleted == False, Complaint.status == "ASSIGNED").scalar()
    in_progress = db.query(func.count(Complaint.id)).filter(Complaint.is_deleted == False, Complaint.status == "IN_PROGRESS").scalar()
    resolved = db.query(func.count(Complaint.id)).filter(Complaint.is_deleted == False, Complaint.status == "RESOLVED").scalar()
    rejected = db.query(func.count(Complaint.id)).filter(Complaint.is_deleted == False, Complaint.status == "REJECTED").scalar()

    # Overdue & Emergency Critical
    now = datetime.utcnow()
    overdue = db.query(func.count(Complaint.id)).filter(
        Complaint.is_deleted == False,
        Complaint.status != "RESOLVED",
        Complaint.due_date.isnot(None),
        Complaint.due_date < now
    ).scalar()

    emergency_critical = db.query(func.count(Complaint.id)).filter(
        Complaint.is_deleted == False,
        or_(Complaint.is_emergency == True, Complaint.is_critical == True)
    ).scalar()

    # SLA Performance Breakdown
    all_active = db.query(Complaint).filter(Complaint.is_deleted == False).all()
    sla_on_time = 0
    sla_due_soon = 0
    sla_overdue = 0
    for c in all_active:
        st = get_sla_status(getattr(c, "due_date", None), c.status, getattr(c, "resolved_at", None))
        if st == "OVERDUE":
            sla_overdue += 1
        elif st == "DUE SOON":
            sla_due_soon += 1
        else:
            sla_on_time += 1

    # Category counts
    cats = db.query(Complaint.category, func.count(Complaint.id)).filter(Complaint.is_deleted == False).group_by(Complaint.category).all()
    categories_distribution = {c[0]: c[1] for c in cats if c[0]}

    # Priority counts
    prios = db.query(Complaint.priority, func.count(Complaint.id)).filter(Complaint.is_deleted == False).group_by(Complaint.priority).all()
    priority_distribution = {p[0]: p[1] for p in prios if p[0]}

    # Department counts
    depts = db.query(Complaint.department, func.count(Complaint.id)).filter(Complaint.is_deleted == False).group_by(Complaint.department).all()
    department_distribution = {d[0]: d[1] for d in depts if d[0]}

    return {
        "totalUsers": total_users,
        "totalComplaints": total_complaints,
        "overdueCount": overdue,
        "emergencyCriticalCount": emergency_critical,
        "byStatus": {
            "pending": pending,
            "assigned": assigned,
            "inProgress": in_progress,
            "resolved": resolved,
            "rejected": rejected
        },
        "byCategory": categories_distribution,
        "byPriority": priority_distribution,
        "byDepartment": department_distribution,
        "slaPerformance": {
            "onTime": sla_on_time,
            "dueSoon": sla_due_soon,
            "overdue": sla_overdue
        }
    }

@app.get("/admin/users", dependencies=[Depends(require_admin)])
def admin_get_users(
    search: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(User).order_by(desc(User.created_at))

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
                User.phone.ilike(search_term)
            )
        )

    if status:
        if status == 'active':
            query = query.filter(User.is_active == True)
        elif status == 'inactive':
            query = query.filter(User.is_active == False)
        elif status == 'verified':
            query = query.filter(User.email_verified == True)
        elif status == 'unverified':
            query = query.filter(User.email_verified == False)

    users = query.all()
    
    result = []
    for u in users:
        complaint_count = db.query(func.count(Complaint.id)).filter(Complaint.user_id == u.id).scalar()
        result.append({
            "id": str(u.id),
            "name": u.full_name,
            "email": u.email,
            "phone": u.phone,
            "role": u.role,
            "city": u.city,
            "address": u.address,
            "profileImage": u.profile_image,
            "isActive": u.is_active,
            "emailVerified": getattr(u, 'email_verified', False),
            "createdAt": u.created_at.isoformat() + "Z",
            "complaintCount": complaint_count
        })
    return result

def format_datetime_iso(dt):
    if not dt:
        return None
    if isinstance(dt, str):
        return dt if dt.endswith("Z") else dt + "Z"
    try:
        return dt.isoformat() + "Z"
    except Exception:
        return str(dt)

# ==========================================
# ADMIN CITIZENS DIRECTORY ENDPOINTS
# ==========================================

@app.get("/admin/citizens", dependencies=[Depends(require_admin)])
def admin_get_citizens(
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    if page < 1:
        page = 1
    if limit < 1:
        limit = 10

    query = db.query(User).filter(User.role == "citizen").order_by(desc(User.created_at))

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
                User.phone.ilike(search_term)
            )
        )

    total = query.count()
    offset = (page - 1) * limit
    users = query.offset(offset).limit(limit).all()

    citizens_data = []
    for u in users:
        total_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False
        ).scalar() or 0

        pending_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW", "ASSIGNED"])
        ).scalar() or 0

        in_progress_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.status == "IN_PROGRESS"
        ).scalar() or 0

        resolved_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.status == "RESOLVED"
        ).scalar() or 0

        emergency_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.is_emergency == True
        ).scalar() or 0

        critical_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.is_critical == True
        ).scalar() or 0

        citizens_data.append({
            "id": u.id,
            "full_name": u.full_name,
            "name": u.full_name,
            "email": u.email,
            "phone": u.phone or "",
            "role": u.role,
            "city": u.city or "",
            "address": u.address or "",
            "profileImage": getattr(u, "profile_image", "") or "",
            "profile_image": getattr(u, "profile_image", None),
            "isActive": u.is_active,
            "is_active": u.is_active,
            "emailVerified": getattr(u, 'email_verified', False),
            "createdAt": format_datetime_iso(getattr(u, "created_at", None)),
            "created_at": format_datetime_iso(getattr(u, "created_at", None)),
            "complaintCount": total_reports,
            "total_reports": total_reports,
            "pending_reports": pending_reports,
            "in_progress_reports": in_progress_reports,
            "resolved_reports": resolved_reports,
            "emergency_reports": emergency_reports,
            "critical_reports": critical_reports,
        })

    total_pages = (total + limit - 1) // limit if total > 0 else 1

    return {
        "citizens": citizens_data,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": total_pages
    }

@app.get("/admin/citizens/{citizen_id}", dependencies=[Depends(require_admin)])
def admin_get_citizen_detail(citizen_id: int, db: Session = Depends(get_db)):
    try:
        u = db.query(User).filter(User.id == citizen_id).first()
        if not u:
            raise HTTPException(status_code=404, detail="Citizen not found")

        total_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False
        ).scalar() or 0

        pending_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.status.in_(["SUBMITTED", "UNDER_REVIEW", "ASSIGNED"])
        ).scalar() or 0

        in_progress_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.status == "IN_PROGRESS"
        ).scalar() or 0

        resolved_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.status == "RESOLVED"
        ).scalar() or 0

        emergency_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.is_emergency == True
        ).scalar() or 0

        critical_reports = db.query(func.count(Complaint.id)).filter(
            Complaint.user_id == u.id,
            Complaint.is_deleted == False,
            Complaint.is_critical == True
        ).scalar() or 0

        return {
            "id": str(u.id),
            "full_name": u.full_name,
            "name": u.full_name,
            "email": u.email,
            "phone": u.phone or "",
            "role": u.role,
            "city": u.city or "",
            "address": u.address or "",
            "profileImage": getattr(u, "profile_image", "") or "",
            "profile_image": getattr(u, "profile_image", None),
            "isActive": u.is_active,
            "is_active": u.is_active,
            "emailVerified": getattr(u, 'email_verified', False),
            "createdAt": format_datetime_iso(getattr(u, "created_at", None)),
            "created_at": format_datetime_iso(getattr(u, "created_at", None)),
            "complaintCount": total_reports,
            "stats": {
                "total_reports": total_reports,
                "pending_reports": pending_reports,
                "in_progress_reports": in_progress_reports,
                "resolved_reports": resolved_reports,
                "emergency_reports": emergency_reports,
                "critical_reports": critical_reports,
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print("ADMIN CITIZEN DETAIL ERROR:", traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/admin/citizens/{citizen_id}/complaints", dependencies=[Depends(require_admin)])
def admin_get_citizen_complaints(citizen_id: int, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == citizen_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Citizen not found")

    complaints = db.query(Complaint).filter(
        Complaint.user_id == citizen_id,
        Complaint.is_deleted == False
    ).order_by(desc(Complaint.created_at)).all()

    result = []
    for c in complaints:
        history = db.query(StatusHistory).filter(
            StatusHistory.complaint_id == c.id
        ).order_by(StatusHistory.changed_at.asc()).all()

        result.append({
            "id": str(c.id),
            "complaint_number": c.complaint_number,
            "title": c.title,
            "category": c.category,
            "description": c.description,
            "address": c.address,
            "status": c.status,
            "priority": c.priority,
            "is_emergency": getattr(c, "is_emergency", False),
            "is_critical": getattr(c, "is_critical", False),
            "image_url": c.image_url or "",
            "created_at": format_datetime_iso(getattr(c, "created_at", None)),
            "createdAt": format_datetime_iso(getattr(c, "created_at", None)),
            "updated_at": format_datetime_iso(getattr(c, "updated_at", None)),
            "status_history": [{
                "status": sh.status,
                "changed_at": format_datetime_iso(getattr(sh, "changed_at", None)),
                "changed_by": sh.changed_by
            } for sh in history]
        })
    return result

@app.get("/admin/complaints", dependencies=[Depends(require_admin)])
def admin_get_complaints(
    page: Optional[int] = 1,
    limit: Optional[int] = 10,
    status: Optional[str] = None, 
    category: Optional[str] = None, 
    priority: Optional[str] = None, 
    is_emergency: Optional[bool] = None,
    is_critical: Optional[bool] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Complaint).filter(Complaint.is_deleted == False)
    if status and status != "All":
        query = query.filter(Complaint.status == status)
    if category and category != "All":
        query = query.filter(Complaint.category == category)
    if priority and priority != "All":
        query = query.filter(Complaint.priority == priority)
    if is_emergency is True or str(is_emergency).lower() in ["true", "1"]:
        query = query.filter(Complaint.is_emergency == True)
    if is_critical is True or str(is_critical).lower() in ["true", "1"]:
        query = query.filter(Complaint.is_critical == True)

    if search:
        search_term = f"%{search}%"
        query = query.join(User, Complaint.user_id == User.id, isouter=True).filter(
            or_(
                Complaint.title.ilike(search_term),
                Complaint.complaint_number.ilike(search_term),
                Complaint.address.ilike(search_term),
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
                User.phone.ilike(search_term)
            )
        )
        
    total = query.count()

    page_num = max(1, page or 1)
    limit_num = max(1, limit or 10)
    offset = (page_num - 1) * limit_num

    results = query.order_by(desc(Complaint.created_at)).offset(offset).limit(limit_num).all()
    total_pages = (total + limit_num - 1) // limit_num if total > 0 else 1
    
    complaints_data = []
    for c in results:
        creator_data = None
        if c.creator:
            creator_data = {
                "id": str(c.creator.id),
                "full_name": c.creator.full_name,
                "name": c.creator.full_name,
                "email": c.creator.email,
                "phone": c.creator.phone or "",
                "profile_image": getattr(c.creator, "profile_image", "") or ""
            }

        complaints_data.append({
            "id": str(c.id),
            "complaint_number": c.complaint_number,
            "title": c.title,
            "category": c.category,
            "description": c.description,
            "priority": c.priority,
            "status": c.status,
            "address": c.address,
            "location": c.address,
            "is_emergency": getattr(c, "is_emergency", False),
            "is_critical": getattr(c, "is_critical", False),
            "image_url": c.image_url or "",
            "imageUri": c.image_url or "",
            "createdAt": format_datetime_iso(getattr(c, "created_at", None)),
            "created_at": format_datetime_iso(getattr(c, "created_at", None)),
            "updatedAt": format_datetime_iso(getattr(c, "updated_at", None)),
            "citizen": creator_data
        })

    return {
        "complaints": complaints_data,
        "total": total,
        "page": page_num,
        "limit": limit_num,
        "total_pages": total_pages
    }

@app.get("/admin/complaints/{complaint_id}", dependencies=[Depends(require_admin)])
def admin_get_complaint_detail(complaint_id: int, db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    history = db.query(StatusHistory).filter(
        StatusHistory.complaint_id == c.id
    ).order_by(StatusHistory.changed_at.asc()).all()

    remarks = db.query(AdminRemark).filter(
        AdminRemark.complaint_id == c.id
    ).order_by(AdminRemark.created_at.desc()).all()

    citizen_data = None
    if c.creator:
        citizen_data = {
            "id": str(c.creator.id),
            "full_name": c.creator.full_name,
            "name": c.creator.full_name,
            "email": c.creator.email,
            "phone": c.creator.phone or "",
            "city": c.creator.city or "",
            "address": c.creator.address or "",
            "profile_image": getattr(c.creator, "profile_image", "") or "",
            "profileImage": getattr(c.creator, "profile_image", "") or ""
        }

    return {
        "id": str(c.id),
        "complaint_number": c.complaint_number,
        "title": c.title,
        "category": c.category,
        "description": c.description,
        "address": c.address,
        "location": c.address,
        "latitude": c.latitude,
        "longitude": c.longitude,
        "priority": c.priority,
        "status": c.status,
        "is_emergency": getattr(c, "is_emergency", False),
        "is_critical": getattr(c, "is_critical", False),
        "image_url": c.image_url or "",
        "imageUri": c.image_url or "",
        "created_at": format_datetime_iso(getattr(c, "created_at", None)),
        "createdAt": format_datetime_iso(getattr(c, "created_at", None)),
        "updated_at": format_datetime_iso(getattr(c, "updated_at", None)),
        "updatedAt": format_datetime_iso(getattr(c, "updated_at", None)),
        "resolved_at": format_datetime_iso(getattr(c, "resolved_at", None)),
        "citizen": citizen_data,
        "status_history": [{
            "status": sh.status,
            "changed_at": format_datetime_iso(getattr(sh, "changed_at", None)),
            "changed_by": sh.changed_by
        } for sh in history],
        "admin_remarks": [{
            "id": r.id,
            "admin_id": r.admin_id,
            "remark": r.remark,
            "is_public": r.is_public,
            "created_at": format_datetime_iso(r.created_at)
        } for r in remarks]
    }

@app.put("/admin/complaints/{complaint_id}/status", dependencies=[Depends(require_admin)])
def admin_update_status(complaint_id: int, status_data: ComplaintUpdateStatus, current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    old_status = c.status
    c.status = status_data.status
    if status_data.status == "RESOLVED":
        c.resolved_at = datetime.utcnow()
    else:
        c.resolved_at = None
        
    db.commit()

    remark_text = status_data.remarks or status_data.message
    if remark_text and remark_text.strip():
        admin_remark = AdminRemark(
            complaint_id=c.id,
            admin_id=current_user.user_id,
            remark=remark_text.strip(),
            is_public=True
        )
        db.add(admin_remark)
        db.commit()

    # Trigger notification
    if c.user_id:
        msg = f"Your complaint {c.complaint_number} status changed from {old_status} to {status_data.status}."
        if remark_text and remark_text.strip():
            msg += f" Remarks: {remark_text.strip()}"

        notif = Notification(
            user_id=c.user_id,
            complaint_id=c.id,
            title="Complaint Update",
            message=msg,
            type="status_update"
        )
        db.add(notif)
        
        creator = c.creator
        if creator and getattr(creator, "push_notifications_enabled", True) and old_status != status_data.status:
            messages = {
                "VERIFIED": f"Your complaint #{c.id} has been verified.",
                "ASSIGNED": f"Your complaint #{c.id} has been assigned to the concerned department.",
                "IN_PROGRESS": f"Your complaint #{c.id} is now being worked on.",
                "RESOLVED": f"Your complaint #{c.id} has been resolved.",
                "REJECTED": f"Your complaint #{c.id} has been rejected."
            }
            msg = messages.get(status_data.status)
            if msg:
                for device in creator.devices:
                    send_push_notification_sync(
                        device.push_token, 
                        "CivicCare", 
                        msg, 
                        {"complaint_id": c.id, "type": "status_update"}
                    )
    
    status_history = StatusHistory(
        complaint_id=c.id,
        status=status_data.status,
        changed_by=current_user.user_id
    )
    db.add(status_history)
    db.commit()

    return {"message": f"Complaint status updated successfully to {status_data.status}."}

@app.put("/admin/complaints/{complaint_id}/assign", dependencies=[Depends(require_admin)])
def admin_assign_complaint(complaint_id: int, assign_data: ComplaintAssign, db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    admin_user = db.query(User).filter(User.id == assign_data.assigned_admin_id, User.role == "admin").first()
    if not admin_user:
        raise HTTPException(status_code=400, detail="Selected assignee is not an active Administrator.")
        
    c.assigned_admin_id = assign_data.assigned_admin_id
    c.status = "ASSIGNED"
    db.commit()

    # Trigger notification
    if c.user_id:
        notif = Notification(
            user_id=c.user_id,
            complaint_id=c.id,
            title="Officer Assigned",
            message=f"Complaint {c.complaint_number} has been assigned to {admin_user.full_name}.",
            type="status_update"
        )
        db.add(notif)
    
    # Create StatusHistory entry
    status_history = StatusHistory(
        complaint_id=c.id,
        status="ASSIGNED",
        changed_by=None
    )
    db.add(status_history)
    db.commit()

    # -------------------------------------------------
    # Complaint Feedback Endpoints
    # -------------------------------------------------

class FeedbackInput(BaseModel):
    rating: int = Field(..., ge=1, le=5, description="Rating between 1 and 5")
    result: str = Field(..., pattern="^(yes|partially|no)$", description="Result must be yes, partially, or no")
    comment: Optional[str] = None

@app.post("/complaints/{complaint_id}/feedback")
def submit_feedback(
    complaint_id: int,
    feedback: FeedbackInput,
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    # Verify complaint exists and belongs to user
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
    if c.user_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="Access denied. Cannot submit feedback for another user's complaint.")
    if c.status != "RESOLVED":
        raise HTTPException(status_code=400, detail="Feedback can only be submitted for RESOLVED complaints.")
    # Prevent duplicate feedback
    existing = db.query(ComplaintFeedback).filter(ComplaintFeedback.complaint_id == complaint_id, ComplaintFeedback.user_id == current_user.user_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Feedback already submitted for this complaint.")
    # Create feedback record
    fb = ComplaintFeedback(
        complaint_id=complaint_id,
        user_id=current_user.user_id,
        rating=feedback.rating,
        result=feedback.result,
        comment=feedback.comment,
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return {
        "id": fb.id,
        "complaint_id": fb.complaint_id,
        "user_id": fb.user_id,
        "rating": fb.rating,
        "result": fb.result,
        "comment": fb.comment,
        "created_at": fb.created_at.isoformat() + "Z",
    }

    return {"message": f"Complaint successfully assigned to {admin_user.full_name}."}





@app.post("/admin/complaints/{complaint_id}/remarks", dependencies=[Depends(require_admin)])

def add_admin_remark(complaint_id: int, remark_data: RemarkCreate, current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    remark = AdminRemark(
        complaint_id=c.id,
        admin_id=current_user.user_id,
        remark=remark_data.remark,
        is_public=remark_data.is_public
    )
    db.add(remark)
    
    if remark_data.is_public:
        # Also add a status history entry for citizens to see
        status_history = StatusHistory(
            complaint_id=c.id,
            status=c.status,
            changed_by=current_user.user_id
        )
        db.add(status_history)
        
    db.commit()
    return {"message": "Remark added successfully."}

@app.get("/admin/users/{user_id}", dependencies=[Depends(require_admin)])
def admin_get_user(user_id: int, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get user complaints
    complaints = db.query(Complaint).filter(Complaint.user_id == user_id, Complaint.is_deleted == False).order_by(desc(Complaint.created_at)).all()
    
    return {
        "id": str(u.id),
        "name": u.full_name,
        "email": u.email,
        "phone": u.phone,
        "role": u.role,
        "city": u.city,
        "address": u.address,
        "isActive": u.is_active,
        "email_verified": getattr(u, "email_verified", True),
        "createdAt": u.created_at.isoformat() + "Z",
        "complaints": [{
            "id": str(c.id),
            "complaint_number": c.complaint_number,
            "title": c.title,
            "category": c.category,
            "priority": c.priority,
            "status": c.status,
            "createdAt": c.created_at.isoformat() + "Z"
        } for c in complaints]
    }

class AdminUserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None

class AdminUserStatusUpdate(BaseModel):
    is_active: bool

@app.patch("/admin/users/{user_id}", dependencies=[Depends(require_admin)])
def admin_update_user(user_id: int, update_data: AdminUserUpdate, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    
    if update_data.full_name is not None:
        u.full_name = update_data.full_name
    if update_data.phone is not None:
        u.phone = update_data.phone
    if update_data.address is not None:
        u.address = update_data.address
    if update_data.city is not None:
        u.city = update_data.city
        
    db.commit()
    return {"message": "User updated successfully."}

@app.patch("/admin/users/{user_id}/status", dependencies=[Depends(require_admin)])
def admin_update_user_status(user_id: int, status_data: AdminUserStatusUpdate, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
        
    u.is_active = status_data.is_active
    db.commit()
    return {"message": f"User account {'activated' if status_data.is_active else 'deactivated'} successfully."}

# ==========================================
# CIVICCARE CHATBOT ENDPOINT & SYNC NOTIFIER
# ==========================================
import asyncio

class MessageNotifier:
    def __init__(self):
        self.events = {}

    def get_event(self, user_id: int) -> asyncio.Event:
        if user_id not in self.events:
            self.events[user_id] = asyncio.Event()
        return self.events[user_id]

    def notify(self, user_id: int):
        if user_id in self.events:
            self.events[user_id].set()
            # Replace with a fresh event for the next wait cycle
            self.events[user_id] = asyncio.Event()

message_notifier = MessageNotifier()

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[int, list[WebSocket]] = {}

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
        print(f"[WS DEBUG] Admin WebSocket connected for user_id={user_id}. Active users connected: {list(self.active_connections.keys())}")

    def disconnect(self, user_id: int, websocket: WebSocket):
        if user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        print(f"[WS DEBUG] Admin WebSocket disconnected for user_id={user_id}. Active users connected: {list(self.active_connections.keys())}")

    async def broadcast_to_user(self, user_id: int, message: dict):
        if user_id in self.active_connections:
            targets = list(self.active_connections[user_id])
            print(f"[WS DEBUG] Broadcasting message '{message.get('type')}' to user_id={user_id} ({len(targets)} sockets)")
            for connection in targets:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    print(f"[WS DEBUG] Connection error for user_id={user_id}: {e}")
                    self.disconnect(user_id, connection)
        else:
            print(f"[WS DEBUG] Notice: user_id={user_id} not currently connected to WebSocket. Active sockets: {list(self.active_connections.keys())}")

    async def broadcast_to_admins(self, message: dict, db: Session):
        admins = db.query(User).filter(User.role == "admin", User.is_active == True).all()
        admin_ids = [a.id for a in admins]
        print(f"[WS DEBUG] Triggering broadcast '{message.get('type')}' to admin IDs {admin_ids}")
        for admin in admins:
            await self.broadcast_to_user(admin.id, message)

ws_manager = ConnectionManager()

@app.websocket("/chat/ws")
@app.websocket("/ws/admin")
async def websocket_endpoint(websocket: WebSocket, token: Optional[str] = None):
    if not token:
        token = websocket.query_params.get("token")
    if not token:
        print("[WS DEBUG] Connection REJECTED: No token provided in query params.")
        await websocket.close(code=4001)
        return
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id_raw = payload.get("user_id") or payload.get("sub")
        if user_id_raw is None:
            print("[WS DEBUG] Connection REJECTED: Neither user_id nor sub found in token payload.")
            await websocket.close(code=4001)
            return
        user_id = int(user_id_raw)
    except Exception as e:
        print(f"[WS DEBUG] Connection REJECTED: JWT verification failed ({e}).")
        await websocket.close(code=4001)
        return
        
    await ws_manager.connect(user_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(user_id, websocket)
    except Exception as e:
        print(f"[WS DEBUG] WebSocket exception for user_id={user_id}: {e}")
        ws_manager.disconnect(user_id, websocket)

def get_time_based_greeting(hour: int) -> str:
    if 5 <= hour < 12:
        return "Good morning"
    elif 12 <= hour < 17:
        return "Good afternoon"
    elif 17 <= hour < 21:
        return "Good evening"
    else:
        return "Good night"

def enforce_correct_greeting(response_text: str, correct_greeting: str) -> str:
    greetings = ["Good morning", "Good afternoon", "Good evening", "Good night"]
    for g in greetings:
        if g.lower() != correct_greeting.lower():
            pattern = re.compile(re.escape(g), re.IGNORECASE)
            response_text = pattern.sub(correct_greeting, response_text)
    return response_text

def check_cancel_intent(message: str) -> bool:
    text = message.lower().strip()
    return text in ["no", "cancel", "don't submit", "stop", "abort", "quit", "nevermind"]

def check_confirm_intent(message: str) -> bool:
    text = message.lower().strip()
    return text in ["yes", "submit", "confirm", "go ahead", "submit it", "yes please", "do it"]

def detect_smart_intent(message: str) -> str:
    text = message.lower()
    
    if any(phrase in text for phrase in ["emergency", "life threatening", "life-threatening", "help me now", "urgent"]):
        return "EMERGENCY"
        
    if any(phrase in text for phrase in ["track my complaint", "where is my complaint", "check my complaint", "status of my complaint", "what is the status of my complaint"]):
        return "TRACK_COMPLAINT"
        
    if any(phrase in text for phrase in ["show my complaints", "what complaints have i submitted", "my complaints"]):
        return "MY_COMPLAINTS"
        
    if any(phrase in text for phrase in ["report a problem", "report garbage", "complain about", "log a complaint", "create a complaint", "file a complaint", "report an issue"]):
        return "REPORT_COMPLAINT"
        
    if any(phrase in text for phrase in ["do i have notifications", "show my notifications", "any updates", "my notifications", "new notifications"]):
        return "MY_NOTIFICATIONS"
        
    if any(phrase in text for phrase in ["give feedback", "rate my resolved complaint", "provide feedback", "rate my complaint"]):
        return "FEEDBACK"
        
    return "GENERAL"


class ChatRequest(BaseModel):
    message: str
    local_hour: Optional[int] = None
    temp_id: Optional[str] = None

@app.delete("/chat/clear")
def clear_chat_history(current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    db.query(ChatMessage).filter(ChatMessage.user_id == current_user.user_id).delete()
    context = db.query(ChatContext).filter(ChatContext.user_id == current_user.user_id).first()
    if context:
        context.state = "NONE"
        context.category = None
        context.location = None
        context.description = None
    db.commit()
    return {"message": "Chat history cleared successfully."}

@app.get("/chat/history")
def get_chat_history(current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    messages = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.user_id).order_by(ChatMessage.timestamp.asc()).all()
    return [
        {
            "id": msg.id,
            "text": msg.text,
            "sender": msg.sender,
            "timestamp": msg.timestamp.isoformat() + "Z"
        } for msg in messages
    ]

@app.get("/chat/sync")
async def sync_chatbot_messages(
    last_id: int,
    current_user: TokenData = Depends(get_current_user_data),
    db: Session = Depends(get_db)
):
    # 1. Check if we already have newer messages
    new_messages = db.query(ChatMessage).filter(
        ChatMessage.user_id == current_user.user_id,
        ChatMessage.id > last_id
    ).order_by(ChatMessage.id.asc()).all()
    
    if new_messages:
        return {
            "messages": [
                {
                    "id": msg.id,
                    "text": msg.text,
                    "sender": msg.sender,
                    "timestamp": msg.timestamp.isoformat() + "Z"
                } for msg in new_messages
            ]
        }
        
    # 2. Otherwise wait for new message notifications
    event = message_notifier.get_event(current_user.user_id)
    try:
        await asyncio.wait_for(event.wait(), timeout=25.0)
    except asyncio.TimeoutError:
        pass
        
    # 3. Query database again after event triggered or timed out
    new_messages = db.query(ChatMessage).filter(
        ChatMessage.user_id == current_user.user_id,
        ChatMessage.id > last_id
    ).order_by(ChatMessage.id.asc()).all()
    
    return {
        "messages": [
            {
                "id": msg.id,
                "text": msg.text,
                "sender": msg.sender,
                "timestamp": msg.timestamp.isoformat() + "Z"
            } for msg in new_messages
        ]
    }

@app.post("/chat")
async def chat_with_bot(
    chat_data: ChatRequest, 
    current_user: TokenData = Depends(get_current_user_data), 
    db: Session = Depends(get_db)
):
    import urllib.request
    import json
    
    user_msg = chat_data.message.strip()
    
    # Save user message to database
    db_msg_user = ChatMessage(user_id=current_user.user_id, text=user_msg, sender="user")
    db.add(db_msg_user)
    db.commit()
    db.refresh(db_msg_user)
    
    # Notify long-polling sync client of new user message
    message_notifier.notify(current_user.user_id)
    
    # Broadcast new user message via WebSockets
    await ws_manager.broadcast_to_user(current_user.user_id, {
        "type": "new_message",
        "message": {
            "id": db_msg_user.id,
            "text": db_msg_user.text,
            "sender": db_msg_user.sender,
            "timestamp": db_msg_user.timestamp.isoformat() + "Z",
            "temp_id": chat_data.temp_id
        }
    })
    
    context = db.query(ChatContext).filter(ChatContext.user_id == current_user.user_id).first()
    if not context:
        context = ChatContext(user_id=current_user.user_id, state="NONE")
        db.add(context)
        db.commit()
        db.refresh(context)

    is_flow_active = context.state != "NONE"
    
    if is_flow_active:
        if check_cancel_intent(user_msg):
            context.state = "NONE"
            context.category = None
            context.location = None
            context.description = None
            db.commit()
            reply = "Complaint reporting cancelled. How else can I help you?"
        elif context.state == "AWAITING_CATEGORY":
            context.category = user_msg.strip()
            context.state = "AWAITING_LOCATION"
            db.commit()
            reply = f"Got it. Category: {context.category}. Where is the location of the issue?"
        elif context.state == "AWAITING_LOCATION":
            context.location = user_msg.strip()
            context.state = "AWAITING_DESCRIPTION"
            db.commit()
            reply = f"Location noted as {context.location}. Please provide a description of the problem."
        elif context.state == "AWAITING_DESCRIPTION":
            context.description = user_msg.strip()
            context.state = "AWAITING_CONFIRMATION"
            db.commit()
            reply = (
                "Please confirm your complaint:\n\n"
                f"Category: {context.category}\n"
                f"Location: {context.location}\n"
                f"Description: {context.description}\n\n"
                "Would you like me to submit it? (Yes/No)"
            )
        elif context.state == "AWAITING_CONFIRMATION":
            if check_confirm_intent(user_msg):
                complaint_data = ComplaintCreate(
                    title=f"{context.category} Issue at {context.location}",
                    description=context.description,
                    category=context.category,
                    location=context.location,
                    priority="Medium",
                    anonymous=False
                )
                try:
                    result = await create_complaint(complaint_data, current_user, db)
                    reply = f"Complaint submitted successfully! Your complaint number is {result['complaint_number']} and its status is {result['status']}."
                except Exception as e:
                    reply = f"Failed to submit complaint: {str(e)}. Please try again."
                context.state = "NONE"
                db.commit()
            elif check_cancel_intent(user_msg):
                context.state = "NONE"
                db.commit()
                reply = "Complaint reporting cancelled."
            else:
                reply = "I didn't quite catch that. Would you like me to submit the complaint? (Yes/No)"

        # Save AI reply to database
        db_msg_ai = ChatMessage(user_id=current_user.user_id, text=reply, sender="ai")
        db.add(db_msg_ai)
        db.commit()
        db.refresh(db_msg_ai)
        
        message_notifier.notify(current_user.user_id)
        
        await ws_manager.broadcast_to_user(current_user.user_id, {
            "type": "new_message",
            "message": {
                "id": db_msg_ai.id,
                "text": db_msg_ai.text,
                "sender": db_msg_ai.sender,
                "timestamp": db_msg_ai.timestamp.isoformat() + "Z"
            }
        })
        
        return {
            "response": reply, 
            "ai_message_id": db_msg_ai.id, 
            "ai_timestamp": db_msg_ai.timestamp.isoformat() + "Z"
        }
    
    intent = detect_smart_intent(user_msg)
    
    if intent != "GENERAL":
        reply = ""
        if intent == "TRACK_COMPLAINT":
            c = db.query(Complaint).filter(Complaint.user_id == current_user.user_id, Complaint.is_deleted == False).order_by(Complaint.created_at.desc()).first()
            if c:
                reply = f"Your most recent complaint is {c.complaint_number}. Its current status is {c.status}."
            else:
                reply = "I couldn't find any complaints associated with your account."
        elif intent == "MY_COMPLAINTS":
            complaints = db.query(Complaint).filter(Complaint.user_id == current_user.user_id, Complaint.is_deleted == False).order_by(Complaint.created_at.desc()).limit(5).all()
            if complaints:
                reply = f"You have {len(complaints)} complaints:\n" + "\n".join([f"• {c.complaint_number} — {c.category} — {c.status}" for c in complaints])
            else:
                reply = "I couldn't find any complaints associated with your account."
        elif intent == "MY_NOTIFICATIONS":
            notifs = db.query(Notification).filter(Notification.user_id == current_user.user_id).order_by(Notification.created_at.desc()).limit(5).all()
            unread_count = sum(1 for n in notifs if not n.is_read)
            if notifs and unread_count > 0:
                reply = f"You have {unread_count} unread notifications:\n" + "\n".join([f"• {n.message}" for n in notifs if not n.is_read])
            else:
                reply = "You have 0 unread notifications."
        elif intent == "REPORT_COMPLAINT":
            context.state = "AWAITING_CATEGORY"
            db.commit()
            reply = "I can help you report an issue. What type of problem would you like to report?"
        elif intent == "EMERGENCY":
            reply = "If this is life-threatening or requires immediate assistance, please contact the appropriate emergency service now. I can also help you open CivicCare's Emergency Quick Report."
        elif intent == "FEEDBACK":
            reply = "To submit feedback, please navigate to your resolved complaint in the History tab and use the Resolution Feedback option."

        db_msg_ai = ChatMessage(user_id=current_user.user_id, text=reply, sender="ai")
        db.add(db_msg_ai)
        db.commit()
        db.refresh(db_msg_ai)
        
        message_notifier.notify(current_user.user_id)
        
        await ws_manager.broadcast_to_user(current_user.user_id, {
            "type": "new_message",
            "message": {
                "id": db_msg_ai.id,
                "text": db_msg_ai.text,
                "sender": db_msg_ai.sender,
                "timestamp": db_msg_ai.timestamp.isoformat() + "Z"
            }
        })
        
        return {
            "response": reply, 
            "ai_message_id": db_msg_ai.id, 
            "ai_timestamp": db_msg_ai.timestamp.isoformat() + "Z"
        }
    
    user_hour = chat_data.local_hour if chat_data.local_hour is not None else datetime.now().hour
    greeting = get_time_based_greeting(user_hour)
    
    user_db = db.query(User).filter(User.id == current_user.user_id).first()
    if not user_db:
        raise HTTPException(status_code=404, detail="User not found")

    text_lower = user_msg.lower()
    reply = ""

    # Rule-based response builder
    def get_rule_reply():
        if any(k in text_lower for k in ["how to report", "report an issue", "file complaint", "submit issue"]):
            return (
                "To report a civic issue:\n"
                "1. Open the 'Report' tab at the bottom.\n"
                "2. Select the issue category (Road Damage, Garbage, Water Supply, Street Light, etc.).\n"
                "3. Enter the address and description.\n"
                "4. Optionally attach a photo.\n"
                "5. Tap 'Submit Complaint'."
            )
        elif any(k in text_lower for k in ["emergency", "urgent", "hazard", "burst", "life threatening"]):
            return (
                "To report an emergency:\n"
                "1. Tap the Emergency button on your home screen or navigate to Emergency Quick Report.\n"
                "2. Choose the emergency category (Fire, Water Burst, Electrical Hazard, Road Blockage).\n"
                "3. Confirm location and submit instantly for immediate municipal dispatch.\n"
                "For immediate life-threatening situations, also contact local emergency services directly."
            )
        elif any(k in text_lower for k in ["track", "status", "where is my", "check status"]):
            return (
                "To track your complaint:\n"
                "1. Go to the 'History' tab in the app.\n"
                "2. Select any submitted complaint to view its live status, assigned officer, timeline, and municipal updates."
            )
        elif any(k in text_lower for k in ["meaning", "status meaning", "status definition", "submitted", "in_progress", "resolved"]):
            return (
                "Complaint Status Meanings:\n"
                "• SUBMITTED: Your report has been logged in the system.\n"
                "• UNDER_REVIEW: Officers are evaluating your complaint.\n"
                "• ASSIGNED: Assigned to a municipal department.\n"
                "• IN_PROGRESS: Field teams are resolving the issue.\n"
                "• RESOLVED: The issue has been fixed and verified.\n"
                "• REJECTED: Report was invalid or duplicate."
            )
        elif any(k in text_lower for k in ["category", "categories", "type of issue", "types"]):
            return (
                "CivicCare Categories:\n"
                "• Road Damage (Potholes, broken pavement)\n"
                "• Garbage / Waste (Overflowing bins, dumping)\n"
                "• Water Supply (Pipe leaks, low pressure)\n"
                "• Street Light (Dark streetlights, broken poles)\n"
                "• Drainage / Sewage (Blockages, manhole issues)\n"
                "• Public Safety & Emergency (Severe hazards)"
            )
        elif any(k in text_lower for k in ["contact", "help", "support", "phone", "email", "helpline"]):
            return (
                "CivicCare Support Information:\n"
                "• Email: support@civiccare.org\n"
                "• Toll-Free Helpline: 1800-CIVIC-CARE (1800-24842-2273)\n"
                "• Operating Hours: 24/7 Municipal Operations Command"
            )
        elif any(k in text_lower for k in ["my account", "my profile", "my email", "who am i", "my name"]):
            return (
                f"Your Profile Information:\n"
                f"• Name: {user_db.full_name}\n"
                f"• Email: {user_db.email}\n"
                f"• Phone: {user_db.phone or 'Not configured'}\n"
                f"• Role: {user_db.role}"
            )
        elif any(k in text_lower for k in ["hi", "hello", "hey", "good morning", "good afternoon", "good evening"]):
            return f"{greeting}, {user_db.full_name}! Welcome to the CivicCare Assistant. How can I help you today?"
        else:
            return (
                f"{greeting}! I am the CivicCare Assistant. I can help you with:\n"
                "• How to report an issue\n"
                "• How to report an emergency\n"
                "• How to track a complaint\n"
                "• Complaint status meanings\n"
                "• Emergency categories\n"
                "• Contact & support information"
            )

    # Try local Ollama LLM if available
    try:
        ollama_url = "http://localhost:11434/api/chat"
        model_name = "qwen2.5:3b"
        user_info_str = (
            f"Authenticated User Details: Name: {user_db.full_name}, Email: {user_db.email}, Role: {user_db.role}"
        )
        system_prompt = (
            f"You are the CivicCare Assistant. Greet the user with '{greeting}'. Answer questions related to CivicCare.\n{user_info_str}"
        )
        payload = {
            "model": model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_msg}
            ],
            "stream": False,
            "options": {"temperature": 0.3}
        }
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(ollama_url, data=data, headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=3) as response:
            res_data = json.loads(response.read().decode())
        reply = res_data["message"]["content"].strip()
        reply = enforce_correct_greeting(reply, greeting)
    except Exception:
        # Fall back to local rule-based assistant if Ollama is not running
        reply = get_rule_reply()

    db_msg_ai = ChatMessage(user_id=current_user.user_id, text=reply, sender="ai")
    db.add(db_msg_ai)
    db.commit()
    db.refresh(db_msg_ai)
    
    message_notifier.notify(current_user.user_id)
    
    await ws_manager.broadcast_to_user(current_user.user_id, {
        "type": "new_message",
        "message": {
            "id": db_msg_ai.id,
            "text": db_msg_ai.text,
            "sender": db_msg_ai.sender,
            "timestamp": db_msg_ai.timestamp.isoformat() + "Z"
        }
    })
    
    return {
        "response": reply, 
        "ai_message_id": db_msg_ai.id, 
        "ai_timestamp": db_msg_ai.timestamp.isoformat() + "Z"
    }



# ==========================================
# ADMIN CRITICAL ALERTS
# ==========================================
@app.get("/admin/critical-incidents")
def get_critical_incidents(current_user: TokenData = Depends(require_admin), db: Session = Depends(get_db)):
    incidents = db.query(Complaint).filter(Complaint.is_critical == True, Complaint.is_deleted == False).order_by(Complaint.created_at.desc()).all()
    output = []
    for c in incidents:
        creator_data = None
        if c.creator:
            creator_data = {
                "id": str(c.creator.id),
                "full_name": c.creator.full_name,
                "name": c.creator.full_name,
                "email": c.creator.email,
                "phone": c.creator.phone or "",
                "profile_image": getattr(c.creator, "profile_image", "") or ""
            }
            
        output.append({
            "id": c.id,
            "complaint_number": c.complaint_number,
            "title": c.title,
            "description": c.description,
            "category": c.category,
            "location": c.address,
            "address": c.address,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "timestamp": format_datetime_iso(getattr(c, "created_at", None)),
            "created_at": format_datetime_iso(getattr(c, "created_at", None)),
            "status": c.status,
            "priority": c.priority,
            "is_emergency": getattr(c, "is_emergency", False),
            "is_critical": getattr(c, "is_critical", False),
            "image_url": c.image_url or "",
            "imageUri": c.image_url or "",
            "critical_alert_acknowledged": c.critical_alert_acknowledged,
            "critical_alert_acknowledged_at": format_datetime_iso(getattr(c, "critical_alert_acknowledged_at", None)),
            "critical_alert_acknowledged_by": c.critical_alert_acknowledged_by,
            "citizen": creator_data
        })
    return output

@app.post("/admin/critical-incidents/{complaint_id}/acknowledge")
async def acknowledge_critical_incident(complaint_id: int, current_user: TokenData = Depends(require_admin), db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_critical == True).first()
    if not c:
        raise HTTPException(status_code=404, detail="Critical incident not found")
        
    if not c.critical_alert_acknowledged:
        c.critical_alert_acknowledged = True
        c.critical_alert_acknowledged_at = datetime.utcnow()
        c.critical_alert_acknowledged_by = current_user.user_id
        db.commit()
        
        # Broadcast to all admins that it's acknowledged
        try:
            await ws_manager.broadcast_to_admins({
                "type": "CRITICAL_ACKNOWLEDGED",
                "complaint_id": c.id,
                "acknowledged_by": current_user.user_id
            }, db)
        except Exception as e:
            print(f"[WS DEBUG] Broadcast trigger error in acknowledge_critical_incident: {e}")

    return {"status": "success", "message": "Incident acknowledged"}

@app.get("/admin/critical-incidents/{complaint_id}")
def get_critical_incident_details(complaint_id: int, current_user: TokenData = Depends(require_admin), db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_critical == True).first()
    if not c:
        raise HTTPException(status_code=404, detail="Critical incident not found")
        
    citizen = None
    if c.user_id:
        u = db.query(User).filter(User.id == c.user_id).first()
        if u:
            citizen = {
                "id": str(u.id),
                "full_name": u.full_name,
                "name": u.full_name,
                "email": u.email,
                "phone": u.phone or "",
                "profile_image": getattr(u, "profile_image", "") or "",
                "user_id": u.id
            }
            
    return {
        "complaint": {
            "id": c.id,
            "complaint_number": c.complaint_number,
            "title": c.title,
            "description": c.description,
            "category": c.category,
            "location": c.address,
            "address": c.address,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "priority": c.priority,
            "status": c.status,
            "timestamp": format_datetime_iso(getattr(c, "created_at", None)),
            "created_at": format_datetime_iso(getattr(c, "created_at", None)),
            "image_url": c.image_url or "",
            "imageUri": c.image_url or "",
            "is_emergency": getattr(c, "is_emergency", False),
            "is_critical": getattr(c, "is_critical", False),
            "critical_alert_acknowledged": c.critical_alert_acknowledged,
            "critical_alert_acknowledged_at": format_datetime_iso(getattr(c, "critical_alert_acknowledged_at", None)),
            "critical_alert_acknowledged_by": c.critical_alert_acknowledged_by
        },
        "citizen": citizen
    }

# ==========================================
# ADMIN DASHBOARD STATS
# ==========================================
@app.get("/admin/dashboard")
def get_admin_dashboard_stats(current_user: TokenData = Depends(require_admin), db: Session = Depends(get_db)):
    total_users = db.query(User).filter(User.role == "citizen").count()
    
    base_query = db.query(Complaint).filter(Complaint.is_deleted == False)
    total_complaints = base_query.count()
    
    status_counts = base_query.with_entities(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status).all()
    status_dict = {status: count for status, count in status_counts if status}
    
    pending = status_dict.get("SUBMITTED", 0) + status_dict.get("UNDER_REVIEW", 0) + status_dict.get("PENDING", 0)
    in_progress = status_dict.get("ASSIGNED", 0) + status_dict.get("IN_PROGRESS", 0)
    resolved = status_dict.get("RESOLVED", 0)
    rejected = status_dict.get("REJECTED", 0)
    
    category_counts = base_query.with_entities(Complaint.category, func.count(Complaint.id)).group_by(Complaint.category).all()
    by_category = {cat: count for cat, count in category_counts if cat}
    
    priority_counts = base_query.with_entities(Complaint.priority, func.count(Complaint.id)).group_by(Complaint.priority).all()
    by_priority = {p.lower() if p else "normal": count for p, count in priority_counts if p}
    
    critical_count = base_query.filter(Complaint.is_critical == True).count()
    by_priority["critical"] = critical_count
    
    return {
        "totalUsers": total_users,
        "totalComplaints": total_complaints,
        "byStatus": {
            "resolved": resolved,
            "inProgress": in_progress,
            "pending": pending,
            "rejected": rejected
        },
        "byCategory": by_category,
        "byPriority": by_priority
    }

# ==========================================
# ADMIN ANALYTICS
# ==========================================
def parse_date_param(date_str: str) -> Optional[datetime]:
    if not date_str:
        return None
    try:
        if len(date_str) == 10:
            return datetime.strptime(date_str, "%Y-%m-%d")
        return datetime.fromisoformat(date_str.replace('Z', '+00:00')).replace(tzinfo=None)
    except Exception:
        return None

@app.get("/admin/analytics")
def get_admin_analytics(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: TokenData = Depends(require_admin), 
    db: Session = Depends(get_db)
):
    base_query = db.query(Complaint).filter(Complaint.is_deleted == False)

    start_dt = parse_date_param(start_date)
    if start_dt:
        base_query = base_query.filter(Complaint.created_at >= start_dt)
        
    end_dt = parse_date_param(end_date)
    if end_dt:
        # Add a day so the end date is inclusive if it's just YYYY-MM-DD
        if len(end_date) == 10:
            end_dt = end_dt + timedelta(days=1)
        base_query = base_query.filter(Complaint.created_at <= end_dt)

    total_complaints = base_query.count()
    
    # Pre-aggregate basic stats
    status_counts = base_query.with_entities(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status).all()
    status_dict = {status: count for status, count in status_counts}
    
    pending_complaints = status_dict.get("SUBMITTED", 0) + status_dict.get("UNDER_REVIEW", 0)
    in_progress_complaints = status_dict.get("ASSIGNED", 0) + status_dict.get("IN_PROGRESS", 0)
    resolved_complaints = status_dict.get("RESOLVED", 0)
    rejected_complaints = status_dict.get("REJECTED", 0)
    
    critical_incidents = base_query.filter(Complaint.is_critical == True).count()
    active_critical_incidents = base_query.filter(Complaint.is_critical == True, Complaint.critical_alert_acknowledged == False).count()
    emergency_complaints = base_query.filter(Complaint.is_emergency == True).count()
    
    resolution_rate = 0
    if total_complaints > 0:
        resolution_rate = round((resolved_complaints / total_complaints) * 100, 1)

    # Average Resolution Time (for resolved complaints)
    resolved_query = base_query.filter(Complaint.status == "RESOLVED", Complaint.resolved_at != None)
    resolved_list = resolved_query.with_entities(Complaint.created_at, Complaint.resolved_at).all()
    
    total_time_seconds = sum((r.resolved_at - r.created_at).total_seconds() for r in resolved_list if r.resolved_at and r.created_at)
    average_resolution_time = 0
    if resolved_list:
        average_resolution_time = round((total_time_seconds / len(resolved_list)) / 3600, 1) # in hours

    # Feedback
    feedback_join_query = db.query(ComplaintFeedback).join(Complaint).filter(Complaint.is_deleted == False)
    if start_dt:
        feedback_join_query = feedback_join_query.filter(Complaint.created_at >= start_dt)
    if end_dt:
        feedback_join_query = feedback_join_query.filter(Complaint.created_at <= end_dt)
        
    feedback_stats = feedback_join_query.with_entities(
        func.count(ComplaintFeedback.id),
        func.avg(ComplaintFeedback.rating)
    ).first()
    
    total_feedback = feedback_stats[0] if feedback_stats else 0
    average_feedback_rating = round(feedback_stats[1], 1) if feedback_stats and feedback_stats[1] else 0

    feedback_rating_dist = feedback_join_query.with_entities(
        ComplaintFeedback.rating, func.count(ComplaintFeedback.id)
    ).group_by(ComplaintFeedback.rating).all()
    feedback_rating_distribution = {str(r[0]): r[1] for r in feedback_rating_dist}
    
    # Notifications - unread for admin or overall? Usually overall unread notifications in system or just total.
    # The prompt says: "unread_notifications". Since this is admin analytics, we can just show total unread system-wide.
    unread_notifications = db.query(Notification).filter(Notification.is_read == False).count()

    # Complaints by Category
    category_counts = base_query.with_entities(Complaint.category, func.count(Complaint.id)).group_by(Complaint.category).all()
    complaints_by_category = {cat: count for cat, count in category_counts}
    
    # Complaints by Priority
    priority_counts = base_query.with_entities(Complaint.priority, func.count(Complaint.id)).group_by(Complaint.priority).all()
    complaints_by_priority = {p: count for p, count in priority_counts}
    
    # Complaints by Location (Hotspot)
    location_counts = base_query.with_entities(Complaint.address, func.count(Complaint.id)).group_by(Complaint.address).order_by(desc(func.count(Complaint.id))).limit(10).all()
    complaints_by_location = {loc: count for loc, count in location_counts}

    # Resolution Trends (group by day)
    trend_counts = base_query.with_entities(
        func.substr(Complaint.created_at, 1, 10),
        func.count(Complaint.id)
    ).group_by(func.substr(Complaint.created_at, 1, 10)).all()
    
    resolution_trends = [{"date": str(t[0]), "count": t[1]} for t in trend_counts if t[0]]
    
    # Critical incident trends
    crit_trend_counts = base_query.filter(Complaint.is_critical == True).with_entities(
        func.substr(Complaint.created_at, 1, 10),
        func.count(Complaint.id)
    ).group_by(func.substr(Complaint.created_at, 1, 10)).all()
    critical_incident_trends = [{"date": str(t[0]), "count": t[1]} for t in crit_trend_counts if t[0]]

    return {
        "total_complaints": total_complaints,
        "pending_complaints": pending_complaints,
        "in_progress_complaints": in_progress_complaints,
        "resolved_complaints": resolved_complaints,
        "rejected_complaints": rejected_complaints,
        "critical_incidents": critical_incidents,
        "active_critical_incidents": active_critical_incidents,
        "emergency_complaints": emergency_complaints,
        "average_resolution_time": average_resolution_time,
        "resolution_rate": resolution_rate,
        "average_feedback_rating": average_feedback_rating,
        "total_feedback": total_feedback,
        "unread_notifications": unread_notifications,
        "complaints_by_category": complaints_by_category,
        "complaints_by_status": status_dict,
        "complaints_by_priority": complaints_by_priority,
        "complaints_by_location": complaints_by_location,
        "resolution_trends": resolution_trends,
        "feedback_rating_distribution": feedback_rating_distribution,
        "critical_incident_trends": critical_incident_trends
    }

def format_datetime_iso(dt):
    if not dt:
        return None
    if isinstance(dt, str):
        return dt if dt.endswith("Z") else dt + "Z"
    try:
        return dt.isoformat() + "Z"
    except Exception:
        return str(dt)

# ==========================================
# ADMIN CITIZENS DIRECTORY
# ==========================================
@app.get("/admin/citizens", dependencies=[Depends(require_admin)])
def admin_get_citizens(
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    query = db.query(User).filter(User.role == "citizen")
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
                User.phone.ilike(search_term)
            )
        )
    
    total = query.count()
    users = query.order_by(desc(User.created_at)).offset((page - 1) * limit).limit(limit).all()
    
    citizens_list = []
    for u in users:
        complaints = db.query(Complaint).filter(Complaint.user_id == u.id, Complaint.is_deleted == False).all()
        total_reports = len(complaints)
        pending_reports = sum(1 for c in complaints if c.status in ["SUBMITTED", "UNDER_REVIEW"])
        in_progress_reports = sum(1 for c in complaints if c.status in ["ASSIGNED", "IN_PROGRESS"])
        resolved_reports = sum(1 for c in complaints if c.status == "RESOLVED")
        emergency_reports = sum(1 for c in complaints if getattr(c, "is_emergency", False))
        
        citizens_list.append({
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "phone": u.phone or "",
            "profile_image": getattr(u, "profile_image", None),
            "city": u.city or "",
            "address": u.address or "",
            "created_at": format_datetime_iso(getattr(u, "created_at", None)),
            "is_active": u.is_active,
            "total_reports": total_reports,
            "pending_reports": pending_reports,
            "in_progress_reports": in_progress_reports,
            "resolved_reports": resolved_reports,
            "emergency_reports": emergency_reports
        })
        
    return {
        "citizens": citizens_list,
        "total": total,
        "page": page,
        "limit": limit
    }

@app.get("/admin/citizens/{citizen_id}", dependencies=[Depends(require_admin)])
def admin_get_citizen_detail(citizen_id: int, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == citizen_id, User.role == "citizen").first()
    if not u:
        u = db.query(User).filter(User.id == citizen_id).first()
        if not u:
            raise HTTPException(status_code=404, detail="Citizen not found")
        
    complaints = db.query(Complaint).filter(Complaint.user_id == u.id, Complaint.is_deleted == False).all()
    total_reports = len(complaints)
    pending_reports = sum(1 for c in complaints if c.status in ["SUBMITTED", "UNDER_REVIEW"])
    in_progress_reports = sum(1 for c in complaints if c.status in ["ASSIGNED", "IN_PROGRESS"])
    resolved_reports = sum(1 for c in complaints if c.status == "RESOLVED")
    emergency_reports = sum(1 for c in complaints if getattr(c, "is_emergency", False))
    critical_reports = sum(1 for c in complaints if getattr(c, "is_critical", False))
    
    return {
        "id": u.id,
        "full_name": u.full_name,
        "email": u.email,
        "phone": u.phone or "",
        "profile_image": getattr(u, "profile_image", None),
        "city": u.city or "",
        "address": u.address or "",
        "created_at": format_datetime_iso(getattr(u, "created_at", None)),
        "is_active": u.is_active,
        "stats": {
            "total_reports": total_reports,
            "pending_reports": pending_reports,
            "in_progress_reports": in_progress_reports,
            "resolved_reports": resolved_reports,
            "emergency_reports": emergency_reports,
            "critical_reports": critical_reports
        }
    }

@app.get("/admin/citizens/{citizen_id}/complaints", dependencies=[Depends(require_admin)])
def admin_get_citizen_complaints(citizen_id: int, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == citizen_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Citizen not found")
        
    complaints = db.query(Complaint).filter(Complaint.user_id == citizen_id, Complaint.is_deleted == False).order_by(desc(Complaint.created_at)).all()
    
    return [{
        "id": str(c.id),
        "complaint_number": c.complaint_number,
        "title": c.title,
        "category": c.category,
        "description": c.description,
        "status": c.status,
        "priority": c.priority,
        "is_emergency": getattr(c, "is_emergency", False),
        "is_critical": getattr(c, "is_critical", False),
        "address": c.address,
        "image_url": c.image_url or "",
        "createdAt": format_datetime_iso(getattr(c, "created_at", None))
    } for c in complaints]

# ==========================================


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=3001)

