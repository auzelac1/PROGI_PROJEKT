import os
import smtplib
import ssl
from email.message import EmailMessage

def failed_contact(reservation):
    fields = ("id_rezervacije", "ime", "prezime", "email", "telefon")
    return {field: reservation.get(field) for field in fields}

def send_cancellation_emails(reservations, reason: str):
    # pozvati tek nakon uspjesnog commita otkaza rezervacija
    # SMTP nema skupno slanje s pojedinacnim rezultatom pa koristimo jednu vezu, ali zasebnu poruku po rezervaciji
    # Klijenti ne vide tuđe adrese
    
    reservations = list(reservations)
    if not reservations:
        return []

    host = os.getenv("SMTP_HOST")
    username = os.getenv("SMTP_USERNAME")
    password = os.getenv("SMTP_PASSWORD")
    sender = os.getenv("EMAIL_FROM")
    if not all((host, username, password, sender)):
        return [failed_contact(row) for row in reservations]

    failed = []
    processed = 0
    try:
        port = int(os.getenv("SMTP_PORT") or "465")
        context = ssl.create_default_context()
        connection = smtplib.SMTP_SSL(host, port, timeout=10, context=context)

        with connection as smtp:
            smtp.login(username, password)

            for reservation in reservations:
                try:
                    message = EmailMessage()
                    message["From"] = sender
                    message["To"] = reservation["email"]
                    message["Subject"] = f"Otkaz rezervacije #{reservation['id_rezervacije']}"
                    message.set_content(
                        f"Poštovani {reservation.get('ime') or ''},\n\n"
                        f"Vaša rezervacija #{reservation['id_rezervacije']} za plovilo "
                        f"{reservation.get('naziv') or ''}, od {reservation['datum_preuzimanja']} "
                        f"do {reservation['datum_povratka']}, otkazana je.\n\n"
                        f"Razlog otkazivanja: {reason}\n\n"
                        "Za dodatne informacije obratite se našoj poslovnici.\n"
                    )
                    if smtp.send_message(message):
                        failed.append(failed_contact(reservation))
                except (smtplib.SMTPException, OSError, ValueError):
                    failed.append(failed_contact(reservation))
                processed += 1
    except (smtplib.SMTPException, OSError, ValueError):
        # spajanje, prijava ili zatvaranje veze mogu pasti i nakon slanja dijela poruka
        # vec prihvacene poruke ne nudimo ponovno za slanje
        failed.extend(failed_contact(row) for row in reservations[processed:])
    return failed