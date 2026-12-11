# Bhavnote

A private workspace for notes, content planning, earnings and expenses, and reading PDFs.

- **Home:** rotating Hinglish Comeback Mode, 15/25/45-minute focus sessions, and your next calendar item.
- **Navigation:** Home, Notes, Calendar, Paisa, and Books. Favorites, History and Settings are under the mobile menu. The old Clients and YouTube Store sections are no longer on the menu; previously saved records are still in local storage and JSON backups.
- **Private by default:** local data only, no account or cloud sync. Settings → Export backup saves notes, calendar and Paisa entries, including any previously saved daily journal. PDFs remain in Books on the device where they were imported; keep your original PDF files separately.
- **Android:** the APK opens the hosted app. Its data and Chrome's data are separate. The site can also be installed from Chrome.
- **Open:** https://bhavfy.github.io/bhavnote/

Plain HTML, CSS and JavaScript. `studio-home.js` and `studio.css` provide the redesigned interface, using the existing app storage and feature modules. When shipping changes, update the cache version in `sw.js` and its matching asset versions.
