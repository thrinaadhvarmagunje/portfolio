"""Admin notification dispatchers (Email via SMTP, Phone SMS/WhatsApp via Twilio, Push via ntfy)."""

import base64
from email.message import EmailMessage
import html
import logging
import smtplib
import urllib.parse
import urllib.request

from backend.config import (
    ADMIN_NOTIFY_EMAIL,
    ADMIN_NOTIFY_PHONE,
    NTFY_TOPIC,
    SMTP_FROM_EMAIL,
    SMTP_HOST,
    SMTP_PASSWORD,
    SMTP_PORT,
    SMTP_USER,
    TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN,
    TWILIO_FROM_NUMBER,
)
from backend.database import SessionLocal
from backend.models import ContactMessage

logger = logging.getLogger(__name__)


def is_email_configured() -> bool:
    """Return True when SMTP credentials and target email are set."""
    return bool(SMTP_HOST and SMTP_USER and SMTP_PASSWORD and ADMIN_NOTIFY_EMAIL)


def is_sms_configured() -> bool:
    """Return True when Twilio credentials and target phone number are set."""
    return bool(
        TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_FROM_NUMBER and ADMIN_NOTIFY_PHONE
    )


def is_push_configured() -> bool:
    """Return True when an ntfy push topic is configured."""
    return bool(NTFY_TOPIC)


def get_notification_channel_status() -> dict[str, object]:
    """Return non-secret notification channel status for the Admin Inbox UI."""
    return {
        "email_configured": is_email_configured(),
        "email_target": ADMIN_NOTIFY_EMAIL if ADMIN_NOTIFY_EMAIL else None,
        "sms_configured": is_sms_configured(),
        "phone_target": ADMIN_NOTIFY_PHONE if ADMIN_NOTIFY_PHONE else None,
        "push_configured": is_push_configured(),
        "push_topic": NTFY_TOPIC if NTFY_TOPIC else None,
    }


def send_email_notification(name: str, sender_email: str, phone: str, message: str) -> None:
    """Send an HTML + plain-text alert email to the admin via SMTP."""
    msg = EmailMessage()
    msg["Subject"] = f"New Portfolio Message from {name}"
    msg["From"] = SMTP_FROM_EMAIL or SMTP_USER
    msg["To"] = ADMIN_NOTIFY_EMAIL
    msg["Reply-To"] = sender_email

    plain_body = (
        f"New inquiry received on your Portfolio:\n\n"
        f"Name: {name}\n"
        f"Email: {sender_email}\n"
        f"Phone: {phone}\n\n"
        f"Message:\n{message}\n"
    )
    safe_name = html.escape(name)
    safe_email = html.escape(sender_email)
    safe_phone = html.escape(phone)
    safe_message = html.escape(message).replace("\n", "<br>")

    html_body = f"""
    <div style="font-family:Inter,Arial,sans-serif;background:#0a101d;color:#f8fafc;padding:24px;border-radius:12px;">
      <h2 style="color:#34d399;margin-top:0;">New Portfolio Inquiry</h2>
      <p><strong>Name:</strong> {safe_name}</p>
      <p><strong>Email:</strong> <a href="mailto:{safe_email}" style="color:#38bdf8;">{safe_email}</a></p>
      <p><strong>Phone:</strong> {safe_phone}</p>
      <div style="margin-top:16px;padding:14px;background:#101827;border-left:3px solid #10b981;border-radius:6px;">
        {safe_message}
      </div>
    </div>
    """
    msg.set_content(plain_body)
    msg.add_alternative(html_body, subtype="html")

    if SMTP_PORT == 465:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=15) as server:
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.send_message(msg)
    else:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.send_message(msg)


def send_twilio_notification(name: str, sender_email: str, phone: str, message: str) -> None:
    """Send an SMS or WhatsApp alert to the admin phone number using Twilio REST API."""
    to_number = ADMIN_NOTIFY_PHONE
    if TWILIO_FROM_NUMBER.startswith("whatsapp:") and not to_number.startswith("whatsapp:"):
        to_number = f"whatsapp:{to_number}"

    body_text = (
        f"Portfolio Alert from {name}\n"
        f"Phone: {phone}\n"
        f"Email: {sender_email}\n"
        f"Msg: {message[:320]}"
    )

    payload = urllib.parse.urlencode(
        {
            "From": TWILIO_FROM_NUMBER,
            "To": to_number,
            "Body": body_text,
        }
    ).encode("utf-8")

    auth_raw = f"{TWILIO_ACCOUNT_SID}:{TWILIO_AUTH_TOKEN}".encode("utf-8")
    auth_header = base64.b64encode(auth_raw).decode("ascii")
    url = f"https://api.twilio.com/2010-04-01/Accounts/{TWILIO_ACCOUNT_SID}/Messages.json"

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Authorization": f"Basic {auth_header}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        if resp.status >= 400:
            raise RuntimeError(f"Twilio returned HTTP {resp.status}")


def send_ntfy_notification(name: str, sender_email: str, phone: str, message: str) -> None:
    """Send a push notification to the admin's phone/desktop via ntfy.sh."""
    url = f"https://ntfy.sh/{urllib.parse.quote(NTFY_TOPIC)}"
    body_text = f"From: {name} ({phone} | {sender_email})\n\n{message}".encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body_text,
        headers={
            "Title": f"New Portfolio Message from {name}",
            "Priority": "high",
            "Tags": "envelope,sparkles",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        if resp.status >= 400:
            raise RuntimeError(f"ntfy returned HTTP {resp.status}")


def dispatch_contact_alerts(name: str, sender_email: str, phone: str, message: str) -> str:
    """Send notifications across all configured channels and return summary status."""
    sent: list[str] = []
    errors: list[str] = []

    if is_email_configured():
        try:
            send_email_notification(name, sender_email, phone, message)
            sent.append("email")
        except Exception as exc:
            logger.exception("Email notification failed")
            errors.append(f"email error: {exc}")

    if is_sms_configured():
        try:
            send_twilio_notification(name, sender_email, phone, message)
            sent.append("sms")
        except Exception as exc:
            logger.exception("Twilio SMS/WhatsApp notification failed")
            errors.append(f"sms error: {exc}")

    if is_push_configured():
        try:
            send_ntfy_notification(name, sender_email, phone, message)
            sent.append("push")
        except Exception as exc:
            logger.exception("ntfy push notification failed")
            errors.append(f"push error: {exc}")

    if sent and not errors:
        return f"sent: {', '.join(sent)}"
    if sent and errors:
        return f"partial ({', '.join(sent)}); {'; '.join(errors)}"[:250]
    if errors:
        return f"failed: {'; '.join(errors)}"[:250]
    return "saved_in_inbox (configure SMTP / Twilio / ntfy to alert mail or phone)"


def notify_admin_of_contact(message_id: int) -> None:
    """Background task: dispatch notifications for a persisted ContactMessage."""
    db = SessionLocal()
    try:
        msg = db.get(ContactMessage, message_id)
        if not msg:
            return
        status_text = dispatch_contact_alerts(msg.name, msg.email, msg.phone, msg.message)
        msg.notification_status = status_text
        db.commit()
    finally:
        db.close()
