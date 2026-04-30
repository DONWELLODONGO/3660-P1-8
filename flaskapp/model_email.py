"""
model_email.py - Email sending via the webhost's SMTP server.

Based on Exercise 8.1. Uses `smtplib` with localhost on the webhost
(no auth needed). Renders the outgoing email body from a Jinja template
in templates/contact_email.html.

NOTE: This module only works when deployed on the webhost. Localhost
has no SMTP daemon on port 25, so contact_email() will return False
in dev mode.
"""

import os
import smtplib
from email.message import EmailMessage
from flask import render_template


# ============================================================================
# Change this to control where contact-form emails go.
# The instructor will modify this variable to test your code.
# Please ensure this is ONLY YOUR OWN email address (no unsolicited email).
# ============================================================================
CONTACT_EMAIL = "donwellodongo@gmail.com"


def contact_email(subject, message):
    """Send an HTML-formatted contact email.

    subject   : string, the subject line of the email
    message   : string, the body (plain text, will be embedded in HTML template)

    Returns True on success, False on failure.
    """
    username = os.environ.get("USER", "webhost")
    email_from = f"{username}@host71.registrar-servers.com"

    email_body = render_template(
        "contact_email.html",
        subject=subject,
        message=message,
    )

    msg = EmailMessage()
    msg.set_content(email_body, subtype="html")
    msg["Subject"] = subject or "New Contact Message"
    msg["From"] = email_from
    msg["To"] = CONTACT_EMAIL

    try:
        s = smtplib.SMTP("localhost")
        s.send_message(msg)
        s.quit()
        return True
    except Exception as e:
        # Log but don't crash -- contact form should fail gracefully.
        print(f"[model_email] Failed to send email: {e}")
        return False
