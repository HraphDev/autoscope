import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from backend.app import auth
from backend.app.main import app

USER = {"email": "test@autoscope.ma", "password": "secret123", "name": "Test"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTH_REQUIRED", "1")
    monkeypatch.setattr(auth, "engine", create_engine(f"sqlite:///{tmp_path / 'users.db'}"))
    return TestClient(app)


def test_route_protegee_sans_jeton(client):
    assert client.get("/cars").status_code == 401


def test_inscription_connexion_et_jeton(client):
    token = client.post("/auth/register", json=USER).json()["token"]
    assert client.post("/auth/register", json=USER).status_code == 409
    assert client.post("/auth/login", json=USER).status_code == 200
    bad = {**USER, "password": "mauvais123"}
    assert client.post("/auth/login", json=bad).status_code == 401
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/route-inexistante", headers=headers).status_code == 404


def test_mot_de_passe_trop_court(client):
    assert client.post("/auth/register", json={**USER, "password": "abc"}).status_code == 422
