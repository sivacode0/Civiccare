import sys
import os
import re

file_path = 'c:\\\\civic__careee\\\\backend\\\\main.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add AdminRemark model
model_code = """
class AdminRemark(Base):
    __tablename__ = "admin_remarks"
    
    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False)
    admin_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    remark = Column(Text, nullable=False)
    is_public = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    complaint = relationship("Complaint", backref="remarks")
    admin = relationship("User")
"""
content = content.replace('class OTPRecord(Base):', model_code + '\nclass OTPRecord(Base):')

# Add RemarkCreate schema
schema_code = """
class RemarkCreate(BaseModel):
    remark: str
    is_public: bool = False
"""
content = content.replace('class ComplaintAssign(BaseModel):', 'class ComplaintAssign(BaseModel):\n    assigned_admin_id: int\n\n' + schema_code)

# Remove the duplicated ComplaintAssign since replace above replaced it and re-added it
# Actually the replacement is fine if it matches exactly. Wait, let me use regex to be safe.

# Re-write the python patching to be precise
import sqlite3

def patch():
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # Model
    if "class AdminRemark" not in content:
        content = content.replace('class OTPRecord(Base):', 
'''class AdminRemark(Base):
    __tablename__ = "admin_remarks"
    
    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False)
    admin_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    remark = Column(Text, nullable=False)
    is_public = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class OTPRecord(Base):''')

    # Schema
    if "class RemarkCreate" not in content:
        content = content.replace('class ComplaintAssign(BaseModel):', 
'''class RemarkCreate(BaseModel):
    remark: str
    is_public: bool = False

class ComplaintAssign(BaseModel):''')

    # Endpoint
    if "/admin/complaints/{complaint_id}/remarks" not in content:
        endpoint = '''
@app.post("/admin/complaints/{complaint_id}/remarks", dependencies=[Depends(require_admin)])
def add_admin_remark(complaint_id: int, remark_data: RemarkCreate, current_user: TokenData = Depends(get_current_user_data), db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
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
'''
        content = content + endpoint

    # Update get_complaint_by_id to return remarks
    if "'remarks': " not in content:
        content = content.replace('        "updates": updates', '        "updates": updates,\n        "remarks": [{"remark": r.remark, "is_public": r.is_public, "created_at": r.created_at.isoformat() + "Z"} for r in db.query(AdminRemark).filter(AdminRemark.complaint_id == c.id).all() if r.is_public or current_user.role == "ADMIN"]')

    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)

patch()

# create table in sqlite
import sqlite3
import os
db_path = "c:\\\\civic__careee\\\\civiccare.db"
if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    try:
        cur.execute('''
        CREATE TABLE IF NOT EXISTS admin_remarks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER NOT NULL,
            admin_id INTEGER NOT NULL,
            remark TEXT NOT NULL,
            is_public BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(complaint_id) REFERENCES complaints(id),
            FOREIGN KEY(admin_id) REFERENCES users(id)
        )
        ''')
        conn.commit()
    except Exception as e:
        print(f"Failed to create table: {e}")
    finally:
        conn.close()
