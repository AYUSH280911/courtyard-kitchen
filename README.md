# Courtyard Kitchen (demo)

A one-day demo of a QR table-ordering website for Mitahara : The Courtyard Kitchen, Jagdalpur. It is not the restaurant's official site and takes no real orders or payments. With the order server switched on, every phone and tablet shares the same orders. Without it, everything runs in the visitor's browser and orders stay on that device.

## What's in this folder

- `site/` is the website: `index.html`, `style.css`, `app.js`, `data.js` (the menu), `logic.js` (prices, stock, order steps and who may do what), `config.js` (the address of the order server) and `img/`.
- `server/` is the order server. It uses the same `data.js` and `logic.js`, and needs nothing installed besides Node.
- `render.yaml` tells Render how to host `site/` as a static site.
- `menu.md` and `theme.md` are the notes the menu and design came from.

## Pages

- Guest menu: `/` (a table's QR code opens `/#table-5` and so on)
- Order tracking: `/#track`
- Kitchen: `/kitchen/`, Counter: `/counter/`, Stock: `/stock/`, Owner: `/owner/` (these open `/#kitchen` and so on)

Kitchen and counter screens stay awake while open, and ask for one tap to turn on the chime after a reload. Unknown addresses show `site/404.html`, which also sends `/table-5` or `/menu` to the right place.

New orders go straight to the kitchen screen, and the counter sees them at the same time. The counter can change or reject an order until the kitchen starts cooking. The guest can cancel until then, and after that can ask to cancel.

Guests pay after eating. Once the food is served they tap Ask for the bill, the counter gets the message, and the counter records cash or a payment to the waiter's QR. The site itself takes no payment.

The counter has a table overview: tap a table to see all its orders, take one payment and print the bill. Owner, Table QR codes has a Print all button for the table cards. Owner, Menu editor can add, edit, move and delete categories and dishes, and undo every menu change. A dish can have two sizes with your own names for them. The counter gives refunds for paid orders that were cancelled or rejected, and the guest sees the reason for a rejection. On the tracking page guests see how long orders are taking, can split the bill, and can rate the meal; the owner sees the ratings.

Demo staff logins (only while no order server is set, checked in the browser, not secure):

- owner@mitahara.demo / owner123
- kitchen@mitahara.demo / kitchen123
- counter@mitahara.demo / counter123

## The order server

`site/config.js` holds its address. **To go back to the one-browser version, make that address empty (`window.CK_SERVER = '';`) and push.** The version from before the server is also tagged `before-server`.

The server checks every staff action and every price itself. The staff emails are the same as above, but the passwords are not in this repo: they are settings on the server, and a login without one stays closed.

- `STAFF_OWNER`, `STAFF_KITCHEN`, `STAFF_COUNTER`: the passwords, at least 10 characters each. Set them in the Render dashboard, under the server's Environment page.
- `SITE_ORIGIN`: the website's address.
- `REDIS_URL`: the internal address of a Render Key Value store, which keeps the orders while the server sleeps.
- `STATE_KEY`: the name the orders are saved under. Two servers must not share one.

To try everything on your own computer: `SERVE_SITE=1 STATE_FILE=orders.json PORT=8080 node server/index.js`, with the passwords set the same way.

On Render's free plan the server sleeps after 15 quiet minutes and takes about a minute to wake, and the store can lose its orders if Render restarts it. That is fine for a demo, not for a restaurant's real day.

## Hosting on Render through GitHub

1. Make a new GitHub repo, for example `courtyard-kitchen-demo`. A private repo works.
2. Put `render.yaml` at the top of the repo and the `site/` folder next to it. `menu.md`, `theme.md` and this README can go in too.
3. Sign in at render.com with GitHub and allow Render to see that repo.
4. In Render, choose New, then Blueprint, pick the repo, and press Apply. Render reads `render.yaml` and makes a static site called `courtyard-kitchen-demo`.
5. After the first deploy, the site is live at an address like `https://courtyard-kitchen-demo.onrender.com`. Each push to the repo updates it.

Static sites are free on Render and have no build step here.

## Before showing it as a real product

- Swap the four photos in `site/img/` (customer photos from Google Maps) for the restaurant's own.
- Move the order server and its store to a paid plan or a real database, so it never sleeps and never loses an order.
- The table QR codes (Owner, Table QR codes) use whatever address the page is open at, so print them from the live Render address, not from a preview.
