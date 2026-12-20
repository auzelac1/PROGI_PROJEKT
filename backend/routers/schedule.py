from fastapi import APIRouter, Depends, HTTPException
from pydantic import PositiveInt
from routers.admin_reservations import AdminReservation
from repositories.users import provjeri_ulogu
from repositories.schedule import fetch_schedule
from datetime import date, timedelta

router = APIRouter(prefix="/api/schedule", dependencies=[Depends(provjeri_ulogu("admin", "djelatnik"))])

@router.get("", response_model=list[AdminReservation])
def get_schedule(date_from: date | None=None, date_to: date | None=None, port_id: PositiveInt | None=None):

    if date_from is None:
        date_from = date.today()
    if date_to is None:
        date_to = date_from + timedelta(days=7)

    if date_from > date_to:
        raise HTTPException(400, "Datum završetka ne smije biti prije datuma početka.")

    #prikaz za max 31 dan
    if (date_to - date_from).days > 30:
        raise HTTPException(400, "Raspored se prikazuje maksimalno za 31 dan.")

    scheduled_reservations = fetch_schedule(date_from, date_to, port_id)
    return scheduled_reservations


