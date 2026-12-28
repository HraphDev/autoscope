"""Test d'intégration : ignoré si PostgreSQL n'est pas lancé."""
import pytest
from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from backend.app.services.db_service import engine


@pytest.fixture(scope="module")
def conn():
    try:
        with engine.connect() as c:
            yield c
    except OperationalError:
        pytest.skip("PostgreSQL indisponible")


def test_voitures_chargees_avec_nom_de_modele(conn):
    total, named = conn.execute(text("SELECT COUNT(*), COUNT(model_canonical) FROM cars")).fetchone()
    assert total > 700_000
    assert named == total
