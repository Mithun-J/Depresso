import hashlib
import hmac
import json
import os
import uuid
from pathlib import Path
from fastapi import APIRouter, HTTPException, Body
from pydantic import BaseModel

router = APIRouter()

# Simple JSON DB for users (gitignored locally in data/users.json)
USERS_FILE = Path(__file__).resolve().parent.parent.parent / "data" / "users.json"


def _hash_password(password: str) -> str:
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
    return f"pbkdf2_sha256${salt}${dk}"


def _verify_password(password: str, stored: str) -> bool:
    if not stored:
        return False
    if stored.startswith("pbkdf2_sha256$"):
        parts = stored.split("$", 2)
        if len(parts) != 3:
            return False
        _, salt, expected = parts
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
        return hmac.compare_digest(dk, expected)
    return hmac.compare_digest(stored, password)


class UserAuth(BaseModel):
    email: str
    password: str
    name: str = "User"
    age: int = 0


def load_users():
    if not USERS_FILE.exists():
        return {}
    try:
        return json.loads(USERS_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save_users(users):
    USERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    USERS_FILE.write_text(json.dumps(users, indent=2), encoding="utf-8")


@router.post("/signup")
async def signup(user: UserAuth):
    users = load_users()
    email = user.email.lower().strip()
    if email in users:
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "password": _hash_password(user.password),
        "name": user.name,
        "age": user.age,
        "avatar": None,
    }
    users[email] = new_user
    save_users(users)

    return {
        "status": "created",
        "user": {"name": new_user["name"], "email": email, "age": new_user["age"], "avatar": None},
    }


@router.post("/login")
async def login(creds: UserAuth):
    users = load_users()
    email = creds.email.lower().strip()

    if email not in users:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    u = users[email]
    if not _verify_password(creds.password, u.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "status": "ok",
        "user": {
            "name": u["name"],
            "email": email,
            "age": u.get("age", 0),
            "avatar": u.get("avatar"),
        },
    }


@router.post("/update_profile")
async def update_profile(data: dict = Body(...)):
    users = load_users()
    email = data.get("email", "").lower().strip()
    if email in users:
        if "name" in data:
            users[email]["name"] = data["name"]
        if "avatar" in data:
            users[email]["avatar"] = data["avatar"]
        save_users(users)
        return {"status": "updated"}
    return {"status": "user_not_found"}
