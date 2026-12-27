from datetime import date
from unittest.mock import Mock

import pytest


ALTER_REQUEST = {
    "reservation_id": 7, "status": "potvrdena",
    "start_date": "2030-06-02", "end_date": "2030-06-08",
    "num_of_people": 4, "services": [2],
}


@pytest.fixture
def route(client, login_as):
    from routers import admin_reservations

    login_as("admin")
    return admin_reservations


def test_unchanged_reservation_does_not_send_email(client, route, monkeypatch, admin_reservation):
    update = Mock(return_value=(admin_reservation, False, None))
    change_mail, cancellation_mail = Mock(), Mock()
    monkeypatch.setattr(route, "update_reservation", update)
    monkeypatch.setattr(route, "send_change_email", change_mail)
    monkeypatch.setattr(route, "send_cancellation_emails", cancellation_mail)
    response = client.patch("/api/reservations/alter-reservation", json=ALTER_REQUEST)
    assert response.status_code == 200
    row, sent = response.json()
    assert row["reservation_id"] == 7
    assert sent is None
    update.assert_called_once_with(7, "potvrdena", None, date(2030, 6, 2), date(2030, 6, 8), 4, [2])
    change_mail.assert_not_called()
    cancellation_mail.assert_not_called()


def test_cancelled_reservation_sends_cancellation_email(client, route, monkeypatch, admin_reservation):
    admin_reservation["status"] = "otkazana"
    update = Mock(return_value=(admin_reservation, True, None))
    change_mail, cancellation_mail = Mock(), Mock(return_value=[])
    monkeypatch.setattr(route, "update_reservation", update)
    monkeypatch.setattr(route, "send_change_email", change_mail)
    monkeypatch.setattr(route, "send_cancellation_emails", cancellation_mail)
    response = client.patch("/api/reservations/alter-reservation", json={
        **ALTER_REQUEST, "status": "otkazana", "reason": "Servis plovila",
    })
    assert response.status_code == 200
    row, sent = response.json()
    assert row["status"] == "otkazana"
    assert sent is True
    update.assert_called_once_with(7, "otkazana", "Servis plovila", date(2030, 6, 2), date(2030, 6, 8), 4, [2])
    change_mail.assert_not_called()
    cancellation_mail.assert_called_once_with([{
        "id_rezervacije": 7, "ime": "Ana", "prezime": "Test",
        "email": "ana@example.invalid", "telefon": "+385911234567",
        "naziv": "Adriana", "datum_preuzimanja": date(2030, 6, 2),
        "datum_povratka": date(2030, 6, 8), "id_brod": 1,
    }], "Servis plovila")
