from unittest.mock import Mock


def test_client_cannot_access_admin_reservations(client, login_as, monkeypatch):
    from routers import admin_reservations

    login_as("klijent")
    lookup = Mock()
    monkeypatch.setattr(admin_reservations, "get_all_reservations", lookup)
    response = client.get("/api/reservations/all")
    assert response.status_code == 403
    assert response.json()["detail"]
    lookup.assert_not_called()
