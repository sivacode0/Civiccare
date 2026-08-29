import os

path = "c:/civic__careee/backend/main.py"
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add is_deleted to Complaint model
if "is_deleted = Column(Boolean, default=False)" not in content:
    content = content.replace(
        "image_url = Column(String, default=\"\")",
        "image_url = Column(String, default=\"\")\n    is_deleted = Column(Boolean, default=False)"
    )

# 2. Add ComplaintEdit schema
schema_addition = """class ComplaintEdit(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    location: Optional[str] = Field(None, alias="address")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    imageUri: Optional[str] = ""

    class Config:
        populate_by_name = True

"""
if "class ComplaintEdit(BaseModel):" not in content:
    content = content.replace("class ComplaintUpdateInput(BaseModel):", schema_addition + "class ComplaintUpdateInput(BaseModel):")

# 3. Filter is_deleted in GET endpoints
# For db.query(Complaint) -> we need to add .filter(Complaint.is_deleted == False) 
# but only for list endpoints. For get by ID, we also filter it.
queries_to_replace = {
    "query = db.query(Complaint)": "query = db.query(Complaint).filter(Complaint.is_deleted == False)",
    "results = db.query(Complaint).filter(Complaint.latitude.isnot(None), Complaint.longitude.isnot(None)).all()": "results = db.query(Complaint).filter(Complaint.is_deleted == False, Complaint.latitude.isnot(None), Complaint.longitude.isnot(None)).all()",
    "c = db.query(Complaint).filter(Complaint.id == complaint_id).first()": "c = db.query(Complaint).filter(Complaint.id == complaint_id, Complaint.is_deleted == False).first()",
    "results = db.query(Complaint).filter(Complaint.user_id == current_user.user_id).order_by(desc(Complaint.created_at)).all()": "results = db.query(Complaint).filter(Complaint.user_id == current_user.user_id, Complaint.is_deleted == False).order_by(desc(Complaint.created_at)).all()",
    "complaints = db.query(Complaint).filter(Complaint.user_id == user_id).order_by(desc(Complaint.created_at)).all()": "complaints = db.query(Complaint).filter(Complaint.user_id == user_id, Complaint.is_deleted == False).order_by(desc(Complaint.created_at)).all()"
}
for k, v in queries_to_replace.items():
    content = content.replace(k, v)

# 4. Add the citizen edit and delete endpoints
endpoints_code = """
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
    if update_data.imageUri is not None:
        c.image_url = update_data.imageUri
        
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
        
    c.is_deleted = True
    db.commit()
    return {"message": "Complaint deleted successfully."}

"""

if "update_complaint_citizen" not in content:
    content = content.replace(
        "# ==========================================\n# NOTIFICATIONS ENDPOINTS",
        endpoints_code + "# ==========================================\n# NOTIFICATIONS ENDPOINTS"
    )

# 5. Add migration for is_deleted
migration_code = """        if "is_deleted" not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE complaints ADD COLUMN is_deleted BOOLEAN DEFAULT 0"))
            print("[MIGRATION] Added is_deleted column to complaints table")
"""
if "is_deleted column to complaints" not in content:
    content = content.replace(
        "            print(\"[MIGRATION] Added email_verified column to users table\")",
        "            print(\"[MIGRATION] Added email_verified column to users table\")\n" + migration_code
    )

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Backend update complete.")
