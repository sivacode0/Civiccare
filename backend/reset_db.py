import sqlite3
import os

DB_PATH = 'civiccare.db'
UPLOADS_DIR = 'uploads'

def clean_database():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Get initial counts
    tables = [
        'users', 'user_devices', 'complaints', 'notifications', 
        'complaint_confirmations', 'status_history', 'admin_remarks', 
        'otps', 'pending_registrations', 'chatbot_messages'
    ]
    
    counts_before = {}
    for t in tables:
        cursor.execute(f"SELECT COUNT(*) FROM {t}")
        counts_before[t] = cursor.fetchone()[0]

    print("--- COUNTS BEFORE ---")
    for k, v in counts_before.items():
        print(f"{k}: {v}")

    # Find files to delete
    files_to_delete = []

    # Get complaint images
    cursor.execute("SELECT image_url FROM complaints WHERE image_url IS NOT NULL AND image_url != ''")
    for row in cursor.fetchall():
        img_url = row[0]
        if img_url.startswith('/uploads/'):
            filename = img_url.replace('/uploads/', '')
            files_to_delete.append(os.path.join(UPLOADS_DIR, filename))

    # Get user images (for users we are deleting)
    cursor.execute("SELECT profile_image FROM users WHERE email != 'admin@civiccare.com' AND profile_image IS NOT NULL AND profile_image != ''")
    for row in cursor.fetchall():
        img_url = row[0]
        if img_url.startswith('/uploads/'):
            filename = img_url.replace('/uploads/', '')
            files_to_delete.append(os.path.join(UPLOADS_DIR, filename))

    # Delete files
    deleted_files = 0
    for f in files_to_delete:
        if os.path.exists(f):
            try:
                os.remove(f)
                deleted_files += 1
            except Exception as e:
                print(f"Failed to delete {f}: {e}")

    # Delete table data
    cursor.execute("DELETE FROM status_history")
    cursor.execute("DELETE FROM admin_remarks")
    cursor.execute("DELETE FROM complaint_confirmations")
    cursor.execute("DELETE FROM notifications")
    cursor.execute("DELETE FROM user_devices")
    cursor.execute("DELETE FROM chatbot_messages")
    cursor.execute("DELETE FROM complaints")
    cursor.execute("DELETE FROM otps")
    cursor.execute("DELETE FROM pending_registrations")
    
    # Keep the super admin to prevent lockouts, delete all others
    cursor.execute("DELETE FROM users WHERE email != 'admin@civiccare.com'")

    conn.commit()

    # Get final counts
    counts_after = {}
    for t in tables:
        cursor.execute(f"SELECT COUNT(*) FROM {t}")
        counts_after[t] = cursor.fetchone()[0]

    print("\n--- COUNTS AFTER ---")
    for k, v in counts_after.items():
        print(f"{k}: {v}")
        
    print(f"\nDeleted orphaned image files: {deleted_files}")
    conn.close()

if __name__ == '__main__':
    clean_database()
