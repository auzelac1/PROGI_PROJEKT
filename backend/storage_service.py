import os
import warnings
from io import BytesIO
from urllib.parse import quote
from uuid import uuid4

import httpx
from fastapi import HTTPException
from PIL import Image, UnidentifiedImageError

# vercel limit na 4.5MiB
MAX_PHOTO_BYTES = 3 * 1024 * 1024
MAX_UPLOAD_BYTES = 4 * 1024 * 1024
FORMATS = {"JPEG": ("jpg", "image/jpeg"), "PNG": ("png", "image/png"), "WEBP": ("webp", "image/webp")}

def validate_photo(data: bytes):
    if not data or len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(400, "Fotografija mora imati sadržaj i smije biti velika najviše 4 MiB.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(data)) as image:
                if image.format not in FORMATS or (image.width * image.height > 25_000_000):
                    raise HTTPException(400, "Dopuštene su JPG, PNG i WebP slike do 25 milijuna piksela.")
                photo_format = FORMATS[image.format]
                image.verify()
        return photo_format
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise HTTPException(400, "Datoteka nije ispravna JPG, PNG ili WebP fotografija.") from None

def storage_config():
    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    bucket = os.getenv("SUPABASE_STORAGE_BUCKET", "")
    if not url.startswith("https://") or not key or not bucket:
        raise HTTPException(503, "Pohrana fotografija nije konfigurirana.")
    return url, bucket, {"Authorization": f"Bearer {key}", "apikey": key}

def upload_photo(id_brod: int, data: bytes) -> str:
    """Vraća javni URL. Pozivatelj sprema URL u vlastitoj transakciji."""
    extension, content_type = validate_photo(data)
    url, bucket, headers = storage_config()
    path = f"{id_brod}/{uuid4().hex}.{extension}"
    object_url = f"{url}/storage/v1/object/{quote(bucket, safe='')}/{path}"
    try:
        with httpx.Client(timeout=20) as client:
            response = client.post(object_url, content=data, headers={
                **headers, "Content-Type": content_type, "x-upsert": "false",
            })
            response.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(502, "Učitavanje fotografije trenutačno nije moguće.") from None
    return f"{url}/storage/v1/object/public/{quote(bucket, safe='')}/{path}"

def delete_photo(id_brod: int, photo_url: str):
    url, bucket, headers = storage_config()
    # Stari testni podaci imaju vanjske URL-ove. Njih brišemo samo iz baze.
    if not photo_url.startswith(f"{url}/storage/v1/object/public/"):
        return
    prefix = f"{url}/storage/v1/object/public/{quote(bucket, safe='')}/{id_brod}/"
    if not photo_url.startswith(prefix):
        raise HTTPException(400, "Fotografija ne pripada pohrani ovog plovila.")
    filename = photo_url[len(prefix):]
    if not filename or any(char in filename for char in ("/", "\\", "%", "?", "#")) or filename in (".", ".."):
        raise HTTPException(400, "Neispravna putanja fotografije.")
    try:
        with httpx.Client(timeout=20) as client:
            response = client.request("DELETE", f"{url}/storage/v1/object/{quote(bucket, safe='')}",
                                      headers=headers, json={"prefixes": [f"{id_brod}/{filename}"]})
            response.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(502, "Brisanje fotografije trenutačno nije moguće.") from None
