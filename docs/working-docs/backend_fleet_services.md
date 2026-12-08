# E-pošta i fotografije flote — Tonko

## Konfiguracija

Varijable se postavljaju u `backend/.env` i na Vercelu:

- E-pošta: `SMTP_HOST`, `SMTP_PORT` (zadano `465`), `SMTP_USERNAME`, `SMTP_PASSWORD`, `EMAIL_FROM`. Koristi se samo SSL.
- Storage: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=fotografije`. Bucket mora biti javan; servisni ključ ostaje na backendu.

Sve rute zahtijevaju adminov `Authorization: Bearer <token>`.

## E-pošta

`send_cancellation_emails(reservations, reason: str)` poziva se nakon uspješnog spremanja otkaza u bazu. Prima rezervacije s poljima `id_rezervacije`, `ime`, `prezime`, `email`, `telefon`, `naziv`, `datum_preuzimanja`, `datum_povratka` i razlog koji se prikazuje u poruci. Vraća popis neposlanih kontakata; ništa se ne pohranjuje.

Ponovno slanje: `POST /api/reservations/cancellation-email`

```json
{"rezervacije": [12, 13], "razlog": "Kvar motora"}
```

Razlog je obavezan. Rezervacije moraju biti otkazane, inače ruta vraća `400`. Odgovor: `{"neposlano": [...]}`.

## Fotografije

- `POST /api/boats/{id}/photos`: multipart polje `files`; 1–10 JPG, PNG ili WebP fotografija, do 3 MiB po slici i 5 MiB ukupno.
- `DELETE /api/boats/{id}/photos?url_foto=...`: briše fotografiju; zadnja se ne može obrisati (`400`).

Odgovor obje rute: `{"photos": [...]}`.

Za novo plovilo koristiti `storage_service.upload_photo(id_brod, bytes)`, koji vraća URL. Ako spremanje u bazu ne uspije, učitane datoteke ukloniti preko `storage_service.delete_photo(id_brod, url)`.
