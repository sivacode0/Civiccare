with open('backend/main.py', 'r') as f:
    content = f.read()

endpoints_code = """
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
    results = db.query(Complaint).filter(Complaint.latitude.isnot(None), Complaint.longitude.isnot(None)).all()
    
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
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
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
"""

if "@app.get(\"/complaints/nearby\")" not in content:
    target = '@app.get("/complaints/my")'
    content = content.replace(target, endpoints_code + "\n\n" + target)
    with open('backend/main.py', 'w') as f:
        f.write(content)
    print("Patched nearby and confirm endpoints.")
else:
    print("Already patched.")

"""
Also need to add confirmations count to get_complaint_by_id
"""
with open('backend/main.py', 'r') as f:
    content = f.read()

if '"confirmations":' not in content:
    # Need to add it to get_complaint_by_id
    import re
    # find where timeline and updates are built
    # we can add it to the return object
    pattern = r'("status": c.status,.*?)"ai":'
    def repl(m):
        return m.group(1) + '"confirmations": db.query(func.count(ComplaintConfirmation.id)).filter(ComplaintConfirmation.complaint_id == c.id).scalar(),\n        "is_confirmed_by_me": db.query(ComplaintConfirmation).filter(ComplaintConfirmation.complaint_id == c.id, ComplaintConfirmation.user_id == current_user.user_id).first() is not None,\n        "ai":'
    content = re.sub(pattern, repl, content, flags=re.DOTALL)
    with open('backend/main.py', 'w') as f:
        f.write(content)
    print("Patched get_complaint_by_id with confirmations")

