from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, PositiveInt
from email_service import send_cancellation_emails
from repositories.admin_reservations import get_cancelled_reservations
from repositories.users import provjeri_ulogu

router = APIRouter(prefix="/api/reservations", dependencies=[Depends(provjeri_ulogu("admin"))])

class CancellationEmailRequest(BaseModel):
    rezervacije: list[PositiveInt] = Field(min_length=1, max_length=100)
    razlog: str = Field(min_length=1, pattern=r"\S")


@router.post("/cancellation-email")
def retry_cancellation_email(body: CancellationEmailRequest):
    ids = list(dict.fromkeys(body.rezervacije))
    reservations = get_cancelled_reservations(ids)
    if {row["id_rezervacije"] for row in reservations} != set(ids):
        raise HTTPException(400, "Sve rezervacije moraju postojati i imati status otkazana.")
    return {"neposlano": send_cancellation_emails(reservations, body.razlog)}

