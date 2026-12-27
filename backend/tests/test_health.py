from unittest.mock import MagicMock, Mock

import psycopg


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_database_health_without_configuration(client):
    response = client.get("/api/health/db")
    assert response.status_code == 503
    assert "detail" in response.json()


def test_database_health_when_connected(client, app_module, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://test.invalid/test")
    connect = MagicMock()
    connection = connect.return_value.__enter__.return_value
    connection.execute.return_value.fetchone.return_value = (1,)
    monkeypatch.setattr(app_module.psycopg, "connect", connect)
    response = client.get("/api/health/db")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}
    connection.execute.assert_called_once_with("SELECT 1")
    connection.execute.return_value.fetchone.assert_called_once_with()
    connect.assert_called_once()
    connect.return_value.__exit__.assert_called_once()


def test_database_failure_returns_503_without_connection_details(client, app_module, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://test.invalid/test")
    connect = Mock(side_effect=psycopg.OperationalError("private connection details"))
    monkeypatch.setattr(app_module.psycopg, "connect", connect)
    response = client.get("/api/health/db")
    assert response.status_code == 503
    assert "detail" in response.json()
    assert "private connection details" not in response.text
    connect.assert_called_once()
