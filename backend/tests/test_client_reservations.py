from datetime import date, datetime, timezone
from unittest.mock import Mock

import pytest


HOLD_REQUEST = {
    "ship_id": 1, "start_date": "2030-06-02",
    "end_date": "2030-06-08", "num_of_people": 4,
}
CONFIRM_REQUEST = {key: value for key, value in HOLD_REQUEST.items() if key != "num_of_people"}
CONFIRM_REQUEST.update(reservation_id=7, services=[2, 4])


@pytest.fixture
def route(client, login_as):
    from routers import client_reservations

    login_as()
    return client_reservations


@pytest.mark.parametrize("changes,message", [
    ({"start_date": "2030-06-01"}, "Početak može biti najranije sutra."),
    ({"end_date": "2030-06-01"}, "Kraj rezervacije ne može biti prije početka rezervacije."),
    ({"end_date": "2030-07-02"}, "Rezervacija može trajati najviše 30 dana."),
], ids=["pocetak-danas", "obrnuti-datumi", "trajanje-31-dan"])
def test_invalid_dates_do_not_create_hold(client, route, monkeypatch, changes, message):
    insert = Mock()
    monkeypatch.setattr(route, "insert_hold", insert)
    response = client.post("/api/reservations/proceed", json={**HOLD_REQUEST, **changes})
    assert response.status_code == 400
    assert response.json() == {"detail": message}
    insert.assert_not_called()


def test_hold_accepts_thirty_day_boundary(client, route, monkeypatch):
    hold = {
        **HOLD_REQUEST, "end_date": "2030-07-01",
        "reservation_id": 7, "ship_name": "Adriana",
        "expires": datetime(2030, 6, 1, 12, 15, tzinfo=timezone.utc),
    }
    insert = Mock(return_value=(hold, None))
    monkeypatch.setattr(route, "insert_hold", insert)
    response = client.post("/api/reservations/proceed", json={
        **HOLD_REQUEST, "end_date": "2030-07-01",
    })
    assert response.status_code == 201
    assert response.json()["reservation_id"] == 7
    assert response.json()["start_date"] == "2030-06-02"
    assert response.json()["end_date"] == "2030-07-01"
    insert.assert_called_once_with("test-client", 1, date(2030, 6, 2), date(2030, 7, 1), 4)


def test_phone_is_required_before_creating_hold(client, route, login_as, monkeypatch):
    login_as(telefon=None)
    insert = Mock()
    monkeypatch.setattr(route, "insert_hold", insert)
    response = client.post("/api/reservations/proceed", json=HOLD_REQUEST)
    assert response.status_code == 400
    assert response.json() == {"detail": "Upišite broj telefona."}
    insert.assert_not_called()


def test_unavailable_hold_preserves_conflict_code(client, route, monkeypatch):
    insert = Mock(return_value=(None, "unavailable"))
    monkeypatch.setattr(route, "insert_hold", insert)
    response = client.post("/api/reservations/proceed", json=HOLD_REQUEST)
    assert response.status_code == 409
    assert response.json() == {"detail": "unavailable"}
    insert.assert_called_once_with("test-client", 1, date(2030, 6, 2), date(2030, 6, 8), 4)


def test_confirmation_survives_unsent_email(client, route, monkeypatch, reservation):
    confirm = Mock(return_value=(reservation, None))
    mail = Mock(return_value=False)
    calls = Mock()
    calls.attach_mock(confirm, "confirm")
    calls.attach_mock(mail, "mail")
    monkeypatch.setattr(route, "confirm_hold", confirm)
    monkeypatch.setattr(route, "send_confirmation_email", mail)
    response = client.post("/api/reservations/confirm", json=CONFIRM_REQUEST)
    assert response.status_code == 200
    confirmed, sent = response.json()
    assert confirmed["reservation_id"] == 7
    assert confirmed["status"] == "potvrdena"
    assert confirmed["final_price"] == "1234.50"
    assert sent is False
    confirm.assert_called_once_with("test-client", 7, [2, 4], 1, date(2030, 6, 2), date(2030, 6, 8))
    mail.assert_called_once_with(reservation, "ana@example.invalid")
    assert [call[0] for call in calls.mock_calls] == ["confirm", "mail"]


def test_expired_confirmation_does_not_send_email(client, route, monkeypatch):
    confirm = Mock(return_value=(None, "expired"))
    mail = Mock()
    monkeypatch.setattr(route, "confirm_hold", confirm)
    monkeypatch.setattr(route, "send_confirmation_email", mail)
    response = client.post("/api/reservations/confirm", json=CONFIRM_REQUEST)
    assert response.status_code == 409
    assert response.json() == {"detail": "expired"}
    confirm.assert_called_once()
    mail.assert_not_called()


def test_abandon_hold_returns_empty_response(client, route, monkeypatch):
    delete = Mock(return_value=None)
    monkeypatch.setattr(route, "delete_hold", delete)
    response = client.delete("/api/reservations/7")
    assert response.status_code == 204
    assert response.content == b""
    delete.assert_called_once_with("test-client", 7)
