# Mitahara events and catering

The public booking page for weddings, parties and catering at Mitahara: The Courtyard Kitchen, Jagdalpur.

- `site/` is the whole website: plain HTML, CSS and JavaScript, with no build step. Render serves it as a free static site.
- A request opens WhatsApp with the message written out, and the guest presses send. The number is in `site/config.js`.
- Requests are also kept in the guest's own browser, so they can change or cancel them. Nothing is stored on a server.
- If the web address changes, update it in `site/index.html`, `site/sitemap.xml` and `site/robots.txt`.
