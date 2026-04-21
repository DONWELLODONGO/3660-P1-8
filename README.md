# TechSales Pro - Project Part 1 (AJAX Includes)

Static website for the TechSales Pro company page. Common nav and footer
content is modularized using AJAX (`fetch()` API) and included on every
page. Extension hiding is achieved by placing pages inside folders
(`/professionals/index.html` is reached as `/professionals/`).

## Directory Structure

```
p1/
├── index.html                  # Home
├── professionals/index.html    # 3 professionals with photos
├── services/index.html         # 3 service categories, 4 services each
├── contact/index.html          # Contact info
├── common/
│   ├── nav.html                # Shared nav (loaded via AJAX)
│   └── footer.html             # Shared footer (loaded via AJAX)
├── css/style.css
├── js/includes.js              # AJAX fetch + path-fix logic
└── images/                     # Professional portraits & hero images
```

## How AJAX Includes Work

Every page has two placeholder divs:

```html
<div id="nav-placeholder"></div>
...
<div id="footer-placeholder"></div>
<script src="js/includes.js"></script>
```

`includes.js` uses `fetch()` to load `common/nav.html` and
`common/footer.html`, then injects them into the placeholders.

## Path Problem Solution

Because subpages (`/professionals/`, `/services/`, `/contact/`) are one
directory level deep, the fetched nav and footer need different relative
paths than the home page. This is solved in a few lines of JavaScript:

1. Every nav link in `common/nav.html` carries a `data-path` attribute
   with its absolute path from site root (e.g. `data-path="/services/"`).
2. After the nav is injected, `includes.js` computes how deep the current
   page is and prepends `../` the right number of times to each link's
   `href`.
3. Same prefix is used when fetching `common/nav.html` and
   `common/footer.html` themselves.

This keeps a single `nav.html` file, avoids absolute paths, and works no
matter what subdirectory the site is deployed under.

## Accessibility

- Hamburger toggle has `aria-label` and `aria-expanded`
- All images have descriptive `alt` text
- Semantic landmarks: `<header>`, `<main>`, `<footer>`, `<nav>`, `<article>`
- Non-white background; nav stays at top, footer at bottom, middle fills vertically

## Responsive

- Wide (&gt;768px): horizontal nav links
- Narrow (&le;768px): hamburger menu, stacked layout
- Tested 350px-1000px: no horizontal scroll, no overflow
