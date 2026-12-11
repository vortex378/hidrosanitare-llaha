# Hidrosanitare Llaha në serverin e klientit

Projekti përdor **Node.js 24** dhe SQLite. Nuk ka paketa npm për të instaluar.
Serveri shërben faqen, katalogun, panelin te `/login` dhe fotot e ngarkuara.

## Prova lokale

1. Kopjoni `.env.example` si `.env`.
2. Te `ADMIN_PASSWORD`, vendosni një fjalëkalim të ri me të paktën 12 karaktere. Emri i përdoruesit është `admin`.
3. Nga dosja e projektit ekzekutoni:

   ```sh
   node --env-file=.env server.mjs
   ```

4. Hapni `http://localhost:4173`. Paneli është te `http://localhost:4173/login`.

Serveri krijon vetë bazën e të dhënave në nisjen e parë. Produktet e shtuara dhe fotot e tyre ruhen te `data/catalog.sqlite`. Katalogu shembull përfshihet te `dist/catalog.json`.

## Publikimi në domenin e klientit

1. Vendoseni dosjen e projektit në një server që mbështet Node.js 24, me akses shkrimi te dosja e të dhënave. Mbajini `.env` dhe baza SQLite jashtë `dist/`.
2. Te `.env`, vendosni `PUBLIC_ORIGIN=https://domeni-i-klientit.example` me domenin real, pa ndonjë shteg. Nëse ndryshoni portën ose adresën e brendshme, përditësoni edhe proxy-n.
3. Niseni procesin me komandën e mësipërme dhe menaxhojeni me shërbimin e serverit, p.sh. systemd ose panelin e hostingut.
4. Konfiguroni proxy-n e serverit që domeni me HTTPS t'i përcjellë kërkesat te `http://127.0.0.1:4173`. Kërkesat e ngarkimit të fotove duhet të lejohen deri në 2 MB.

Shembull për bllokun ekzistues HTTPS të Nginx-it:

```nginx
location / {
    client_max_body_size 2m;
    proxy_pass http://127.0.0.1:4173;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

5. Hapni domenin dhe provoni hyrjen, shtimin e një produkti me foto dhe shfaqjen e tij në katalog.

Për backup të thjeshtë, ndaloni procesin dhe kopjoni dosjen `data/`. Për të dhëna të qëndrueshme, mos e mbishkruani këtë dosje kur përditësoni kodin.

Hostingu vetëm statik ose vetëm PHP mund të shërbejë `dist/` si pamje statike. Për katalogun dinamik dhe panelin duhet një proces Node.js. Ky ZIP nis me bazë të re dhe përfshin katalogun shembull. Produktet e krijuara në faqen provë dhe kredencialet e saj nuk janë përfshirë.
