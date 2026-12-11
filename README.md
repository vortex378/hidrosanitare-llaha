# Hidrosanitare Llaha

Complete source for the Llaha showroom website and its administrator panel. The interface is in Albanian.

The primary deployment runs on **Node.js 24 and SQLite** on your own server. Cloudflare was used for the demonstration. No external database account or Cloudflare account is needed for the Node server.

## Fork and run

1. Click **Fork** on GitHub, then clone your fork.
2. Install Node.js 24.
3. Copy `.env.example` to `.env`.
4. Set `ADMIN_PASSWORD` to your own password of 12–200 characters.
5. Run:

   ```sh
   npm start
   ```

Open `http://localhost:4173`. Administrator sign-in is at `/login`, with username `admin` and the password you configured. There are no npm dependencies to install.

## Included functionality

- Storefront in the style of shop.sinani.al: transparent header, Kategoritë mega menu, hero slider with day/evening mode, category tiles, product rails, feature banners, set configurator, before/after comparison, projects, brands, gallery and showroom footer with map.
- Catalogue with eleven families in three departments (Hidrosanitare, Hidraulike, Ngrohje dhe ftohje), filters and search.
- Cart and saved items stored in the browser; orders and quote requests are sent to Llaha through WhatsApp.
- Gallery of the user-supplied showroom and warehouse photography.
- Administrator sign-in and sign-out.
- Add a product with its name, category section, function, description and price in ALL.
- Optional image upload from desktop or mobile, with browser-side preparation of larger photos.
- Product and photo persistence in SQLite.

The repository contains 12 clearly labelled demonstration products in `dist/catalog.json`. The live database and credentials from the demonstration are excluded. A fresh installation creates an empty SQLite database automatically and displays the demonstration catalogue.

## Configuration

| Variable | Purpose |
| --- | --- |
| `HOST` | Listening address. Defaults to `127.0.0.1`. |
| `PORT` | Listening port. Defaults to `4173`. |
| `PUBLIC_ORIGIN` | External origin, e.g. `https://your-domain.example`. |
| `ADMIN_PASSWORD` | Administrator password. Required, 12–200 characters. |
| `DATABASE_PATH` | Persistent database path. Defaults to `data/catalog.sqlite`. |

For production, configure the real HTTPS domain in `PUBLIC_ORIGIN` and place a reverse proxy in front of the Node process. Keep `.env` and the data directory outside `dist/`. The process needs write access to the database directory.

Follow [INSTALIMI-SERVER.md](INSTALIMI-SERVER.md) for the Albanian installation guide, Nginx example and backup instructions. Stop the process before making a simple file-copy backup of the data directory.

## Source map

| Path | Contents |
| --- | --- |
| `dist/index.html` | Storefront markup: header, mega menu, hero, sections, footer and dialogs. |
| `dist/site.css` | Storefront design system (Shop Sinani–style layout, tokens and responsive rules). |
| `dist/site.js` | Catalogue loading, filters, search (Ctrl K), cart, saved items, quote via WhatsApp, hero slider, configurator, gallery. |
| `dist/catalog.json` | Demonstration catalogue (11 families). Items without `price` show «Kërko ofertë». |
| `dist/admin-photo.js` | Browser-side photo preparation. |
| `dist/assets/` | Photos, logo, icons and self-hosted fonts. |
| `worker.mjs` | Shared request handlers for authentication and products. |
| `server.mjs` | Node HTTP server, static files and SQLite adapter. |
| `schema.sql` | Initial schema. |
| `product-photos.sql` | Photo-column migration. |

The Node server applies schema changes automatically. Do not rerun the photo migration manually on an initialized database.

## Checks

```sh
npm run check
npm test
```

The smoke test uses a temporary SQLite database and an isolated local port. It checks public assets, access control, sign-in, product creation with an image, invalid input rejection, logout and persistence after a server restart.

## AI handoff

Read [AGENTS.md](AGENTS.md), then the source map above. The current working frontend and server code are included directly, so another coding tool can clone or fork this repository and continue from it.

## Current limits

- The administrator can add products. Editing, deletion, inventory and checkout are not implemented.
- The current sign-in has one administrator and no login attempt throttling.
- Stored images are limited to 1.5 MB. Browser conversion depends on the image formats the browser can decode.
- The older `products` declarations at the start of `dist/app.js` coexist with the current API-driven catalogue later in the file. The final `render` assignment is the active catalogue renderer.
- The stylesheet intentionally retains earlier overrides. Check cascade order when changing the frontend.

## Static preview on Vercel

`vercel.json` serves `dist/` as a static site. On static hosting `/api/catalog` is unavailable, so the page falls back to `dist/catalog.json`; the admin panel needs the Node server.

## Optional Cloudflare demo

`wrangler.example.jsonc` is a sanitized example. To use Cloudflare, copy it to `wrangler.jsonc`, create your own D1 database, replace its database ID, apply the two SQL files in order, deploy and set `ADMIN_PASSWORD` as a secret. The Node server is the default deployment in this repository.

## Assets and ownership

Business identity and photography belong to their respective owners. No new redistribution license is granted by this repository. Retain notices in any third-party font or asset files.
