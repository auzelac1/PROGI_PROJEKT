from fastapi import APIRouter, Body, Depends, File, HTTPException, UploadFile
from db import get_connection
from repositories import photos
from repositories.users import provjeri_ulogu
from storage_service import MAX_PHOTO_BYTES, MAX_UPLOAD_BYTES, validate_photo

router = APIRouter(prefix="/api/boats", dependencies=[Depends(provjeri_ulogu("admin"))])

@router.post("/{id_brod}/photos")
def upload_photos(id_brod: int, files: list[UploadFile] = File(...)):
    if not (1 <= len(files) <= 10):
        raise HTTPException(400, "Odaberite od 1 do 10 fotografija.")
    contents = []
    total = 0
    for file in files:
        data = file.file.read(MAX_PHOTO_BYTES + 1)
        validate_photo(data)
        total += len(data)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(400, "Ukupna veličina fotografija smije biti najviše 5 MiB po zahtjevu.")
        contents.append(data)
    # Tonko: prosljedivanje conn posto su se promijenili arg funkcije
    with get_connection() as conn:
        return {"photos": photos.add_photos(conn, id_brod, contents)}

@router.patch("/{id_brod}/photos/cover")
def set_cover(id_brod: int, url_foto: str = Body(..., embed=True)):
    return {"photos": photos.set_cover_photo(id_brod, url_foto)}

@router.delete("/{id_brod}/photos")
def delete_photo(id_brod: int, url_foto: str):
    return {"photos": photos.remove_photo(id_brod, url_foto)}