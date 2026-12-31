import os
import smtplib
import ssl
from email.message import EmailMessage
from string import Template
from html import escape
from pathlib import Path
from repositories.photos import get_cover_photo

def insert_recommended(reservation):
    ships = [] #Potrebno napisati funkciju koja pronalazi do 3 broda koja se mogu preporučiti za pojedinu rezervaciju i sprema ih u ships
    if (len(ships) == 0):
        return "" 
    ship_card_width = {1: 100, 2: 50, 3: 33.33}
    ship_cards = ""
    for ship in ships:

        basics = ship.get("basics", {})
        model = ship.get("model", {})
        photos = ship.get("photos", [])
        port = ship.get("port", {})

        id_brod = basics.get('id_brod', '')
        slika = escape(str(photos[0].get('url_foto', '')), quote=True)
        luka = escape(port.get('ime_luka', ''))
        tip = escape(model.get('tip', ''))
        osobe = model.get('kapacitet', 0)
        kabine = model.get('broj_kabina', 0)
        godina = basics.get('godina_proizvodnje', '')
        cijena = basics.get('cijena_dan', '')
        naziv = escape(basics.get('naziv', ''))

        ship_cards += f"""
        <td class="ship-column" width="{ship_card_width[len(ships)]}%" valign="top" style="padding:7px;">

        <table role="presentation" width="100%" class="ship-card"
            style="border:1px solid #DCE5EA;
            border-radius:12px;
            background:#ffffff;
            overflow:hidden;
            border-collapse:separate;">

            <tr>
            <td style="padding:0;">

                <a href="https://progiprojekt.vercel.app/plovila/{id_brod}"
                target="_blank"
                style="display:block;
                text-decoration:none;
                color:#1B2733;">

                <!-- SLIKA -->
                <img
                    src="{slika}"
                    alt="{naziv}"
                    width="100%"
                    style="display:block;width:100%;height:auto;border:0;outline:none;text-decoration:none;aspect-ratio:4/3;object-fit:cover;">

                <!-- SADRŽAJ KARTICE -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                    <td style="padding:16px;
                    font-family:Arial,Helvetica,sans-serif;">

                        <p style="font-size:13px;color:#5c6c7e;margin:0;">
                        {tip}, {luka}
                        </p>

                        <h3 style="font-size:21px;color:#0E3A5C;margin:8px 0;">
                        {naziv}
                        </h3>

                        <p style="font-size:13px;color:#4a5a68;line-height:1.8;margin:0;">
                        {osobe} osoba &nbsp;   &nbsp; {kabine} kabine &nbsp;   &nbsp; {godina}.
                        </p>

                        <p style="margin:15px 0 0;">
                        <strong style="font-size:20px;color:#0E3A5C;">
                            {cijena},00 &nbsp;€
                        </strong>
                        <span style="font-size:13px;color:#5c6c7e;">
                            po danu
                        </span>
                        </p>

                    </td>
                    </tr>
                </table>

                </a>

            </td>
            </tr>
        </table>

        </td>

        """
    
    return f"""
    <tr>
    <td class="section-alt mobile-padding"
        bgcolor="#F2F6F8"
        style="padding:55px 40px;">

    <h2 style="font-family:Arial,Helvetica,sans-serif;
    font-size:26px;font-weight:bold;color:#0E3A5C;
    margin:0 0 8px;">
    Preporučena plovila
    </h2>

    <p style="font-family:Arial,Helvetica,sans-serif;
    font-size:15px;line-height:1.6;color:#4a5a68;
    margin:0 0 25px;">
    Plovila koja bi mogla odgovarati Vašim željama i planiranom terminu.
    </p>

    <table role="presentation" width="100%">
    <tr>

    {ship_cards}

    </tr>
    </table>

    </td>
    </tr>
    """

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
                    template_path = Path(__file__).with_name("cancellationTemplate.html")
                    template = Template(template_path.read_text(encoding="utf-8"))
                    od = reservation['datum_preuzimanja'].strftime("%d.%m.%Y.")
                    do = reservation['datum_povratka'].strftime("%d.%m.%Y.")

                    html_template = template.safe_substitute(
                        ime=escape(reservation.get('ime') or ''),
                        rezervacija=reservation['id_rezervacije'],
                        plovilo=escape(reservation.get('naziv') or ''),
                        od=od,
                        do=do,
                        razlog=escape(reason),
                        fotografija_plovila=_reservation_photo_html({
                            "ship_id": reservation.get("id_brod"),
                            "ship_name": reservation.get("naziv") or "",
                        }),
                        preporucena_plovila=insert_recommended(reservation)
                    )

                    message = EmailMessage()
                    message["From"] = sender
                    message["To"] = reservation["email"]
                    message["Subject"] = f"Otkaz rezervacije #{reservation['id_rezervacije']}"
                    message.set_content(
                        f"Poštovani {reservation.get('ime') or ''},\n\n"
                        f"Vaša rezervacija #{reservation['id_rezervacije']} za plovilo "
                        f"{reservation.get('naziv') or ''}, od {od} "
                        f"do {do}, otkazana je.\n\n"
                        f"Razlog otkazivanja: {reason}\n\n"
                        "Za dodatne informacije obratite se našoj poslovnici.\n"
                    )
                    message.add_alternative(html_template, subtype="html")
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


def _reservation_photo_html(reservation):
    # uz mail se salje cover slika za taj brod, tj ako postoji
    try:
        photo_url = get_cover_photo(reservation["ship_id"])
        if not photo_url:
            return ""
        return (
            '<p style="margin:20px 0;">'
            f'<img src="{escape(photo_url, quote=True)}" '
            f'alt="{escape(reservation["ship_name"], quote=True)}" width="700" '
            'style="display:block;width:100%;max-width:700px;height:auto;border:0;border-radius:12px;">'
            '</p>'
        )
    except Exception:
        return ""


def _send_reservation_email(reservation, email, subject, title, introduction) -> bool:
    # potvrda i izmjena koriste isti prikaz podataka i isti način slanja,
    # uvedena polja subject, title, introduction za cisci prikaz
    # rezervacija je vec spremljena. greska maila ne smije ponistiti potvrdu.
    accepted = False
    try:
        host = os.getenv("SMTP_HOST")
        username = os.getenv("SMTP_USERNAME")
        password = os.getenv("SMTP_PASSWORD")
        sender = os.getenv("EMAIL_FROM")
        if not all((host, username, password, sender, email)):
            return False
        port = int(os.getenv("SMTP_PORT") or "465")

        services = ", ".join(reservation["services"]) or "Bez dodatnih usluga"
        values = {
            "naslov": title,
            "uvod": introduction,
            "rezervacija": str(reservation["reservation_id"]),
            "plovilo": reservation["ship_name"],
            "luka": reservation["port_name"],
            "preuzimanje": reservation["start_date"].strftime("%d.%m.%Y.")
                + " u " + reservation["pick_up_time"].strftime("%H:%M"),
            "povratak": reservation["end_date"].strftime("%d.%m.%Y.")
                + " u " + reservation["drop_off_time"].strftime("%H:%M"),
            "broj_osoba": str(reservation["num_of_people"]),
            "usluge": services,
            "cijena": format(reservation["final_price"], ".2f").replace(".", ",") + " EUR",
        }
        template_path = Path(__file__).with_name("confirmationTemplate.html")
        template = Template(template_path.read_text(encoding="utf-8"))
        html_values = {key: escape(value) for key, value in values.items()}
        html_values["fotografija_plovila"] = _reservation_photo_html(reservation)
        html = template.substitute(html_values)

        message = EmailMessage()
        message["From"] = sender
        message["To"] = email
        message["Subject"] = f"{subject} #{values['rezervacija']}"
        message.set_content(
            f"Poštovana/Poštovani,\n\n{introduction}\n\n"
            f"Broj rezervacije: {values['rezervacija']}\n"
            f"Plovilo: {values['plovilo']}\n"
            f"Matična luka: {values['luka']}\n"
            f"Preuzimanje: {values['preuzimanje']}\n"
            f"Povratak: {values['povratak']}\n"
            f"Broj osoba: {values['broj_osoba']}\n"
            f"Dodatne usluge: {values['usluge']}\n"
            f"Ukupan iznos: {values['cijena']}\n\n"
            "Svoje rezervacije možete pregledati na:\n"
            "https://progiprojekt.vercel.app/my-reservations\n\n"
            "Srdačan pozdrav,\nNatalia Charter\n"
        )
        message.add_alternative(html, subtype="html")

        context = ssl.create_default_context()
        with smtplib.SMTP_SSL(host, port, timeout=10, context=context) as smtp:
            smtp.login(username, password)
            accepted = not smtp.send_message(message)
    except Exception:
        # jedan primatelj: prazan rezultat znaci prihvat greska zatvaranja
        # veze nakon prihvata ne znaci da poruku treba ponovno poslati (O-15).
        return accepted
    return accepted


def send_confirmation_email(reservation, email) -> bool:
    return _send_reservation_email(
        reservation,
        email,
        subject="Potvrda rezervacije",
        title="Vaša rezervacija je potvrđena",
        introduction="Hvala Vam na povjerenju. Vaša rezervacija uspješno je potvrđena.",
    )

def send_change_email(reservation):
    contact = {
        "id_rezervacije": reservation.get("reservation_id"),
        "ime": reservation.get("client_firstname"),
        "prezime": reservation.get("client_lastname"),
        "email": reservation.get("client_email"),
        "telefon": reservation.get("client_tel_num"),
    }

    try:
        # AdminReservation ima parove [id, naziv] a predloazk treba nazive
        email_reservation = dict(reservation)
        email_reservation["services"] = [name for service_id, name in reservation["services"]]
        sent = _send_reservation_email(
            email_reservation,
            reservation["client_email"],
            subject="Izmjena rezervacije",
            title="Vaša rezervacija je izmijenjena",
            introduction=f"Došlo je do izmjene u Vašoj rezervaciji br. {reservation['reservation_id']}. "
                "Ovo su novi podaci:",
        )
    except Exception:
        # ni priprema podataka za mail ne smije srusit spremljenu izmjenu
        return [contact]

    return [] if sent else [contact]
