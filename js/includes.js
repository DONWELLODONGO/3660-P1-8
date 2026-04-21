// TechSales Pro - AJAX Includes for Nav and Footer
// This file uses the fetch() API to load common nav and footer HTML
// into every page, and fixes relative paths so links work from any
// subdirectory (root, /professionals/, /services/, /contact/).

(function () {
    // ----- Helper: figure out how deep the current page is -----
    // Root page (/ or /index.html) -> depth 0, prefix = ""
    // Subdir page (/professionals/, /services/, /contact/) -> depth 1, prefix = "../"
    function getPathPrefix() {
        var path = window.location.pathname;
        // Strip trailing filename like "index.html" so we only
        // count real directory segments.
        var dir = path.replace(/\/[^\/]*$/, "/");
        var segments = dir.split("/").filter(function (s) { return s.length > 0; });
        return "../".repeat(segments.length);
    }

    // ----- AJAX include using fetch() -----
    function includeHTML(url, targetId, onDone) {
        fetch(url)
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("HTTP " + response.status + " fetching " + url);
                }
                return response.text();
            })
            .then(function (html) {
                var target = document.getElementById(targetId);
                if (target) {
                    target.innerHTML = html;
                    if (typeof onDone === "function") onDone();
                }
            })
            .catch(function (err) {
                console.error("AJAX include failed:", err);
            });
    }

    // ----- Fix nav/footer links for the current subdirectory -----
    // Every anchor in the fetched content has a data-path attribute
    // containing its intended path from site root, e.g. "/services/".
    // We convert that into a relative href based on how deep we are.
    function fixRelativePaths(containerId) {
        var prefix = getPathPrefix(); // "" at root, "../" in subdirs
        var container = document.getElementById(containerId);
        if (!container) return;

        var anchors = container.querySelectorAll("a[data-path]");
        anchors.forEach(function (a) {
            var absPath = a.getAttribute("data-path");
            // Strip leading slash so we never build "//index.html"
            var cleanPath = absPath.replace(/^\/+/, "");

            if (cleanPath === "") {
                // Link to home.
                // At root: "./" stays at index.html
                // In subdir: "../" navigates up to root
                a.setAttribute("href", prefix === "" ? "./" : prefix);
            } else {
                // Regular link to /professionals/, /services/, /contact/
                a.setAttribute("href", prefix + cleanPath);
            }
        });
    }

    // ----- Wire up the hamburger toggle AFTER nav is loaded -----
    function attachNavToggle() {
        var toggle = document.getElementById("navToggle");
        var links = document.getElementById("navLinks");
        if (toggle && links) {
            toggle.addEventListener("click", function () {
                links.classList.toggle("show");
                var expanded = links.classList.contains("show");
                toggle.setAttribute("aria-expanded", expanded);
            });
        }
    }

    // ----- Build paths for nav.html and footer.html -----
    function commonUrl(filename) {
        return getPathPrefix() + "common/" + filename;
    }

    // ----- Run on DOMContentLoaded -----
    document.addEventListener("DOMContentLoaded", function () {
        includeHTML(commonUrl("nav.html"), "nav-placeholder", function () {
            fixRelativePaths("nav-placeholder");
            attachNavToggle();
        });
        includeHTML(commonUrl("footer.html"), "footer-placeholder");
    });
})();
