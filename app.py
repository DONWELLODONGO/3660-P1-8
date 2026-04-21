"""
app.py - Flask controller for TechSales Pro (MVC Controller).

Contains ONLY routes and flow logic. All data access is delegated to
model.py. All rendering is delegated to Jinja templates in templates/.
"""

from flask import Flask, render_template, redirect, url_for, request
import model

app = Flask(__name__)


# ---- Inject nav links into every template automatically ----
@app.context_processor
def inject_nav():
    """Makes `navlinks` available in every template without the route
    having to pass it explicitly. Keeps route functions clean."""
    return {"navlinks": model.get_navlinks()}


# ---- Routes ----

@app.route("/")
def root():
    """Redirect bare / to /home to avoid trailing-slash ambiguity."""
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
        categories=model.get_services(),
    )


@app.route("/contact", methods=["GET", "POST"])
def contact():
    """Contact form is intentionally NOT YET working per P2 rubric.
    We accept POST so the form submits without a 405, but we just
    re-render the page with a note."""
    submitted = request.method == "POST"
    return render_template("contact.html", submitted=submitted)


if __name__ == "__main__":
    app.run(debug=True, port=5001)
