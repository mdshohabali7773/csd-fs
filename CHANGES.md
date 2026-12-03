# CSD Filling Station — Changes (v1.4.0)

## Removed
- Email / webmail section (menu, pages, API routes, stored mail data)
- Custom menu pages
- Settings → "Purchase & Export" tab

## Changed
- Sidebar menu names can be renamed from Settings → "Formulas & Menus"
- Excel formula columns kept as before
- Letter / Notice / Complaint (অভিযোগ পত্র) / Invoice: new professional layout
- Letter PDF download rewritten (A4); print button fixed
- Settings → "Full Site ZIP" now works (frontend + backend + data)
- Settings → "Database (JSON)" download added
- Cartoon emoji replaced with line icons (sidebar and homepage)
- Homepage polish (navigation, buttons, hero spacing)
- New role: Accountant (no Settings / Staff access)

## Security
- Plain-text passwords are no longer stored or returned by the API
- Existing stored plain-text passwords are removed on startup
- Admin user table no longer shows passwords

## Setup after update
1. Keep your old `data/` folder (or copy it in). Back it up first.
2. `npm install`
3. `npm start`

## Not yet done

- Full per-role permission editor (permissions are fixed per role)


## Update — final security & permission pass
- Accountant can no longer change Staff, Users, Settings, Admin or uploads (server-enforced)
- Admin-created users and admin-reset passwords must be changed on first login (forced modal)
- Settings → "Daily data": download sales, purchases and letters for any chosen date as JSON

## Update — bug fixes (v1.4.1)
- Fixed Settings page showing "SETTAB is not defined" (caused by an earlier edit)
- Settings now shows Full Site ZIP, Database JSON and Daily data buttons
- PDF library is now served locally from node_modules (html2pdf.js), CDN is only a fallback
- Word export of daily sheets is now landscape and fits the page

## Update — v1.4.2
- Homepage redesigned: clean green theme, SVG icons instead of emoji, refined hero, rate cards, service cards and footer
- Fixed date bug: "today" was taken from UTC, so between 00:00 and 06:00 Bangladesh time the app showed yesterday's date. Now uses local date.
