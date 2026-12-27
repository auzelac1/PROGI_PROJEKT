from unittest.mock import Mock

def test_users_without_login_returns_401(client, monkeypatch):
    from routers import users

    fetch_users = Mock()
    monkeypatch.setattr(users, "dohvati_sve_korisnike", fetch_users)
    response = client.get("/api/users")
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    fetch_users.assert_not_called()


def test_client_cannot_change_another_profile(client, login_as, monkeypatch):
    from routers import users

    login_as("klijent")
    update = Mock()
    monkeypatch.setattr(users, "alter_user", update)
    assert client.patch("/api/users/other-user", json={"ime": "Novo"}).status_code == 403
    update.assert_not_called()


def test_client_can_change_own_profile_but_not_role(client, login_as, monkeypatch):
    from routers import users

    user = login_as()
    updated = {**user, "ime": "Novo", "prezime": "Prezime", "telefon": "123"}
    update = Mock(return_value=updated)
    monkeypatch.setattr(users, "alter_user", update)
    response = client.patch("/api/users/test-client", json={
        "ime": "Novo", "prezime": "Prezime", "telefon": "123", "uloga": "admin",
    })
    assert response.status_code == 200
    assert response.json()["uloga"] == "klijent"
    assert response.json()["ime"] == "Novo"
    update.assert_called_once_with(uuid="test-client", telefon="123", ime="Novo", prezime="Prezime", uloga=None)
