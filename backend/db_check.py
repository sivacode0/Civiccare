import os
from sqlalchemy import create_engine, inspect, text
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./civiccare.db")

def check_database():
    engine = create_engine(
        DATABASE_URL, 
        connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
    )
    
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    print("Tables found:", tables)
    
    if "users" in tables:
        columns = [col["name"] for col in inspector.get_columns("users")]
        print("Users columns:", columns)
        
        missing = []
        if "push_notifications_enabled" not in columns:
            missing.append("push_notifications_enabled")
        if "email_verified" not in columns:
            missing.append("email_verified")
            
        print("Missing in Users:", missing)
        
        if missing:
            with engine.begin() as conn:
                for col in missing:
                    print(f"Adding column {col}...")
                    conn.execute(text(f"ALTER TABLE users ADD COLUMN {col} BOOLEAN DEFAULT 1"))
    
if __name__ == "__main__":
    check_database()
