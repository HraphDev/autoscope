"""Inscription, connexion et protection de l'API par jeton JWT."""
import hashlib, hmac, os, secrets, time

import jwt
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from backend.app.services.db_service import engine

SECRET = os.getenv("JWT_SECRET") or secrets.token_hex(32)
PUBLIC = ("/auth/", "/health", "/ready", "/metrics", "/docs", "/openapi.json")
router = APIRouter(prefix="/auth", tags=["auth"])


class Login(BaseModel):
    email: str = Field(..., pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=200)
    password: str = Field(..., min_length=8, max_length=128)


class Register(Login):
    name: str = Field(..., min_length=2, max_length=80)


def _hash(password: str, salt: bytes) -> str:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()


def _table(conn):
    conn.execute(text("CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, name TEXT NOT NULL, password_hash TEXT NOT NULL)"))


def _session(email: str, name: str):
    token = jwt.encode({"sub": email, "name": name, "exp": int(time.time()) + 8 * 3600}, SECRET, algorithm="HS256")
    return {"token": token, "name": name}


@router.post("/register")
def register(body: Register):
    salt = secrets.token_bytes(16)
    email = body.email.lower()
    try:
        with engine.begin() as conn:
            _table(conn)
            conn.execute(text("INSERT INTO users (email, name, password_hash) VALUES (:e, :n, :h)"),
                         {"e": email, "n": body.name, "h": f"{salt.hex()}:{_hash(body.password, salt)}"})
    except IntegrityError:
        raise HTTPException(409, "Un compte existe déjà avec cet e-mail")
    return _session(email, body.name)


@router.post("/login")
def login(body: Login):
    with engine.begin() as conn:
        _table(conn)
        row = conn.execute(text("SELECT email, name, password_hash FROM users WHERE email = :e"),
                           {"e": body.email.lower()}).fetchone()
    if row:
        salt, digest = row[2].split(":")
        if hmac.compare_digest(digest, _hash(body.password, bytes.fromhex(salt))):
            return _session(row[0], row[1])
    raise HTTPException(401, "E-mail ou mot de passe incorrect")


async def require_auth(request: Request, call_next):
    path = request.url.path
    if os.getenv("AUTH_REQUIRED", "1") == "0" or request.method == "OPTIONS" or path == "/" or path.startswith(PUBLIC):
        return await call_next(request)
    try:
        jwt.decode(request.headers.get("authorization", "").removeprefix("Bearer "), SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return JSONResponse({"detail": "Connexion requise"}, status_code=401)
    return await call_next(request)
