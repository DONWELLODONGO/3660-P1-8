"""
app.py - Flask controller for TechSales Pro (MVC Controller).

P3 additions:
  - /admin          shows admin.html (no message)
  - /data_backup    calls model.data_backup(), shows result in admin.html
  - /data_restore   calls model.data_restore(), shows result in admin.html
These admin routes are intentionally NOT in the nav (rubric).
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
    """Plain admin page with no message."""
    return render_template("admin.html", message=None, success=None)


@app.route("/data_backup")
def data_backup():
    """Run backup, then render admin.html with result message."""
    ok, msg = model.data_backup()
    return render_template("admin.html", message=msg, success=ok)


@app.route("/data_restore")
def data_restore():
    """Run restore, then render admin.html with result message."""
    ok, msg = model.data_restore()
    return render_template("admin.html", message=msg, success=ok)


if __name__ == "__main__":
    app.run(debug=True, port=5001)
