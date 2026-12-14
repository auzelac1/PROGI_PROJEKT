from datetime import date, timedelta

import json


from storage_service import MAX_PHOTO_BYTES, MAX_UPLOAD_BYTES, validate_photo

from repositories import fleet

from datetime import time

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
)
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, model_validator
from repositories.users import provjeri_ulogu


class ModelServiceItem(BaseModel):
    id_dodatne_usluge: int | None = None
    naziv: str | None = Field(default=None, min_length=1, max_length=150)
    cijena: float = Field(..., ge=0)

    @model_validator(mode="after")
    def id_ili_naziv(self):
        if self.id_dodatne_usluge is None:
            if not (self.naziv and self.naziv.strip()):
                raise ValueError("Usluga mora imati id ili naziv.")
        return self


class ModelEquipmentItem(BaseModel):
    id_opreme: int | None = None
    naziv: str | None = Field(default=None, min_length=1, max_length=150)

    @model_validator(mode="after")
    def id_ili_naziv(self):
        if self.id_opreme is None:
            if not (self.naziv and self.naziv.strip()):
                raise ValueError("Oprema mora imati id ili naziv.")
        return self

class BoatModelCreate(BaseModel): #TODO: Provjera pravila
    kategorija: str
    tip: str | None = None
    proizvodjac: str
    model: str
    kapacitet: int = Field(gt=0)
    broj_kabina: int = Field(default=0, ge=0)
    broj_lezajeva: int = Field(default=0, ge=0)
    equipment: list[ModelEquipmentItem] = Field(default_factory=list)
    services: list[ModelServiceItem] = Field(default_factory=list)

class BoatPatchUpdate(BaseModel):
    naziv: str | None = Field(default=None, min_length=1, max_length=150)
    cijena_dan: float | None = Field(default=None, ge=0)
    godina_proizvodnje: int | None = Field(default=None, ge=1900, le=2100)
    id_luka: int | None = None
    id_model: int | None = None
    vrijeme_preuzimanja: time | None = None
    vrijeme_povratka: time | None = None

class BoatCreatePayload(BaseModel): #TODO: Provjera pravila
    naziv: str = Field(min_length=1, max_length=150)
    cijena_dan: float = Field(ge=0)
    godina_proizvodnje: int = Field(ge=1900, le=2100)
    id_luka: int
    id_model: int | None = None
    new_model: BoatModelCreate | None = None
    vrijeme_preuzimanja: time
    vrijeme_povratka: time 
    aktivan: bool = True

class NewBoatModel(BaseModel):
    kategorija: str = Field(min_length=1)
    tip: str | None = Field(default=None, max_length=150)
    proizvodjac: str = Field(min_length=1, max_length=150)
    model: str = Field(min_length=1, max_length=150)
    kapacitet: int = Field(ge=1)
    broj_kabina: int = Field(default=0, ge=0)
    equipment: list[ModelEquipmentItem] = Field(default_factory=list)
    services: list[ModelServiceItem] = Field(default_factory=list)


class BoatCreatePayload(BaseModel):
    naziv: str = Field(min_length=1, max_length=150)
    cijena_dan: float = Field(ge=0)
    godina_proizvodnje: int = Field(ge=1900, le=2100)
    id_luka: int
    id_model: int | None = None
    new_model: NewBoatModel | None = None
    vrijeme_preuzimanja: time | None = None
    vrijeme_povratka: time | None = None
    aktivan: bool = True

    @model_validator(mode="after")
    def model_ili_novi_model(self):
        if self.id_model is None and self.new_model is None:
            raise ValueError("Potrebno je poslati id_model ili new_model.")
        return self

ADMIN = [Depends(provjeri_ulogu("admin"))]

router = APIRouter(prefix="/api")

@router.get("/boats/{id_brod}")
def boat_detail(id_brod: int):
    boat = fleet.get_boat_info(id_brod)
    if boat is None or not boat["basics"]["aktivan"]:
        raise HTTPException(status_code=404, detail="Plovilo ne postoji.")
    return boat


@router.get("/boats")
def search_boats_endpoint(
    date_from: date | None = None,
    date_to: date | None = None,
    num_of_people: int | None = None,
    port: int | None = None,
    category: str | None = None,
    max_price: float | None = None,
    min_cabins: int | None = None,
    equipment: list[int] | None = Query(None), 
    services: list[int] | None = Query(None),):
    if (date_from is None) != (date_to is None):
        raise HTTPException(status_code=400, detail="Potrebna su oba datuma.")
    if date_from is not None and (date_from > date_to or date_from < date.today()):
        raise HTTPException(status_code=400, detail="Početni datum ne smije biti u prošlosti ni nakon završnog.")
    if category is not None and category not in fleet.get_categories():
        raise HTTPException(status_code=400, detail="Nepoznata kategorija.")
    if num_of_people is not None and num_of_people < 1:
        raise HTTPException(status_code=400, detail="Broj osoba mora biti barem 1.")
    if max_price is not None and max_price < 0:
        raise HTTPException(status_code=400, detail="Cijena ne smije biti negativna.")
    if min_cabins is not None and min_cabins < 0:
        raise HTTPException(status_code=400, detail="Broj kabina ne smije biti negativan.")

    return fleet.search_boats(
        date_from=date_from,
        date_to=date_to,
        num_of_people=num_of_people,
        port=port,
        category=category,
        max_price=max_price,
        min_cabins=min_cabins,
        equipment=equipment,
        services=services,
    )

    


@router.get("/boats/{id_brod}/busy")
def boat_busy_dates(id_brod: int, date_from: date | None = None, date_to: date | None = None):
    if date_from is None:
        date_from = date.today()
    if date_to is None:
        date_to = date_from + timedelta(days=365)
    if date_from > date_to:
        raise HTTPException(status_code=400, detail="Početni datum mora biti prije završnog.")
    return fleet.get_boat_busy_dates(id_brod, date_from, date_to)


@router.get("/categories")
def categories():
    return fleet.get_categories()


@router.get("/ports")
def ports():
    return fleet.get_ports()


@router.get("/equipment")
def equipment():
    return fleet.get_equipment()


@router.get("/services")
def services():
    return fleet.get_services()


@router.get("/models", dependencies=ADMIN)
def list_models():
    return fleet.get_models()


@router.put("/models/{id_model}/services", dependencies=ADMIN)
def replace_model_services(
    id_model: int,
    payload: list[ModelServiceItem],
):
    items = [s.model_dump() for s in payload]
    result = fleet.update_model_services(id_model, items)

    if result is None:
        raise HTTPException(status_code=404, detail="Model ne postoji.")
    if isinstance(result, dict) and result.get("error") == "los_zahtjev":
        raise HTTPException(status_code=400, detail=result["detail"])

    return result


@router.put("/models/{id_model}/equipment", dependencies=ADMIN)
def replace_model_equipment(
    id_model: int,
    payload: list[ModelEquipmentItem],
):
    items = [e.model_dump() for e in payload]
    result = fleet.update_model_equipment(id_model, items)

    if result is None:
        raise HTTPException(status_code=404, detail="Model ne postoji.")
    if isinstance(result, dict) and result.get("error") == "los_zahtjev":
        raise HTTPException(status_code=400, detail=result["detail"])

    return result


@router.patch("/boats/{id_brod}", dependencies=ADMIN)
def patch_boat(id_brod: int, payload: BoatPatchUpdate):
    updates = payload.model_dump(exclude_unset=True)
    result = fleet.update_boat_admin(id_brod, updates)

    if result.get("error") == "nije_pronadjeno":
        raise HTTPException(status_code=404, detail="Plovilo ne postoji.")
    if result.get("error") == "los_zahtjev":
        raise HTTPException(status_code=400, detail=result["detail"])
    
    if result.get("error") == "sukob":
        return JSONResponse(
            status_code=409,
            content=jsonable_encoder({
                "rezervacije": result["reservations"],
            }),
        )

    return result["boat"]


@router.post("/boats", dependencies=ADMIN)
def create_boat_endpoint(
    payload: str = Form(...),
    files: list[UploadFile] = File(default=[]),
):
    try:
        raw_data = json.loads(payload)
        parsed = BoatCreatePayload(**raw_data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Neispravni podaci: {exc}")

    if not files:
        raise HTTPException(
            status_code=400,
            detail="Potrebna je barem jedna fotografija plovila.",
        )

    photo_contents: list[bytes] = []
    if len(files) > 10:
        raise HTTPException(status_code=400, detail="Najviše 10 fotografija je dozvoljeno.")
    total = 0
    for file in files:
        data = file.file.read(MAX_PHOTO_BYTES + 1)
        validate_photo(data)
        total += len(data)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=400,
                detail="Ukupna veličina fotografija smije biti najviše 5 MiB po zahtjevu.",
            )
        photo_contents.append(data)

    result = fleet.create_boat_admin(parsed.model_dump(), photo_contents=photo_contents)
    if result.get("error") == "los_zahtjev":
        raise HTTPException(status_code=400, detail=result["detail"])

    return {"id_brod": result["boat"]["basics"]["id_brod"]}