"""
app.py - API-only Flask backend for P5.

No templates. No render_template. All responses are either JSON or
plain-text messages. CORS enabled so React frontend (different port/host)
can call these endpoints.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import model

app = Flask(__name__)
CORS(app)  # Allow cross-origin requests from React dev server / deployed front-end


# ---- Data endpoints ----

@app.route("/professionals", methods=["GET"])
def professionals():
    return jsonify(model.get_professionals())


@app.route("/services", methods=["GET"])
def services():
    return jsonify(model.get_services())


# ---- Mutation endpoints ----

@app.route("/professionals_add", methods=["POST"])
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
def services_add():
    servicename = request.form.get("servicename", "").strip()
    categoryid = request.form.get("categoryid", "")
    try:
        model.services_add(categoryid, servicename)
        return jsonify({"ok": True, "message": "Service added."}), 201
    except Exception as e:
        return jsonify({"ok": False, "message": str(e)}), 400


# ---- Admin endpoints ----

@app.route("/data_backup", methods=["POST", "GET"])
def data_backup():
    ok, msg = model.data_backup()
    status = 200 if ok else 500
    return jsonify({"ok": ok, "message": msg}), status


@app.route("/data_restore", methods=["POST", "GET"])
def data_restore():
    ok, msg = model.data_restore()
    status = 200 if ok else 500
    return jsonify({"ok": ok, "message": msg}), status


if __name__ == "__main__":
    # Flask backend runs on 5001. React dev server will run on 5173 (Vite default).
    app.run(debug=True, port=5001)
