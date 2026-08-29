from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from typing import Dict
import random
import time
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from dotenv import load_dotenv
import bcrypt
from pymongo import MongoClient

# Load environment variables
load_dotenv()

app = FastAPI(title="CivicCare Authentication Service", version="1.0.0")

# Database Connection (MongoDB)
MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/civiccare")
client = MongoClient(MONGO_URI)
db = client.get_database()
users_collection = db["users"]

# SMTP Configuration
SMTP_HOST = os.getenv("SMTP_HOST", "smtp-relay.brevo.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "CivicCare")
SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL", SMTP_USER)

# In-Memory OTP Store
# Key: email (str) -> Value: dict with fields: otp, expires_at, attempts, verified
password_reset_store: Dict[str, dict] = {}

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class VerifyOTPRequest(BaseModel):
    email: EmailStr = Field(..., alias="identifier")
    otp: str
    purpose: str

    class Config:
        populate_by_name = True

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str
    newPassword: str = Field(..., min_length=8)

def send_email(to_email: str, subject: str, body: str):
    """Utility function to send emails via SMTP, falling back to console logging."""
    if SMTP_HOST and SMTP_USER and SMTP_PASS:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{SMTP_FROM_NAME} <{SMTP_FROM_EMAIL}>"
            msg["To"] = to_email

            html = f"<p>{body.replace('\n', '<br>')}</p>"
            msg.attach(MIMEText(body, "plain"))
            msg.attach(MIMEText(html, "html"))

            with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
                server.starttls()
                server.login(SMTP_USER, SMTP_PASS)
                server.sendmail(SMTP_FROM_EMAIL, to_email, msg.as_string())
            print(f"✉️ Email successfully sent to {to_email}")
            return
        except Exception as e:
            print(f"⚠️ SMTP failed: {e}. Falling back to console logging.")
    
    print("\n=========================================")
    print(f"📧 To: {to_email}")
    print(f"Subject: {subject}")
    print(f"Body:\n{body}")
    print("=========================================\n")

@app.post("/forgot-password", status_code=200)
async def forgot_password(req: ForgotPasswordRequest):
    email = req.email.strip().lower()
    
    # 1. Check if user is registered in the database
    user = users_collection.find_one({"email": email})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account does not exist. Please register first."
        )

    # 2. Generate a secure 6-digit OTP
    otp = f"{random.randint(100000, 999999)}"
    
    # 3. Store the OTP (expires in 5 minutes)
    password_reset_store[email] = {
        "otp": otp,
        "expires_at": time.time() + 5 * 60,
        "attempts": 0,
        "verified": False
    }

    # 4. Dispatch Email
    subject = "Reset your CivicCare Password"
    body = (
        f"Hello,\n\n"
        f"You requested a password reset for your CivicCare account.\n\n"
        f"Your reset verification code is: {otp}\n\n"
        f"This code is valid for 5 minutes. If you did not request this, please ignore this email."
    )
    send_email(email, subject, body)

    return {"message": "OTP has been sent successfully."}

@app.post("/verify-otp", status_code=200)
async def verify_otp(req: VerifyOTPRequest):
    email = req.email.strip().lower()
    otp = req.otp.strip()
    
    if req.purpose != "reset":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP purpose."
        )

    reset_data = password_reset_store.get(email)
    if not reset_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No OTP request found or OTP expired"
        )

    # Max 5 attempts
    if reset_data["attempts"] >= 5:
        password_reset_store.pop(email, None)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum verification attempts reached. Please request a new OTP."
        )
    
    reset_data["attempts"] += 1

    # Expiration check
    if time.time() > reset_data["expires_at"]:
        password_reset_store.pop(email, None)
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="OTP has expired. Please request a new OTP."
        )

    # Validate OTP
    if reset_data["otp"] != otp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP."
        )

    reset_data["verified"] = True
    return {"success": True, "message": "OTP verified successfully."}

@app.post("/reset-password", status_code=200)
async def reset_password(req: ResetPasswordRequest):
    email = req.email.strip().lower()
    otp = req.otp.strip()
    new_password = req.newPassword

    reset_data = password_reset_store.get(email)
    if not reset_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP."
        )

    if time.time() > reset_data["expires_at"]:
        password_reset_store.pop(email, None)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new OTP."
        )

    if reset_data["otp"] != otp or not reset_data["verified"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP verification required."
        )

    # Password complexity validation
    import re
    pwd_regex = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
    if not re.match(pwd_regex, new_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long, contain 1 uppercase, 1 lowercase, 1 number, and 1 special character."
        )

    # Hash new password using bcrypt
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(new_password.encode('utf-8'), salt).decode('utf-8')

    # Update database
    result = users_collection.update_one(
        {"email": email},
        {"$set": {"password": hashed_password}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )

    # Remove verification data to prevent reuse
    password_reset_store.pop(email, None)

    return {"message": "Password reset successful."}
