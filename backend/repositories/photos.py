from fastapi import HTTPException
from db import get_connection
import storage_service

def lock_boat(conn, id_brod):
    #upload i brisanje zakljucavaju isti zapis i ako nema fotografija
    boat = conn.execute("SELECT id_brod FROM brod WHERE id_brod = %s FOR UPDATE", (id_brod,)).fetchone()
    if boat is None:
        raise HTTPException(404, "Plovilo ne postoji.")

def get_photos(conn, id_brod):
    return conn.execute("SELECT url_foto, redoslijed FROM fotografija WHERE id_brod = %s ORDER BY redoslijed", (id_brod,)).fetchall()

def get_cover_photo(id_brod):
    with get_connection() as conn:
        photo = conn.execute(
            "SELECT url_foto FROM fotografija WHERE id_brod = %s ORDER BY redoslijed LIMIT 1",
            (id_brod,),
        ).fetchone()
    return photo["url_foto"] if photo else None

def add_photos(conn, id_brod, files):
    uploaded = []
    try:
        #with get_connection() as conn: #javlja grešku kad se otvara nova konekcija
        lock_boat(conn, id_brod)
        existing = get_photos(conn, id_brod)
        position = max((photo["redoslijed"] for photo in existing), default=0)
        for data in files:
            photo_url = storage_service.upload_photo(id_brod, data)
            uploaded.append(photo_url)
            position += 1
            conn.execute("INSERT INTO fotografija (id_brod, url_foto, redoslijed) VALUES (%s, %s, %s)",
                            (id_brod, photo_url, position))
        return get_photos(conn, id_brod)
    except Exception:
        # baza ponistava cijeli zahtjev, uklanjamo vec ucitane datoteke.
        for photo_url in uploaded:
            try:
                storage_service.delete_photo(id_brod, photo_url)
            except Exception:
                pass
        raise

def set_cover_photo(id_brod, photo_url):
    with get_connection() as conn:
        lock_boat(conn, id_brod)
        photos = get_photos(conn, id_brod)
        odabrana = next((photo for photo in photos if photo["url_foto"] == photo_url), None)
        if odabrana is None:
            raise HTTPException(404, "Fotografija ne pripada ovom plovilu.")
        prva = photos[0]
        # vec je ista
        if prva["url_foto"] == photo_url:
            return photos

        # zamijeni se tadasnja cover slika s novo izabranom
        azuriraj = "UPDATE fotografija SET redoslijed = %s WHERE id_brod = %s AND url_foto = %s"
        conn.execute(azuriraj, (-1, id_brod, photo_url))
        conn.execute(azuriraj, (odabrana["redoslijed"], id_brod, prva["url_foto"]))
        conn.execute(azuriraj, (prva["redoslijed"], id_brod, photo_url))
        return get_photos(conn, id_brod)

def remove_photo(id_brod, photo_url):
    with get_connection() as conn:
        lock_boat(conn, id_brod)
        photos = get_photos(conn, id_brod)
        if photo_url not in {photo["url_foto"] for photo in photos}:
            raise HTTPException(404, "Url ne odgovara za ovu sliku.")
        if len(photos) == 1:
            raise HTTPException(400, "Treba ostati barem jedna fotografija")
        conn.execute("DELETE FROM fotografija WHERE id_brod = %s AND url_foto = %s", (id_brod, photo_url))
        # ako storage odbije brisanje onda izlazak iz with ponistava brisanje iz baze
        storage_service.delete_photo(id_brod, photo_url)
        result = get_photos(conn, id_brod)
    return result