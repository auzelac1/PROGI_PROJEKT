from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, PositiveInt
from repositories.users import provjeri_ulogu, dohvati_trenutnog_korisnika
from datetime import date, time, datetime, timedelta
from decimal import Decimal
from repositories.client_reservations import get_valid_hold, insert_hold, confirm_hold, delete_hold, get_my_reservations
from email_service import send_confirmation_email


router = APIRouter(prefix="/api/reservations", dependencies=[Depends(provjeri_ulogu("klijent"))])

ERROR_STATUS = {
    "not_found": 404,          # plovilo s tim ID-jem ne postoji
    "hold_exists": 409,        # klijent već ima valjanu blokadu
    "inactive": 409,           # plovilo povučeno iz flote
    "capacity_exceeded": 400,  # previše osoba za model
    "unavailable": 409,        # termin se preklapa
    "expired": 409,            # potvrda: blokada istekla ili je više nema
    "already_confirmed": 409,  # potvrda i odustajanje: rezervacija je već potvrđena
    "invalid_service": 400,    # potvrda: usluga ne pripada modelu plovila
}

class Hold(BaseModel): #rezervacija sa statusom "U tijeku"

    reservation_id: PositiveInt
    ship_id: PositiveInt
    ship_name: str
    start_date: date
    end_date: date
    num_of_people: PositiveInt
    expires: datetime #timestamp

class MyReservation(BaseModel): 
    reservation_id: PositiveInt
    status: str
    expires: datetime | None #za rezervacije u tijeku, inače None
    ship_id: PositiveInt
    ship_name: str
    start_date: date
    end_date: date
    port_name: str
    num_of_people: PositiveInt
    services: list[str] #popis dodatnih usluga
    pick_up_time: time
    drop_off_time: time
    final_price: Decimal | None 

class HoldRequest(BaseModel):
    ship_id: PositiveInt
    start_date: date
    end_date: date
    num_of_people: PositiveInt

class ConfirmRequest(BaseModel):
    reservation_id: PositiveInt
    services: list[PositiveInt] #ids odabranih dodatnih usluga
    ship_id: PositiveInt
    start_date: date 
    end_date: date 

#deaktivacija/unos nedostupnosti -> brišu se blokade u tijeku
#ship_id, dates služe da se provjere odgovarajuće tablice i vidi zašto je rezervacija u tijeku obrisana

@router.get("/current", response_model=Hold | None) #provjera ima li klijent druge blokade u tijeku
def has_current_hold(user=Depends(dohvati_trenutnog_korisnika)):
    return get_valid_hold(user["uuid"]) #ako nema aktivne blokade -> None!

#nakon klika na "Nastavi"
@router.post("/proceed", response_model=Hold, status_code=201) #201 - uspješno nastao novi zapis
def create_hold(hold_req: HoldRequest, user=Depends(dohvati_trenutnog_korisnika)):

    #provjere ispravnog unosa prije baze - napraviti!
    danas = date.today()
    if hold_req.start_date < danas + timedelta(days=1):
        raise HTTPException(400, "Početak može biti najranije sutra.")
    if hold_req.start_date > danas + timedelta(days=366):
        raise HTTPException(400, "Ne može se rezervirati više od godine dana unaprijed.")
    if hold_req.end_date < hold_req.start_date:
        raise HTTPException(400, "Kraj rezervacije ne može biti prije početka rezervacije.")
    if (hold_req.end_date - hold_req.start_date).days + 1 > 30:
        raise HTTPException(400, "Rezervacija može trajati najviše 30 dana.")
    if not user["telefon"]:
        raise HTTPException(400, "Upišite broj telefona.")
    
    hold, error_code = insert_hold(user["uuid"], hold_req.ship_id, hold_req.start_date, hold_req.end_date, hold_req.num_of_people)

    if error_code: #neuspjeh
        raise HTTPException(ERROR_STATUS[error_code], error_code)
    else:
        return hold


@router.post("/confirm", response_model=tuple[MyReservation, bool], status_code=200) #200 opći uspjeh
def confirm_reservation(confirm_req: ConfirmRequest, user=Depends(dohvati_trenutnog_korisnika)):

    confirmed_reservation, error_code = confirm_hold(user["uuid"], confirm_req.reservation_id, confirm_req.services, confirm_req.ship_id, confirm_req.start_date, confirm_req.end_date)

    if error_code: #neuspjeh
        raise HTTPException(ERROR_STATUS[error_code], error_code)
    else:
        #mail tek nakon potvrde (transakcija je gotova); ako ne uspije, rezervacija i dalje vrijedi
        return (confirmed_reservation, send_confirmation_email(confirmed_reservation, user["email"]))

@router.delete("/{reservation_id}", status_code=204)
def abandon_hold(reservation_id: PositiveInt, user=Depends(dohvati_trenutnog_korisnika)): #ne treba klasa jer nema tijela zahtjeva (nema novih podataka)
    error_code = delete_hold(user["uuid"], reservation_id)

    if error_code: #neuspjeh
        raise HTTPException(ERROR_STATUS[error_code], error_code)

    #nema return, ako je sve ok -> HTTP 204

@router.get("/mine", response_model=list[MyReservation], status_code=200)
def get_mine(user=Depends(dohvati_trenutnog_korisnika)):
    my_reservations = get_my_reservations(user["uuid"]) #potvrđene/otkazane/u tijeku
    return my_reservations





