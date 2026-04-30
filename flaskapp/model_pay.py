"""
model_pay.py - Fakepay payment API integration.

Base URL: https://cs3660.xyz/fakepay
Workflow (from the Fakepay docs):
    1. Authenticate (basic auth, grant_type=client_credentials) -> access_token
    2. Post order (JSON body with purchase_units.amount) -> order id
    3. Post capture (JSON body with card info) -> success/failure

Tokens last 9 hours; we cache to disk to avoid re-authenticating on every
request.

Credentials: Your Fakepay username/password are your cPanel username/password.
Provide them via environment variables FAKEPAY_USER / FAKEPAY_PASSWORD so
they don't get committed.
"""

import os
import json
import time
import datetime
import httpx

import model_main

FAKEPAY_BASE = "https://cs3660.xyz/fakepay"

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
_TOKEN_FILE = os.path.join(_THIS_DIR, "dat", ".fakepay_token.json")

# Buffer of 60 seconds -- refresh token if it's within 1 minute of expiry.
_REFRESH_BUFFER_SECONDS = 60


def _creds():
    """Load Fakepay credentials from environment."""
    user = os.environ.get("FAKEPAY_USER", "")
    pw = os.environ.get("FAKEPAY_PASSWORD", "")
    return user, pw


def _load_cached_token():
    """Return (token, exp_epoch) from cache file, or (None, 0) if missing/bad."""
    try:
        with open(_TOKEN_FILE) as f:
            data = json.load(f)
        token = data.get("access_token")
        exp = float(data.get("exp_epoch", 0))
        if token and exp > time.time() + _REFRESH_BUFFER_SECONDS:
            return token, exp
    except Exception:
        pass
    return None, 0


def _save_cached_token(token, exp_epoch):
    try:
        os.makedirs(os.path.dirname(_TOKEN_FILE), exist_ok=True)
        with open(_TOKEN_FILE, "w") as f:
            json.dump({"access_token": token, "exp_epoch": exp_epoch}, f)
        # tighten perms so the token isn't world-readable
        try:
            os.chmod(_TOKEN_FILE, 0o600)
        except Exception:
            pass
    except Exception as e:
        print(f"[model_pay] Warning: could not cache token: {e}")


def fakepay_token():
    """Return a valid Fakepay bearer token, using the cache when possible.

    If there's no valid cached token, sends a new auth request and caches
    the result. Raises an exception (bubbles up from httpx) on hard failure.
    """
    cached, _ = _load_cached_token()
    if cached:
        return cached

    user, pw = _creds()
    if not user or not pw:
        raise RuntimeError(
            "Fakepay credentials missing. Set FAKEPAY_USER and "
            "FAKEPAY_PASSWORD environment variables."
        )

    url = f"{FAKEPAY_BASE}/oauth2/token"
    with httpx.Client(timeout=20.0) as client:
        resp = client.post(
            url,
            auth=(user, pw),
            data={"grant_type": "client_credentials"},
            headers={"Accept": "application/json"},
        )
        resp.raise_for_status()
        data = resp.json()

    token = data["access_token"]
    # Fakepay returns expires_in in seconds (32400 = 9 hours)
    expires_in = int(data.get("expires_in", 32400))
    exp_epoch = time.time() + expires_in
    _save_cached_token(token, exp_epoch)
    return token


def pay_order(amount):
    """Create a Fakepay order for `amount` (USD).

    Returns the order id string on success, False on failure.
    """
    try:
        token = fakepay_token()
    except Exception as e:
        print(f"[model_pay] pay_order token error: {e}")
        return False

    try:
        formatted_amount = f"{float(amount):.2f}"
    except (TypeError, ValueError):
        return False

    url = f"{FAKEPAY_BASE}/checkout/orders"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    body = {
        "purchase_units": [
            {
                "amount": {
                    "currency_code": "USD",
                    "value": formatted_amount,
                }
            }
        ]
    }

    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(url, headers=headers, json=body)
            # If token was rejected (401), invalidate cache and retry once.
            if resp.status_code == 401:
                try:
                    os.remove(_TOKEN_FILE)
                except Exception:
                    pass
                token = fakepay_token()
                headers["Authorization"] = f"Bearer {token}"
                resp = client.post(url, headers=headers, json=body)

            if resp.status_code // 100 != 2:
                print(f"[model_pay] pay_order failed: {resp.status_code} {resp.text}")
                return False

            data = resp.json()
            return data.get("id", False)
    except Exception as e:
        print(f"[model_pay] pay_order exception: {e}")
        return False


def pay_capture(userid, amount, cardinfo, order_id):
    """Capture a Fakepay order.

    userid    : int, the user whose balance this payment is credited to
    amount    : number (dollars)
    cardinfo  : dict with keys: name, number, expiry (YYYY-MM),
                security_code / securitycode, postal_code / postalcode
    order_id  : the id returned from pay_order()

    On success, ALSO writes a 'payment' transaction into the DB (negative
    amount = credit to the user).

    Returns a dict with at least:
      { "ok": True, "status": "COMPLETED", "last_digits": ..., "brand": ... }
    or on failure:
      { "ok": False, "issue": "<machine code>", "description": "<human text>" }
    """
    if not order_id:
        return {"ok": False, "issue": "MISSING_ORDER", "description": "Order id is required."}

    try:
        token = fakepay_token()
    except Exception as e:
        return {"ok": False, "issue": "AUTH_FAILURE", "description": str(e)}

    try:
        formatted_amount = f"{float(amount):.2f}"
    except (TypeError, ValueError):
        return {"ok": False, "issue": "INVALID_AMOUNT", "description": "Amount is invalid."}

    # Normalize incoming card field names (front-end may send either style)
    name = cardinfo.get("name", "").strip()
    number = str(cardinfo.get("number", "")).replace(" ", "").replace("-", "")
    expiry = cardinfo.get("expiry", "").strip()
    security = (
        cardinfo.get("security_code")
        or cardinfo.get("securitycode")
        or ""
    )
    postal = (
        cardinfo.get("postal_code")
        or cardinfo.get("postalcode")
        or ""
    )

    url = f"{FAKEPAY_BASE}/checkout/orders/{order_id}"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    body = {
        "intent": "CAPTURE",
        "purchase_units": [
            {
                "amount": {
                    "currency_code": "USD",
                    "value": formatted_amount,
                }
            }
        ],
        "payment_source": {
            "card": {
                "name": name,
                "number": number,
                "expiry": expiry,
                "security_code": str(security),
                "billing_address": {
                    "postal_code": str(postal),
                    "country_code": "US",
                },
            }
        },
    }

    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(url, headers=headers, json=body)
            if resp.status_code == 401:
                try:
                    os.remove(_TOKEN_FILE)
                except Exception:
                    pass
                token = fakepay_token()
                headers["Authorization"] = f"Bearer {token}"
                resp = client.post(url, headers=headers, json=body)

            try:
                data = resp.json()
            except Exception:
                return {"ok": False, "issue": "BAD_RESPONSE", "description": resp.text[:200]}
    except Exception as e:
        return {"ok": False, "issue": "NETWORK_ERROR", "description": str(e)}

    # Success path: status == COMPLETED
    if resp.status_code // 100 == 2 and data.get("status") == "COMPLETED":
        source = data.get("payment_source", {}).get("card", {}) or {}
        brand = source.get("brand", "")
        last_digits = source.get("last_digits", "")

        # Record the payment in our own DB. Payments are stored as NEGATIVE
        # amounts so they subtract from the balance.
        memo = f"Fakepay capture {data.get('id', order_id)}"
        try:
            model_main.transactions_add(
                userid=userid,
                ttype="payment",
                amount=-abs(float(amount)),
                memo=memo,
                paymenttype=brand or "CARD",
                paymentnumber=f"xxxx-{last_digits}" if last_digits else "",
            )
        except Exception as e:
            print(f"[model_pay] capture succeeded but transaction insert failed: {e}")

        return {
            "ok": True,
            "status": data.get("status"),
            "brand": brand,
            "last_digits": last_digits,
            "order_id": data.get("id", order_id),
        }

    # Failure path: Fakepay returns a details list
    details = data.get("details") or []
    issue = details[0].get("issue") if details else data.get("name", "UNKNOWN")
    desc = (
        (details[0].get("description") if details else None)
        or data.get("message")
        or "Payment rejected."
    )
    return {"ok": False, "issue": issue, "description": desc}
