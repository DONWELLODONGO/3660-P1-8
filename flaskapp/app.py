"""
app.py - API-only Flask backend for P7.

Controller layer only. All route handlers are thin: parse request data,
call a model function, return JSON. Anything touching the DB lives in
model_main.py; anything touching passwords or JWT lives in model_login.py.

Routes follow REST conventions (Exercise 7.1 / P7 rubric):

  Public data           GET    /professionals
                        GET    /services

  Professionals (L2+)   POST   /professionals
                        PATCH  /professional/<id>/name
                        PUT    /professional/<id>/image_file
                        DELETE /professional/<id>

  Services (L2+)        POST   /services
                        PATCH  /service/<id>/<field>     field in {servicename, categoryid}
                        DELETE /service/<id>

  Service Cats (L2+)    POST   /services_categories
                        PATCH  /service_category/<id>/name
                        PUT    /service_category/<id>/image_file
                        DELETE /service_category/<id>

  Users                 GET    /users                (L3+)
                        POST   /users                (public = register)
                        PATCH  /user/<id>/<field>    (self OR L3+)
                        PATCH  /user/<id>/password   (self w/ oldpassword OR L3+)
                        DELETE /user/<id>            (L3+)

  Auth                  POST   /login

  Admin (L3+)           POST/GET /data_backup
                        POST/GET /data_restore
"""

from functools import wraps
from flask import Flask, request, jsonify
from flask_cors import CORS
import jwt as pyjwt
import model_main as model
import model_login
import model_email
import model_pay

app = Flask(__name__)
app.config["SECRET_KEY"] = "techsalespro-p7-secret-7J3Xq2wLe"
model_login.set_secret(app.config["SECRET_KEY"])
model_login.ensure_users_table()
model.ensure_transactions_table()

CORS(app)


# =========================================================================
# Access decorator (unchanged from P6 for simple level-only gating)
# =========================================================================

def access_required(level):
    """Restricts access to users with token level >= `level`."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth = request.headers.get("Authorization", "")
            if not auth.startswith("Bearer "):
                return "err_login_required", 401
            token = auth[7:].strip()
            if not token:
                return "err_login_required", 401
            try:
                user = model_login.read_token(token)
            except pyjwt.ExpiredSignatureError:
                return "err_login_expired", 401
            except pyjwt.InvalidTokenError:
                return "err_login_invalid", 401
            except Exception:
                return "err_login_invalid", 401
            if (user.get("level") or 0) < level:
                return "err_access_denied", 403
            # Stash decoded token for handlers that need it
            request.token_user = user
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def _current_token_user():
    """Helper for routes that need to do more than simple level checks.
    Returns decoded user dict or None."""
    return model_login.extract_token_user(request.headers.get("Authorization", ""))


# =========================================================================
# Public data (GET)
# =========================================================================

@app.route("/professionals", methods=["GET"])
def get_professionals():
    return jsonify(model.get_professionals())


@app.route("/services", methods=["GET"])
def get_services():
    return jsonify(model.get_services())


# =========================================================================
# Professionals: POST / PATCH / PUT / DELETE  (all L2+)
# =========================================================================

@app.route("/professionals", methods=["POST"])
@access_required(2)
def post_professional():
    name = request.form.get("name", "").strip()
    image_file = request.files.get("image_file")
    try:
        if not image_file or not image_file.filename:
            raise ValueError("Image file is required.")
        new_id = model.professionals_add(name, image_file)
        return jsonify({"ok": True, "id": new_id, "message": "Professional added."}), 201
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/professional/<int:id>/<field>", methods=["PATCH"])
@access_required(2)
def patch_professional(id, field):
    if field != "name":
        return jsonify({"ok": False, "message": "err_field"}), 400
    value = request.form.get("name", "")
    try:
        ok = model.update_field("professional", id, "name", value)
        if not ok:
            return jsonify({"ok": False, "message": "Professional not found."}), 404
        return jsonify({"ok": True, "message": "Professional updated."})
    except ValueError as e:
        return jsonify({"ok": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/professional/<int:id>/image_file", methods=["PUT"])
@access_required(2)
def put_professional_image(id):
    image_file = request.files.get("image_file")
    try:
        if not image_file or not image_file.filename:
            return jsonify({"ok": False, "message": "Image file is required."}), 400
        ok = model.update_image("professional", id, image_file)
        if not ok:
            return jsonify({"ok": False, "message": "Professional not found."}), 404
        return jsonify({"ok": True, "message": "Image updated."})
    except ValueError as e:
        return jsonify({"ok": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/professional/<int:id>", methods=["DELETE"])
@access_required(2)
def delete_professional(id):
    try:
        ok = model.delete_row("professional", id)
        if not ok:
            return jsonify({"ok": False, "message": "Professional not found."}), 404
        return jsonify({"ok": True, "message": "Professional deleted."})
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


# =========================================================================
# Services: POST / PATCH / DELETE  (all L2+)
# =========================================================================

@app.route("/services", methods=["POST"])
@access_required(2)
def post_service():
    servicename = request.form.get("servicename", "").strip()
    categoryid = request.form.get("categoryid", "")
    try:
        new_id = model.services_add(categoryid, servicename)
        return jsonify({"ok": True, "id": new_id, "message": "Service added."}), 201
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/service/<int:id>/<field>", methods=["PATCH"])
@access_required(2)
def patch_service(id, field):
    if field not in ("servicename", "categoryid"):
        return jsonify({"ok": False, "message": "err_field"}), 400
    value = request.form.get("value", None)
    if value is None:
        value = request.form.get(field, "")
    try:
        ok = model.update_field("service", id, field, value)
        if not ok:
            return jsonify({"ok": False, "message": "Service not found."}), 404
        return jsonify({"ok": True, "message": "Service updated."})
    except ValueError as e:
        return jsonify({"ok": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/service/<int:id>", methods=["DELETE"])
@access_required(2)
def delete_service(id):
    try:
        ok = model.delete_row("service", id)
        if not ok:
            return jsonify({"ok": False, "message": "Service not found."}), 404
        return jsonify({"ok": True, "message": "Service deleted."})
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


# =========================================================================
# Service Categories: POST / PATCH / PUT / DELETE  (all L2+)
# =========================================================================

@app.route("/services_categories", methods=["POST"])
@access_required(2)
def post_service_category():
    name = request.form.get("name", "").strip()
    image_file = request.files.get("image_file")
    try:
        if not image_file or not image_file.filename:
            raise ValueError("Image file is required.")
        new_id = model.services_add_category(name, image_file)
        return jsonify({"ok": True, "id": new_id, "message": "Category added."}), 201
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/service_category/<int:id>/<field>", methods=["PATCH"])
@access_required(2)
def patch_service_category(id, field):
    if field != "name":
        return jsonify({"ok": False, "message": "err_field"}), 400
    value = request.form.get("name", "")
    try:
        ok = model.update_field("service_category", id, "name", value)
        if not ok:
            return jsonify({"ok": False, "message": "Category not found."}), 404
        return jsonify({"ok": True, "message": "Category updated."})
    except ValueError as e:
        return jsonify({"ok": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/service_category/<int:id>/image_file", methods=["PUT"])
@access_required(2)
def put_service_category_image(id):
    image_file = request.files.get("image_file")
    try:
        if not image_file or not image_file.filename:
            return jsonify({"ok": False, "message": "Image file is required."}), 400
        ok = model.update_image("service_category", id, image_file)
        if not ok:
            return jsonify({"ok": False, "message": "Category not found."}), 404
        return jsonify({"ok": True, "message": "Image updated."})
    except ValueError as e:
        return jsonify({"ok": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/service_category/<int:id>", methods=["DELETE"])
@access_required(2)
def delete_service_category(id):
    try:
        ok = model.delete_row("service_category", id)
        if not ok:
            return jsonify({"ok": False, "message": "Category not found."}), 404
        return jsonify({"ok": True, "message": "Category deleted."})
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


# =========================================================================
# Users
# =========================================================================

@app.route("/users", methods=["GET"])
@access_required(2)
def get_users():
    """Per P8: level 2 gets names only, level 3+ gets full info."""
    if (request.token_user.get("level") or 0) >= 3:
        return jsonify(model_login.get_users())
    return jsonify(model.get_users_namesonly())


@app.route("/users", methods=["POST"])
def post_user():
    """Public registration (rename of /register)."""
    firstname = request.form.get("firstname", "").strip()
    lastname = request.form.get("lastname", "").strip()
    username = request.form.get("username", "").strip()
    password = request.form.get("password", "")
    if not (firstname and lastname and username and password):
        return "err_missing"
    try:
        model_login.users_add(firstname, lastname, username, 1, password)
        return "ok"
    except Exception:
        return "err_db"


@app.route("/user/<int:id>/password", methods=["PATCH"])
def patch_user_password(id):
    """Update password.

    - Any user can change OWN password (token id matches) if they provide
      a matching `oldpassword`.
    - Level 3+ user can change ANY user's password without providing oldpassword.
    """
    token_user = _current_token_user()
    if not token_user:
        return jsonify({"ok": False, "message": "err_login_required"}), 401

    newpassword = request.form.get("newpassword", "")
    if not newpassword:
        return jsonify({"ok": False, "message": "err_value"}), 400

    is_self = model_login.check_user_id(token_user, id)
    is_admin = model_login.check_level(token_user, 3)

    if is_admin:
        # Admin can change anyone's password without oldpassword
        try:
            ok = model_login.update_user_password(id, newpassword)
            if not ok:
                return jsonify({"ok": False, "message": "User not found."}), 404
            return jsonify({"ok": True, "message": "Password updated."})
        except Exception as e:
            return jsonify({"ok": False, "message": str(e)}), 400

    if not is_self:
        return jsonify({"ok": False, "message": "err_access_denied"}), 403

    # Self-change: oldpassword must match
    oldpassword = request.form.get("oldpassword", "")
    if not model_login.verify_password_for_id(id, oldpassword):
        return jsonify({"ok": False, "message": "err_oldpassword"}), 400

    try:
        ok = model_login.update_user_password(id, newpassword)
        if not ok:
            return jsonify({"ok": False, "message": "User not found."}), 404
        return jsonify({"ok": True, "message": "Password updated."})
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/user/<int:id>/<field>", methods=["PATCH"])
def patch_user_field(id, field):
    """Update user firstname / lastname / username / level.

    - firstname/lastname/username: self OR L3+
    - level: L3+ only
    """
    # firstname/lastname/username/level only
    if field not in ("firstname", "lastname", "username", "level"):
        return jsonify({"ok": False, "message": "err_field"}), 400

    token_user = _current_token_user()
    if not token_user:
        return jsonify({"ok": False, "message": "err_login_required"}), 401

    is_self = model_login.check_user_id(token_user, id)
    is_admin = model_login.check_level(token_user, 3)

    if field == "level":
        if not is_admin:
            return jsonify({"ok": False, "message": "err_access_denied"}), 403
    else:
        if not (is_self or is_admin):
            return jsonify({"ok": False, "message": "err_access_denied"}), 403

    value = request.form.get("value", None)
    if value is None:
        value = request.form.get(field, "")

    try:
        ok = model_login.update_user_field(id, field, value)
        if not ok:
            return jsonify({"ok": False, "message": "User not found."}), 404

        # If user updated OWN first/last/username, tell the client the new
        # token info so it can refresh localStorage. (Token itself still valid
        # until expiry; front end will refresh the display name from response.)
        resp = {"ok": True, "message": "User updated."}
        if is_self and field in ("firstname", "lastname", "username"):
            resp["self"] = True
            resp["field"] = field
            resp["value"] = value
        return jsonify(resp)
    except ValueError as e:
        msg = str(e)
        status = 400
        if msg == "err_taken":
            status = 409
        return jsonify({"ok": False, "message": msg}), status
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/user/<int:id>", methods=["DELETE"])
@access_required(3)
def delete_user_route(id):
    try:
        ok = model_login.delete_user(id)
        if not ok:
            return jsonify({"ok": False, "message": "User not found."}), 404
        return jsonify({"ok": True, "message": "User deleted."})
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


# =========================================================================
# Auth (login stays; register is now POST /users)
# =========================================================================

@app.route("/login", methods=["POST"])
def login():
    username = request.form.get("username", "").strip()
    password = request.form.get("password", "")
    if not (username and password):
        return "err_missing"
    user = model_login.check_login(username, password)
    if not user:
        return "err_login_failed"
    token = model_login.create_token(user)
    return jsonify({
        "ok": True,
        "id": user["id"],
        "username": user["username"],
        "firstname": user["firstname"],
        "lastname": user["lastname"],
        "level": user["level"],
        "token": token,
    })


# =========================================================================
# Admin (L3+)
# =========================================================================

@app.route("/data_backup", methods=["POST", "GET"])
@access_required(3)
def data_backup():
    ok, msg = model.data_backup()
    status = 200 if ok else 500
    return jsonify({"ok": ok, "message": msg}), status


@app.route("/data_restore", methods=["POST", "GET"])
@access_required(3)
def data_restore():
    ok, msg = model.data_restore()
    status = 200 if ok else 500
    return jsonify({"ok": ok, "message": msg}), status


# =========================================================================
# P8: Contact form email
# =========================================================================

@app.route("/contact", methods=["POST"])
def post_contact():
    subject = (request.form.get("subject") or "").strip()
    message = (request.form.get("message") or "").strip()
    if not subject or not message:
        return jsonify({"ok": False, "message": "err_missing"}), 400
    if len(subject) > 200:
        return jsonify({"ok": False, "message": "err_subject_too_long"}), 400
    if len(message) > 5000:
        return jsonify({"ok": False, "message": "err_message_too_long"}), 400

    ok = model_email.contact_email(subject, message)
    if ok:
        return jsonify({"ok": True, "message": "Message sent."})
    return jsonify({"ok": False, "message": "err_email"}), 500


# =========================================================================
# P8: Billing (balance + transactions)
# =========================================================================

@app.route("/balance/user/<int:id>", methods=["GET"])
def get_balance(id):
    """L1+ can see own balance; L2+ can see any user's balance."""
    token_user = _current_token_user()
    if not token_user:
        return jsonify({"ok": False, "message": "err_login_required"}), 401
    if not (model_login.check_user_id_or_level(token_user, id, 2)):
        return jsonify({"ok": False, "message": "err_access_denied"}), 403

    balance = model.get_balance(id)
    return jsonify({"ok": True, "userid": id, "balance": balance})


@app.route("/transactions/user/<int:id>", methods=["GET"])
def get_transactions(id):
    """L1+ can see own transactions; L2+ can see any user's."""
    token_user = _current_token_user()
    if not token_user:
        return jsonify({"ok": False, "message": "err_login_required"}), 401
    if not (model_login.check_user_id_or_level(token_user, id, 2)):
        return jsonify({"ok": False, "message": "err_access_denied"}), 403

    limitstart = request.args.get("limitstart", 0)
    data = model.get_transactions(id, limitstart)
    return jsonify({"ok": True, **data})


@app.route("/transactions/user/<int:id>", methods=["POST"])
@access_required(2)
def post_transaction(id):
    """Level 2+ only: add a transaction to a user's account."""
    ttype = (request.form.get("ttype") or "").strip()
    amount_raw = request.form.get("amount", "")
    memo = request.form.get("memo", "") or ""
    paymenttype = request.form.get("paymenttype", "") or ""
    paymentnumber = request.form.get("paymentnumber", "") or ""

    if not ttype or amount_raw == "":
        return jsonify({"ok": False, "message": "err_missing"}), 400

    try:
        new_id = model.transactions_add(
            userid=id,
            ttype=ttype,
            amount=amount_raw,
            memo=memo,
            paymenttype=paymenttype,
            paymentnumber=paymentnumber,
        )
        return jsonify({"ok": True, "id": new_id, "message": "Transaction added."}), 201
    except ValueError as e:
        return jsonify({"ok": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


# =========================================================================
# P8: Payments via Fakepay
# =========================================================================

@app.route("/order/<int:userid>", methods=["POST"])
def post_order(userid):
    """L1+: create a Fakepay order. User match required unless level 2+."""
    token_user = _current_token_user()
    if not token_user:
        return jsonify({"ok": False, "message": "err_login_required"}), 401
    if not model_login.check_user_id_or_level(token_user, userid, 2):
        return jsonify({"ok": False, "message": "err_access_denied"}), 403

    amount_raw = request.form.get("amount", "")
    try:
        amount = float(amount_raw)
        if amount <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"ok": False, "message": "err_amount"}), 400

    order_id = model_pay.pay_order(amount)
    if not order_id:
        return jsonify({"ok": False, "message": "err_order"}), 502
    return jsonify({"ok": True, "order_id": order_id, "amount": amount})


@app.route("/capture/<int:userid>/<orderid>", methods=["POST"])
def post_capture(userid, orderid):
    """L1+: capture a Fakepay order. User match required unless L2+."""
    token_user = _current_token_user()
    if not token_user:
        return jsonify({"ok": False, "message": "err_login_required"}), 401
    if not model_login.check_user_id_or_level(token_user, userid, 2):
        return jsonify({"ok": False, "message": "err_access_denied"}), 403

    amount_raw = request.form.get("amount", "")
    try:
        amount = float(amount_raw)
        if amount <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"ok": False, "message": "err_amount"}), 400

    cardinfo = {
        "name": request.form.get("name", ""),
        "number": request.form.get("number", ""),
        "expiry": request.form.get("expiry", ""),
        "security_code": request.form.get("security_code") or request.form.get("securitycode", ""),
        "postal_code": request.form.get("postal_code") or request.form.get("postalcode", ""),
    }

    result = model_pay.pay_capture(userid, amount, cardinfo, orderid)
    status = 200 if result.get("ok") else 400
    return jsonify(result), status


if __name__ == "__main__":
    app.run(debug=True, port=5001)
