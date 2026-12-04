import os
import shutil
import datetime
import bcrypt
from pymongo import MongoClient

def hash_password(password: str) -> str:
    pwd_bytes = password.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode("utf-8")

MONGO_URI = "mongodb+srv://user_gokul:Lfg0bsxrzs3njKeA@cluster0.uurxkmz.mongodb.net/?retryWrites=true&w=majority"
DB_NAME = "DataGuard"

def main():
    print("=" * 60)
    print("  DataGuard - Database Purge and Reset Utility")
    print("=" * 60)
    
    print("\n[1/4] Connecting to MongoDB Atlas cluster...")
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=10000)
    
    # Ping database to confirm connectivity
    client.admin.command('ping')
    print("✓ Successfully connected to MongoDB Atlas!")
    
    db = client[DB_NAME]
    all_collections = db.list_collection_names()
    print(f"Found {len(all_collections)} collections in database '{DB_NAME}': {all_collections}")
    
    print("\n[2/4] Purging collections...")
    for col_name in all_collections:
        if col_name.startswith("system."):
            continue
        count = db[col_name].count_documents({})
        db[col_name].delete_many({})
        print(f"  - Purged collection '{col_name}': {count} documents deleted")
        
    print("\n[3/4] Seeding fresh default administrative accounts...")
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    default_users = [
        {
            "email": "admin@dataguard.io",
            "hashed_password": hash_password("dataguard123"),
            "full_name": "DataGuard Admin",
            "role": "admin",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "email": "admin@buyerdna.com",
            "hashed_password": hash_password("dataguard123"),
            "full_name": "BuyerDNA Admin",
            "role": "admin",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "email": "user_gokul@dataguard.io",
            "hashed_password": hash_password("dataguard123"),
            "full_name": "Gokul",
            "role": "admin",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
    ]
    
    for u in default_users:
        db["users"].insert_one(u)
        print(f"  ✓ Created user: {u['email']} (Password: dataguard123, Role: {u['role']})")
        
    print("\n[4/4] Purging local file storage...")
    base_dir = os.path.dirname(os.path.abspath(__file__))
    storage_paths = [
        os.path.join(base_dir, "storage"),
        os.path.join(base_dir, "..", "storage"),
    ]
    for s_path in storage_paths:
        abs_p = os.path.abspath(s_path)
        if os.path.exists(abs_p) and os.path.isdir(abs_p):
            purged = 0
            for item in os.listdir(abs_p):
                item_full = os.path.join(abs_p, item)
                try:
                    if os.path.isfile(item_full):
                        os.unlink(item_full)
                        purged += 1
                    elif os.path.isdir(item_full):
                        shutil.rmtree(item_full)
                        purged += 1
                except Exception as ex:
                    print(f"  ⚠ Could not delete {item_full}: {ex}")
            print(f"  ✓ Purged {purged} file(s) in {abs_p}")
        else:
            print(f"  • Storage path not found or empty: {abs_p}")
            
    print("\n" + "=" * 60)
    print("✅ DATABASE HAS BEEN COMPLETELY CLEARED AND RESET!")
    print("=" * 60)
    client.close()

if __name__ == "__main__":
    main()
