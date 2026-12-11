# Agent handoff

## Runtime and entry points

Use Node.js 24. No npm installation is required. Run `npm run check` and `npm test` after changes affecting the server or catalogue. For local preview copy `.env.example` to `.env`, choose a password, and use `npm start`.

`server.mjs` is the default production entry point. It imports the Web Request/Response handler from `worker.mjs` and adapts its database and static asset bindings to local SQLite and the filesystem. Keep both entry points compatible when changing the shared handler.

The deployed demonstration is separate from the self-hosted installation. Do not deploy or change remote resources merely to run local tests.

## Product and persistence contracts

- Public API: `GET /api/catalog`.
- Authentication: `/login`, `/logout`, HttpOnly secure session cookie.
- Administrator: `/admin`, `/admin/shto`.
- Image endpoint: `/product-photo/:id`.
- Database: products plus admin_sessions. Photo data is stored in the product row as a BLOB.
- The API combines database products with `dist/catalog.json` demonstration items.
- The browser escapes product text before rendering it.
- Same-origin checks apply to administrator POST requests.
- The data directory must persist across deployments. Never place it under `dist/`.

## Design and content

The site is in Albanian. Preserve the supplied transparent Llaha logo and real showroom photography. The user requested gradients, subtle transitions, grouped product sections and minimal unnecessary arrows or promotional slogans. Product families cover sanitaryware, pumps, tanks, pipes, air conditioning and water heaters. Warehouse photography is kept in a separate gallery group.

Fonts load from `dist/fonts.css` (Inter and Cormorant Garamond, self-hosted). The storefront is `dist/index.html`, `dist/site.css` and `dist/site.js`, modelled on the layout of shop.sinani.al with Llaha's own logo, photos and copy. Respect prefers-reduced-motion. Admin families in `worker.mjs` must match the families in `site.js` (DEPTS).

## Scope and known gaps

The current administrator adds products with an optional image, function, description and price. There are no edit/delete flows or checkout. The username is `admin`, the password comes from the environment. Login throttling is not implemented.

Do not commit passwords, tokens, session exports, real customer data, databases, `.env` or deployment account IDs. No live credentials are included. See README.md for setup, source map and limitations.
