# CSD Filling Station — Management & Accounting (v1.2.0)

Node.js (Express) app. কোনো build step নেই — শুধু `npm install` আর `npm start`।

## v1.2.0 Changes
- **Reports (6 Sheets)** মেনু সরানো হয়েছে (POL State দিয়েই কাজ হবে)
- **Management** মেনুতে Users & Roles + Staff List একসাথে
- নতুন রোল সিস্টেম: **Admin** / **Moderator** / **View only**
  - Admin → সবকিছু (সফটওয়্যার সেটিংস + ডাটা)
  - Moderator → POL, Purchase, Daily Sale, Letter/Notice ইত্যাদি অফিসিয়াল কাজ
  - View only → শুধু দেখা, এডিট নয়
- Letter Pad & Notice এ রিচ টেক্সট টুলবার + View / Print / PDF / Word বাটন
- মেনুবারে close বাটন (মোবাইলে) আগের মতোই আছে

## Local (নিজের PC তে)
1. Node.js 18+ install করুন (https://nodejs.org)
2. এই ফোল্ডারে terminal খুলে:
   ```
   npm install
   npm start
   ```
3. Browser এ খুলুন: http://localhost:3000

Port বদলাতে: `PORT=8080 npm start` (Windows: `set PORT=8080 && npm start`)

## Server / VPS / cPanel (Node.js App)
1. পুরো ফোল্ডার upload করুন (বা zip upload করে unzip করুন)
2. `npm install --omit=dev`
3. চালান: `npm start`  — বা background এ সবসময় চালাতে:
   ```
   npm i -g pm2
   pm2 start server.js --name csd-fs
   pm2 save && pm2 startup
   ```
4. cPanel হলে: "Setup Node.js App" → Application root = এই ফোল্ডার, Startup file = `server.js` → NPM Install → Restart
5. Nginx/Apache দিয়ে domain চাইলে port 3000 এ reverse proxy করুন।

## গুরুত্বপূর্ণ
- সব data থাকে `data/` ফোল্ডারে (`db.json`, `uploads/`, `secret.key`)। **এটা নিয়মিত backup রাখুন।**
- আপডেট করার সময় `data/` ফোল্ডার overwrite করবেন না।
- Login পেজের বাম পাশের ছবি: `public/img/workshop.jpg` নামে ছবি রাখুন।
- Production এ HTTPS ব্যবহার করুন, এবং default admin পাসওয়ার্ড বদলে নিন।

## ফোল্ডার
```
server.js     – backend (Express API)
xlsx.js       – Excel export
public/       – frontend (index.html, app.js, calc.js, i18n.js, style.css)
data/         – database + uploads
```
