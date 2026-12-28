from datetime import date
import smtplib

import dotenv
import psycopg
import pytest
from fastapi.testclient import TestClient


@pytest.fixture(autouse=True)
def isolated_environment(monkeypatch):
    # Bez lokalnog .env i bez stvarnih veza s bazom.
    monkeypatch.setattr(dotenv, "load_dotenv", lambda *args, **kwargs: False)
    monkeypatch.setenv("SESSION_SECRET", "test-session-secret")
    monkeypatch.setenv("JWT_SECRET", "test-jwt-secret")
    monkeypatch.delenv("DATABASE_URL", raising=False)

    def reject_connection(*args, **kwargs):
        pytest.fail("Stvarna veza s bazom nije dopustena u ovim testovima.")

    monkeypatch.setattr(psycopg, "connect", reject_connection)

    def reject_email(*args, **kwargs):
        pytest.fail("Stvarno slanje e-poste nije dopusteno u ovim testovima.")

    monkeypatch.setattr(smtplib, "SMTP_SSL", reject_email)
    monkeypatch.setattr(smtplib, "SMTP", reject_email)


@pytest.fixture
def app_module(isolated_environment):
    import main
    return main


@pytest.fixture
def client(app_module, monkeypatch):
    from routers import admin_reservations, boats, client_reservations, schedule

    class FixedDate(date):
        @classmethod
        def today(cls):
            return cls(2030, 6, 1)

    for module in (admin_reservations, boats, client_reservations, schedule):
        monkeypatch.setattr(module, "date", FixedDate)
    with TestClient(app_module.app) as test_client:
        yield test_client


@pytest.fixture
def login_as(app_module):
    """Zamijeni samo identitet; stvarne provjere uloga ostaju ukljucene."""
    from repositories.users import dohvati_trenutnog_korisnika

    previous = app_module.app.dependency_overrides.copy()

    def login(role="klijent", **changes):
        user = {
            "uuid": "test-client", "ime": "Ana", "prezime": "Test",
            "email": "ana@example.invalid", "telefon": "+385911234567",
            "uloga": role,
            **changes,
        }
        app_module.app.dependency_overrides[dohvati_trenutnog_korisnika] = lambda: user
        return user

    yield login
    app_module.app.dependency_overrides.clear()
    app_module.app.dependency_overrides.update(previous)


@pytest.fixture
def reservation():
    from datetime import time
    from decimal import Decimal

    return {
        "reservation_id": 7, "status": "potvrdena", "expires": None,
        "ship_id": 1, "ship_name": "Adriana",
        "start_date": date(2030, 6, 2), "end_date": date(2030, 6, 8),
        "port_name": "Split", "num_of_people": 4, "services": [],
        "pick_up_time": time(15), "drop_off_time": time(9),
        "final_price": Decimal("1234.50"),
    }


@pytest.fixture
def admin_reservation(reservation):
    return {
        **reservation,
        "client_firstname": "Ana", "client_lastname": "Test",
        "client_tel_num": "+385911234567", "client_email": "ana@example.invalid",
        "editable": True,
    }
