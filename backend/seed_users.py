"""
Seed default users into MongoDB.
Run with: python seed_users.py
"""
import asyncio
from app.core.database import connect_db, close_db, get_database
from app.repositories.user_repo import UserRepository
from app.core.security import hash_password

async def seed():
    print("Connecting to MongoDB...")
    await connect_db()
    db = get_database()
    repo = UserRepository(db)

    users = [
        ("admin@dataguard.io", "dataguard123", "DataGuard Admin", "admin"),
        ("admin@buyerdna.com", "dataguard123", "BuyerDNA Admin", "admin"),
        ("user_gokul@dataguard.io", "dataguard123", "Gokul", "admin"),
    ]

    for email, password, name, role in users:
        existing = await repo.find_by_email(email)
        if existing:
            uid = str(existing.get("id") or existing.get("_id"))
            await repo.update_password(uid, hash_password(password))
            print(f"Updated password for existing user: {email} / {password}")
        else:
            await repo.create_user(
                email=email,
                hashed_password=hash_password(password),
                full_name=name,
                role=role,
            )
            print(f"Created new user: {email} / {password}")

    await close_db()
    print("Done! You can now log in.")

if __name__ == "__main__":
    asyncio.run(seed())
