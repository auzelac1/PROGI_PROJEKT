from datetime import date
from unittest.mock import Mock

import pytest


@pytest.fixture
def fleet(client):
    from routers.boats import fleet
    return fleet


@pytest.fixture
def search(fleet, monkeypatch):
    search = Mock(return_value=[])
    monkeypatch.setattr(fleet, "search_boats", search)
    monkeypatch.setattr(fleet, "get_categories", Mock(return_value=["jedrilica"]))
    return search


def test_search_without_filters(client, search):
    response = client.get("/api/boats")
    assert response.status_code == 200
    assert response.json() == []
    search.assert_called_once_with(
        date_from=None, date_to=None, num_of_people=None, port=None,
        category=None, max_price=None, min_cabins=None, equipment=None, services=None,
    )


def test_search_passes_all_filters_to_repository(client, search):
    response = client.get("/api/boats", params=[
        ("date_from", "2030-06-02"), ("date_to", "2030-06-08"),
        ("num_of_people", "4"), ("port", "2"), ("category", "jedrilica"),
        ("max_price", "250.50"), ("min_cabins", "2"),
        ("equipment", "1"), ("equipment", "3"), ("services", "2"), ("services", "4"),
    ])
    assert response.status_code == 200
    search.assert_called_once_with(
        date_from=date(2030, 6, 2), date_to=date(2030, 6, 8),
        num_of_people=4, port=2, category="jedrilica", max_price=250.50,
        min_cabins=2, equipment=[1, 3], services=[2, 4],
    )


# Ukljucuje stare CT-01 (obrnuti datumi) i CT-02 (negativna cijena).
@pytest.mark.parametrize("params", [
    {"date_from": "2030-06-02"}, {"date_to": "2030-06-08"},
    {"date_from": "2030-06-08", "date_to": "2030-06-02"},
    {"date_from": "2030-05-31", "date_to": "2030-06-02"},
    {"num_of_people": 0}, {"num_of_people": -1},
    {"max_price": -1}, {"min_cabins": -1}, {"category": "nepostojeca"},
])
def test_invalid_search_is_rejected_before_repository(client, search, params):
    response = client.get("/api/boats", params=params)
    assert response.status_code == 400
    assert response.json()["detail"]
    search.assert_not_called()


@pytest.mark.parametrize("params", [
    {"date_from": "2030-06-01", "date_to": "2030-06-01"},
    {"max_price": 0}, {"min_cabins": 0}, {"num_of_people": 1},
])
def test_search_accepts_boundary_values(client, search, params):
    response = client.get("/api/boats", params=params)
    assert response.status_code == 200
    search.assert_called_once()
    for key, value in params.items():
        expected = date.fromisoformat(value) if key.startswith("date_") else value
        assert search.call_args.kwargs[key] == expected


@pytest.mark.parametrize("params", [
    {"date_from": "invalid", "date_to": "2030-06-08"},
    {"num_of_people": "four"}, {"port": "invalid"}, {"max_price": "invalid"},
    {"min_cabins": "invalid"}, {"equipment": "invalid"}, {"services": "invalid"},
])
def test_malformed_search_returns_422(client, search, params):
    assert client.get("/api/boats", params=params).status_code == 422
    search.assert_not_called()


@pytest.fixture
def boat():
    return {
        "basics": {"id_brod": 1, "naziv": "Adriana", "aktivan": True},
        "model": {"model": "Test model", "kapacitet": 6},
        "port": {"id_luka": 1, "ime_luka": "Split"},
        "equipment": [{"id_opreme": 1, "naziv": "GPS"}],
        "services": [{"id_dodatne_usluge": 1, "naziv": "Skiper", "cijena": 100}],
        "photos": [{"url_foto": "https://example.com/boat.jpg"}],
    }


def test_search_returns_repository_results(client, search, boat):
    search.return_value = [boat]
    response = client.get("/api/boats")
    assert response.status_code == 200
    assert response.json() == [boat]


def test_active_boat_detail_returns_all_sections(client, fleet, monkeypatch, boat):
    lookup = Mock(return_value=boat)
    monkeypatch.setattr(fleet, "get_boat_info", lookup)
    response = client.get("/api/boats/1")
    assert response.status_code == 200
    assert response.json() == boat
    lookup.assert_called_once_with(1)


@pytest.mark.parametrize("inactive", [False, True], ids=["missing", "inactive"])
def test_missing_or_inactive_boat_returns_404(client, fleet, monkeypatch, boat, inactive):
    boat["basics"]["aktivan"] = False
    monkeypatch.setattr(fleet, "get_boat_info", Mock(return_value=boat if inactive else None))
    response = client.get("/api/boats/1")
    assert response.status_code == 404
    assert "detail" in response.json()


def test_invalid_boat_id_returns_422(client, fleet, monkeypatch):
    lookup = Mock()
    monkeypatch.setattr(fleet, "get_boat_info", lookup)
    assert client.get("/api/boats/invalid").status_code == 422
    lookup.assert_not_called()


@pytest.mark.parametrize("path,method,rows", [
    ("categories", "get_categories", ["jedrilica"]),
    ("ports", "get_ports", [{"id_luka": 1, "ime_luka": "Split"}]),
    ("equipment", "get_equipment", [{"id_opreme": 1, "naziv": "GPS"}]),
    ("services", "get_services", [{"id_dodatne_usluge": 1, "naziv": "Skiper"}]),
])
def test_public_filter_options(client, fleet, monkeypatch, path, method, rows):
    lookup = Mock(return_value=rows)
    monkeypatch.setattr(fleet, method, lookup)
    response = client.get(f"/api/{path}")
    assert response.status_code == 200
    assert response.json() == rows
    lookup.assert_called_once_with()
