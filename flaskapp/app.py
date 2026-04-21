"""
app.py - API-only Flask backend for P6 (with authentication).
"""

from functools import wraps
from flask import Flask, request, jsonify
from flask_cors import CORS
import jwt as pyjwt
import model_main as model
import model_login

app = Flask(__name__)
app.config["SECRET_KEY"] = "techsalespro-p6-secret-7J3Xq2wLe"
model_login.set_secret(app.config["SECRET_KEY"])
model_login.ensure_users_table()

CORS(app)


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
            return fn(*args, **kwargs)
        return wrapper
    return decorator


# ---- Public data endpoints ----
@app.route("/professionals", methods=["GET"])
def professionals():
    return jsonify(model.get_professionals())


@app.route("/services", methods=["GET"])
def services():
    return jsonify(model.get_services())


# ---- Auth endpoints ----
@app.route("/register", methods=["POST"])
def register():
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
        "username": user["username"],
        "firstname": user["firstname"],
        "lastname": user["lastname"],
        "level": user["level"],
        "token": token,
    })


# ---- Protected level 2+ ----
@app.route("/professionals_add", methods=["POST"])
@access_required(2)
def professionals_add():
    name = request.form.get("name", "").strip()
    image_file = request.files.get("image_file")
    try:
        if not image_file or not image_file.filename:
            raise ValueError("Image file is required.")
        model.professionals_add(name, image_file)
        return jsonify({"ok": True, "message": "Professional added."}), 201
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/services_add_category", methods=["POST"])
@access_required(2)
def services_add_category():
    name = request.form.get("name", "").strip()
    image_file = request.files.get("image_file")
    try:
        if not image_file or not image_file.filename:
            raise ValueError("Image file is required.")
        model.services_add_category(name, image_file)
        return jsonify({"ok": True, "message": "Category added."}), 201
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


@app.route("/services_add", methods=["POST"])
@access_required(2)
def services_add():
    servicename = request.form.get("servicename", "").strip()
    categoryid = request.form.get("categoryid", "")
    try:
        model.services_add(categoryid, servicename)
        return jsonify({"ok": True, "message": "Service added."}), 201
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


# ---- Protected level 3+ ----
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


if __name__ == "__main__":
    app.run(debug=True, port=5001)
