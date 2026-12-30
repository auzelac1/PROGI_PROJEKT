import os
import hmac
from typing import Annotated, Literal
from urllib.parse import urlencode

from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse, RedirectResponse
from pydantic import BaseModel, Field, SecretStr, StringConstraints
from test_login_config import TEST_USER_PREFIX, test_login_enabled

from repositories.users import (
    dohvati_trenutnog_korisnika,
    get_or_create_google_user,
    get_or_create_test_user, 
    update_test_user_email,  
    stvori_token,
)

# Bez prefixa: putanje su pisane u cijelosti da rade i /auth/... i /api/me
router = APIRouter(tags=["Autentifikacija"])

class TestLoginRequest(BaseModel): 
    uloga: Literal["admin", "klijent", "voditelj", "djelatnik"]
    password: SecretStr = Field(min_length=1, max_length=1024)

class TestEmailUpdate(BaseModel): 
    email: Annotated[str, StringConstraints(
        strip_whitespace=True, max_length=254, 
        # regex magija  
        pattern=r"^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$", 
    )]

 
@router.patch("/api/auth/test-email")
def change_test_email( 
    podaci: TestEmailUpdate, 
    korisnik=Depends(dohvati_trenutnog_korisnika), 
):
    if not test_login_enabled() or not korisnik["uuid"].startswith(TEST_USER_PREFIX): 
        raise HTTPException(status_code=403, detail="Email se može mijenjati samo na testnom računu.")
    
    updated = update_test_user_email(korisnik["uuid"], podaci.email)
    if updated is None: 
        raise HTTPException(status_code=404, detail="Testni račun nije pronađen.")
    return JSONResponse(_profil(updated), headers={"Cache-Control": "no-store"})


@router.get("/api/auth/test-login")
def test_login_status(): 
    return JSONResponse( 
        {"enabled": test_login_enabled()}, headers={"Cache-Control": "no-store"}, 
    )
  

@router.post("/api/auth/test-login")
def test_login(podaci: TestLoginRequest):
    if not test_login_enabled(): 
        raise HTTPException(status_code=404, detail="Testna prijava nije dostupna.")
    
    if not hmac.compare_digest(
        podaci.password.get_secret_value().encode("utf-8"),
        os.environ["TEST_LOGIN_PASSWORD"].encode("utf-8"),
    ): 
        raise HTTPException(status_code=401, detail="Pogrešna interna lozinka.")

    korisnik = get_or_create_test_user(podaci.uloga)
    token = stvori_token({  
        "sub": korisnik["uuid"], "uloga": korisnik["uloga"], "test_login": True, 
    })
    
    return JSONResponse( 
        {"access_token": token, "token_type": "bearer"},
        headers={"Cache-Control": "no-store"},
    )

# Inicijalizacija Authlib OAuth klijenta
oauth = OAuth()
oauth.register(
    name="google",
    client_id=os.getenv("GOOGLE_CLIENT_ID"),
    client_secret=os.getenv("GOOGLE_CLIENT_SECRET"),
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)


@router.get("/api/auth/google")
@router.get("/auth/login/google")
async def google_login(request: Request):
    redirect_uri = os.getenv(
        "GOOGLE_REDIRECT_URI", str(request.url_for("google_callback"))
    )
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/auth/google/callback", name="google_callback_legacy")
@router.get("/api/auth/google/callback")
async def google_callback(request: Request):
    try:
        token = await oauth.google.authorize_access_token(request)
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"Google autentifikacija nije uspjela: {str(e)}"
        )

    user_info = token.get("userinfo")
    if not user_info:
        raise HTTPException(
            status_code=400, detail="Nema podataka o korisniku od Google-a"
        )

    korisnik = get_or_create_google_user(user_info)
    jwt_token = stvori_token(
        {
            "sub": korisnik["email"],
            "uloga": korisnik["uloga"],
            "picture": user_info.get("picture"),
        }
    )

    frontend_base = os.getenv("FRONTEND_URL", "http://localhost:5173")
    query = urlencode(
        {
            "token": jwt_token,
            "uloga": korisnik["uloga"],
            "email": korisnik["email"],
        }
    )
    return RedirectResponse(url=f"{frontend_base}/?{query}")


def _profil(trenutni_korisnik):
    return {
        "id": trenutni_korisnik["uuid"],
        "uuid": trenutni_korisnik["uuid"],
        "ime": trenutni_korisnik["ime"],
        "prezime": trenutni_korisnik["prezime"],
        "telefon": trenutni_korisnik["telefon"],
        "email": trenutni_korisnik["email"],
        "uloga": trenutni_korisnik["uloga"],
        "picture": trenutni_korisnik.get("picture"),
    }


@router.get("/auth/me")
@router.get("/api/me")
def moj_profil(trenutni_korisnik=Depends(dohvati_trenutnog_korisnika)):
    return _profil(trenutni_korisnik)
