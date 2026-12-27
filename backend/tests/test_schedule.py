from unittest.mock import Mock


def test_schedule_rejects_more_than_thirty_one_days(client, login_as, monkeypatch):
    from routers import schedule

    login_as("djelatnik")
    lookup = Mock()
    monkeypatch.setattr(schedule, "fetch_schedule", lookup)
    response = client.get("/api/schedule", params={
        "date_from": "2030-06-01", "date_to": "2030-07-02",
    })
    assert response.status_code == 400
    assert response.json()["detail"]
    lookup.assert_not_called()
