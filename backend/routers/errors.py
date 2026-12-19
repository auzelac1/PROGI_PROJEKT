# Zajednički kodovi grešaka za rute rezervacija.
# Repozitorij vraća kod (tekst), a ruta ga ovdje pretvara u HTTP status:
#   raise HTTPException(ERROR_STATUS[error_code], error_code)
# pa frontend dobiva {"detail": "<kod>"}.
# 400 = zahtjev nikad neće proći (treba promijeniti unos)
# 409 = zahtjev je ispravan, ali se sukobljava s trenutnim stanjem u bazi
ERROR_STATUS = {
    "not_found": 404,          # proceed, confirm: plovilo ne postoji; alter: rezervacija ne postoji
    "hold_exists": 409,        # proceed: klijent već ima valjanu blokadu
    "inactive": 409,           # proceed, confirm: plovilo povučeno iz flote
    "capacity_exceeded": 400,  # proceed, alter: previše osoba za model
    "unavailable": 409,        # proceed, confirm, alter: termin se preklapa
    "expired": 409,            # confirm: blokada istekla ili je više nema
    "already_confirmed": 409,  # confirm, odustajanje: rezervacija je već potvrđena
    "invalid_service": 400,    # confirm, alter: usluga ne pripada modelu plovila
    "not_editable": 409,       # alter: rezervacija nije nadolazeća potvrđena (otkazana, traje ili prošla)
}
