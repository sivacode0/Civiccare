import sys

file_path = 'c:\\\\civic__careee\\\\backend\\\\main.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add GET /admin/users/{user_id}
if "/admin/users/{user_id}" not in content:
    endpoint1 = '''
@app.get("/admin/users/{user_id}", dependencies=[Depends(require_admin)])
def admin_get_user(user_id: int, db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get user complaints
    complaints = db.query(Complaint).filter(Complaint.user_id == user_id).order_by(desc(Complaint.created_at)).all()
    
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
'''
    content += endpoint1

# Add GET /admin/complaints/{complaint_id}
if "/admin/complaints/{complaint_id}" not in content:
    # Actually wait, GET /complaints/{complaint_id} already exists and allows admin!
    # "Security: Citizen can only view their own complaint unless they are an ADMIN"
    # But if it's explicitly asked for GET /admin/complaints/{complaint_id}:
    endpoint2 = '''
@app.get("/admin/complaints/{complaint_id}", dependencies=[Depends(require_admin)])
def admin_get_complaint(complaint_id: int, db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
        
    return {
        "id": str(c.id),
        "complaint_number": c.complaint_number,
        "title": c.title,
        "description": c.description,
        "category": c.category,
        "priority": c.priority,
        "status": c.status,
        "address": c.address,
        "latitude": c.latitude,
        "longitude": c.longitude,
        "imageUri": c.image_url,
        "createdAt": c.created_at.isoformat() + "Z",
        "assigned_admin_id": c.assigned_admin_id,
        "user_id": c.user_id
    }
'''
    content += endpoint2

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
