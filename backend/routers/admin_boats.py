from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, PositiveInt

from db import get_connection
from email_service import send_cancellation_emails
from repositories import fleet
from repositories.users import provjeri_ulogu


router = APIRouter(prefix="/api", dependencies=[Depends(provjeri_ulogu("admin"))])

@router.get("/admin/boats/{id_brod}")
def admin_boat_detail(id_brod: int):
    boat = fleet.get_boat_info(id_brod)
    if boat is None:
        raise HTTPException(status_code=404, detail="Plovilo ne postoji.")
    return boat


@router.get("/admin/boats")
def admin_boats(
    category: str | None = None,
    num_of_people: int | None = None,
    port: int | None = None,
    id_brod: int | None = None,
    naziv: str | None = None,
    status: str = "aktivan",
    max_price: float | None = None,
    min_cabins: int | None = None,
    equipment: list[int] | None = Query(None), 
    services: list[int] | None = Query(None)):

    if category is not None and category not in fleet.get_categories():
        raise HTTPException(status_code=400, detail="Nepoznata kategorija.")
    if num_of_people is not None and num_of_people < 1:
        raise HTTPException(status_code=400, detail="Kapacitet mora biti barem 1.")
    if status not in ("aktivan", "neaktivan", "svi"):
        raise HTTPException(status_code=400, detail="Status mora biti aktivan, neaktivan ili svi.")
    if naziv is not None:
        naziv = naziv.strip() or None
    if max_price is not None and max_price < 0:
        raise HTTPException(status_code=400, detail="Cijena ne smije biti negativna.")
    if min_cabins is not None and min_cabins < 0:
        raise HTTPException(status_code=400, detail="Broj kabina ne smije biti negativan.")

    return fleet.admin_search_boats(
        num_of_people=num_of_people,
        port=port,
        category=category,
        id_brod=id_brod,
        naziv=naziv,
        status=status,
        max_price=max_price,
        min_cabins=min_cabins,
        equipment=equipment,
        services=services,
    )
    
class NedostupnostZahtjev(BaseModel):
    datum_od: date
    datum_do: date
    razlog: str = Field(min_length=1, pattern=r"\S")
    potvrdjene_rezervacije: list[PositiveInt] | None = None
    
def potrebna_potvrda(pogodjene, potvrdjene):
    trenutni = {r["id_rezervacije"] for r in pogodjene}
    return bool(trenutni) and set(potvrdjene or []) != trenutni

def odgovor_potvrda(pogodjene):
    return JSONResponse(status_code=409, content=jsonable_encoder({"rezervacije": pogodjene}))

@router.post("/boats/{id_brod}/unavailability")
def evidentiraj_nedostupnost(id_brod: int, body: NedostupnostZahtjev):
    if body.datum_od > body.datum_do:
        raise HTTPException(status_code=400, detail="Početni datum ne smije biti nakon završnog.")
    if body.datum_od < date.today():
        raise HTTPException(status_code=400, detail="Nedostupnost ne smije počinjati u prošlosti.")
    razlog = body.razlog.strip()

    with get_connection() as conn:
        if not fleet.zakljucaj_brod(id_brod, conn):
            raise HTTPException(status_code=404, detail="Plovilo ne postoji.")
        if fleet.preklapa_nedostupnost(id_brod, body.datum_od, body.datum_do, conn):
            raise HTTPException(status_code=400, detail="Plovilo je u tom razdoblju već nedostupno.")

        pogodjene = fleet.pogodjene_rezervacije(id_brod, body.datum_od, body.datum_do, conn=conn)
        if potrebna_potvrda(pogodjene, body.potvrdjene_rezervacije):
            return odgovor_potvrda(pogodjene)

        otkazane = fleet.otkazi_pogodjene(pogodjene, conn)
        fleet.upisi_nedostupnost(id_brod, body.datum_od, body.datum_do, razlog, conn)

    neposlano = send_cancellation_emails(otkazane, razlog)
    return {"otkazano": len(otkazane), "neposlano": neposlano}

class StatusZahtjev(BaseModel):
    aktivan: bool
    potvrdjene_rezervacije: list[PositiveInt] | None = None
    
RAZLOG_DEAKTIVACIJE = "Plovilo je povučeno iz flote."

@router.patch("/boats/{id_brod}/status")
def promijeni_status(id_brod: int, body: StatusZahtjev):
    with get_connection() as conn:
        if not fleet.zakljucaj_brod(id_brod, conn):
            raise HTTPException(status_code=404, detail="Plovilo ne postoji.")

        if body.aktivan:
            fleet.postavi_aktivan(id_brod, True, conn)
            return {"otkazano": 0, "neposlano": []}

        pogodjene = fleet.pogodjene_rezervacije(id_brod, conn=conn)
        if potrebna_potvrda(pogodjene, body.potvrdjene_rezervacije):
            return odgovor_potvrda(pogodjene)

        otkazane = fleet.otkazi_pogodjene(pogodjene, conn)
        fleet.postavi_aktivan(id_brod, False, conn)

    neposlano = send_cancellation_emails(otkazane, RAZLOG_DEAKTIVACIJE)
    return {"otkazano": len(otkazane), "neposlano": neposlano}