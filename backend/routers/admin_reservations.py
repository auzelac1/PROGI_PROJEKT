from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, PositiveInt
from email_service import send_cancellation_emails, send_change_email
from repositories.admin_reservations import get_cancelled_reservations, update_reservation, get_all_reservations
from repositories.users import provjeri_ulogu
from datetime import date, time, timedelta
from typing import Literal
from decimal import Decimal
from routers.errors import ERROR_STATUS

router = APIRouter(prefix="/api/reservations", dependencies=[Depends(provjeri_ulogu("admin"))])

class CancellationEmailRequest(BaseModel):
    rezervacije: list[PositiveInt] = Field(min_length=1, max_length=100)
    razlog: str = Field(min_length=1, pattern=r"\S")

#klasa sadrži promijenje atribute, a nepromijenjene samo "prepiše"
#frontend šalje sva navedena polja neovisno o izmjeni
class AlterReservationRequest(BaseModel):
    reservation_id: PositiveInt
    status: Literal["potvrdena", "otkazana"]
    reason: str | None = None #status = "otkazana" mora ići s reason != None
    start_date: date 
    end_date: date 
    num_of_people: PositiveInt
    services: list[PositiveInt]  #ids usluga

#editable: nadolazeće POTVRĐENE rezervacije
#non-editable: potvrđene rezervacije koje su prošle ili trenutno traju te otkazane rezervacije
#editable se ne prikazuje direktno na frontendu, ali odlučuje hoće li se prikazati gumb za uređivanje
class AdminReservation(BaseModel): 
    reservation_id: PositiveInt
    client_firstname: str | None
    client_lastname: str | None
    client_tel_num: str | None
    client_email: str 
    status: str
    editable: bool
    ship_id: PositiveInt
    ship_name: str
    start_date: date
    end_date: date
    port_name: str
    num_of_people: PositiveInt
    services: list[tuple[PositiveInt, str]] #[...(id_usluge, ime_usluge)...]
    pick_up_time: time
    drop_off_time: time
    final_price: Decimal 

@router.post("/cancellation-email")
def retry_cancellation_email(body: CancellationEmailRequest):
    ids = list(dict.fromkeys(body.rezervacije))
    reservations = get_cancelled_reservations(ids)
    if {row["id_rezervacije"] for row in reservations} != set(ids):
        raise HTTPException(400, "Sve rezervacije moraju postojati i imati status otkazana.")
    return {"neposlano": send_cancellation_emails(reservations, body.razlog)}

#biram prijenos argumenata preko tijela umjesto preko rute jer prenosim više info odjednom
@router.patch("/alter-reservation", response_model=tuple[AdminReservation, bool | None])
def alter_reservation(alter_res_req: AlterReservationRequest):

    #provjera upita prije baze
    if alter_res_req.status == 'otkazana' and (alter_res_req.reason is None or alter_res_req.reason.strip() == ""):
        raise HTTPException(400, "Upišite razlog otkazivanja.")
    if alter_res_req.status == 'potvrdena':
        danas = date.today()
        if alter_res_req.start_date < danas + timedelta(days=1):
            raise HTTPException(400, "Početak može biti najranije sutra.")
        if alter_res_req.start_date > danas + timedelta(days=366):
            raise HTTPException(400, "Ne može se rezervirati više od godine dana unaprijed.")
        if alter_res_req.end_date < alter_res_req.start_date:
            raise HTTPException(400, "Kraj rezervacije ne može biti prije početka rezervacije.")
        if (alter_res_req.end_date - alter_res_req.start_date).days + 1 > 30:
            raise HTTPException(400, "Rezervacija može trajati najviše 30 dana.")

    altered_reservation, changed, error_code = update_reservation(alter_res_req.reservation_id, 
                                        alter_res_req.status, alter_res_req.reason,
                                        alter_res_req.start_date, alter_res_req.end_date, 
                                        alter_res_req.num_of_people, alter_res_req.services)
    if error_code:
        raise HTTPException(ERROR_STATUS[error_code], error_code)
    else:
        if changed: #promjena u rezervaciji
            if altered_reservation["status"] == "otkazana":

                cancelled = {
                    "id_rezervacije": altered_reservation["reservation_id"],
                    "ime": altered_reservation["client_firstname"],
                    "prezime": altered_reservation["client_lastname"],
                    "email": altered_reservation["client_email"],
                    "telefon": altered_reservation["client_tel_num"],
                    "naziv": altered_reservation["ship_name"],
                    "datum_preuzimanja": altered_reservation["start_date"],
                    "datum_povratka": altered_reservation["end_date"],
                    "id_brod": altered_reservation["ship_id"],
                }

                unsent = send_cancellation_emails([cancelled], alter_res_req.reason)

            elif altered_reservation["status"] == "potvrdena":

                unsent = send_change_email(altered_reservation) #drugačiji potpis fje nego send_cancellation_email

            if len(unsent): 
                mail_sent = False
            else:
                mail_sent = True
                            
            return (altered_reservation, mail_sent)
  
        else:
            return (altered_reservation, None) #nema promjene -> nema maila

#search: ime, prezime, email
@router.get("/all", response_model=list[AdminReservation])
def get_reservations(status: Literal["potvrdena", "otkazana"] | None=None, date_from: date | None=None, 
                    date_to: date | None=None, search: str | None=None):
    
    #provjera upita prije baze - napravi
    if date_from is not None and date_to is not None and date_to < date_from:
        raise HTTPException(400, "Kraj razdoblja ne smije biti prije početka.")

    if search is not None:
        search = search.strip() or None

    return get_all_reservations(status, date_from, date_to, search)


