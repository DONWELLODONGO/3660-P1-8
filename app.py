"""
app.py - Flask controller for TechSales Pro (MVC Controller).

P4 additions:
  - GET  /professionals_add   -> form + list
  - POST /professionals_add   -> calls model.professionals_add()
  - GET  /services_add        -> forms + list
  - POST /services_add        -> calls model.services_add()
  - POST /services_add_category -> calls model.services_add_category()
"""

from flask import Flask, render_template, redirect, url_for, request
import model

app = Flask(__name__)


# ---- Inject nav links into every template ----
@app.context_processor
def inject_nav():
    return {"navlinks": model.get_navlinks()}


# ---- Public routes ----

@app.route("/")
def root():
    return redirect(url_for("home"))


@app.route("/home")
def home():
    return render_template("home.html")


@app.route("/professionals")
def professionals():
    return render_template(
        "professionals.html",
        professionals=model.get_professionals(),
    )


@app.route("/services")
def services():
    return render_template(
        "services.html",
        service_rows=model.get_services(),
    )


@app.route("/contact", methods=["GET", "POST"])
def contact():
    submitted = request.method == "POST"
    return render_template("contact.html", submitted=submitted)


# ---- Admin routes (NOT in nav) ----

@app.route("/admin")
def admin():
    return render_template("admin.html", message=None, success=None)


@app.route("/data_backup")
def data_backup():
    ok, msg = model.data_backup()
    return render_template("admin.html", message=msg, success=ok)


@app.route("/data_restore")
def data_restore():
    ok, msg = model.data_restore()
    return render_template("admin.html", message=msg, success=ok)


# ---- Add Professional (P4) ----

@app.route("/professionals_add", methods=["GET", "POST"])
def professionals_add():
    error = None
    sticky_name = ""

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        image_file = request.files.get("image_file")
        sticky_name = name

        # Back-end validation mirrors front-end (required + accepted types)
        if not name:
            error = "Name is required."
        elif not image_file or not image_file.filename:
            error = "Image file is required."
        else:
            ext = image_file.filename.rsplit(".", 1)[-1].lower() if "." in image_file.filename else ""
            if ext not in {"png", "gif", "jpg", "jpeg"}:
                error = "Image must be png, gif, jpg, or jpeg."
            else:
                try:
                    model.professionals_add(name, image_file)
                    # Success: no message, clear sticky
                    return redirect(url_for("professionals_add"))
                except Exception as e:
                    error = str(e)

    return render_template(
        "professionals_add.html",
        professionals=model.get_professionals(),
        error=error,
        sticky_name=sticky_name,
    )


# ---- Add Services / Categories (P4) ----

@app.route("/services_add", methods=["GET", "POST"])
def services_add():
    """GET renders the services_add page. POST adds a service."""
    error = None

    if request.method == "POST":
        servicename = request.form.get("servicename", "").strip()
        categoryid = request.form.get("categoryid", "")

        if not servicename:
            error = "Service name is required."
        else:
            try:
                model.services_add(categoryid, servicename)
                return redirect(url_for("services_add"))
            except Exception as e:
                error = str(e)

    return render_template(
        "services_add.html",
        service_rows=model.get_services(),
        error=error,
        sticky_category_name="",
    )


@app.route("/services_add_category", methods=["POST"])
def services_add_category():
    """POST-only: add a new category. Re-renders services_add.html."""
    error = None
    name = request.form.get("name", "").strip()
    image_file = request.files.get("image_file")
    sticky_category_name = name

    if not name:
        error = "Category name is required."
    elif not image_file or not image_file.filename:
        error = "Image file is required."
    else:
        ext = image_file.filename.rsplit(".", 1)[-1].lower() if "." in image_file.filename else ""
        if ext not in {"png", "gif", "jpg", "jpeg"}:
            error = "Image must be png, gif, jpg, or jpeg."
        else:
            try:
                model.services_add_category(name, image_file)
                return redirect(url_for("services_add"))
            except Exception as e:
                error = str(e)

    return render_template(
        "services_add.html",
        service_rows=model.get_services(),
        error=error,
        sticky_category_name=sticky_category_name,
    )


if __name__ == "__main__":
    app.run(debug=True, port=5001)
