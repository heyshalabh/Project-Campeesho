# CAMPEESHO — Your Campus. Your Marketplace.

A multi-university student marketplace where students can **buy**, **sell** and **borrow** items within their own campus community.

Built with **HTML, CSS, Vanilla JavaScript, Firebase and Cloudinary**.  
No React, no paid APIs, no custom backend servers required.

---

## Features

- Shopping-style homepage (hero, categories, recent & popular products)
- Multi-university isolation via campus codes
- Student signup / login with Firebase Auth
- Campus Admin registration + approval workflow (Super Admin)
- Buy & Sell listings with image uploads (Cloudinary)
- Borrow flow with seller-defined price-per-day and duration
- Offline payment model (Cash at Pickup / Campus Handover)
- Wishlist, orders and borrow requests
- Light & dark themes (persisted)
- Mobile app-like bottom navigation and responsive product grids
- Toast notifications, skeleton loaders, empty states
- Firestore security rules for campus isolation

---

## Tech Stack

| Layer           | Technology                          |
|-----------------|-------------------------------------|
| Frontend        | HTML5, CSS3, Vanilla JS (ES Modules)|
| Auth & Database | Firebase Authentication + Firestore |
| Images          | Cloudinary (unsigned upload preset) |
| Hosting         | Netlify                             |

---

## Quick Start

1. Extract the project.
2. Configure Firebase & Cloudinary in `js/firebase-config.js` (see **SETUP_GUIDE.md**).
3. Serve the folder with any static server, e.g.:
   ```bash
   npx serve .
   ```
4. Open the URL in your browser.

Full beginner-friendly instructions: **[SETUP_GUIDE.md](./SETUP_GUIDE.md)**  
How to use the app as a student: **[USER_GUIDE.md](./USER_GUIDE.md)**

---

## Project Structure

```
campeesho/
├── index.html              # Homepage
├── css/                    # Styles (main, auth, animations, …)
├── js/
│   ├── firebase-config.js  # ← put your credentials here
│   ├── app.js              # Homepage logic
│   └── modules/            # auth, listings, borrow, orders, wishlist, upload, utils
├── pages/
│   ├── explore.html
│   ├── product.html
│   ├── sell.html
│   ├── borrow.html
│   ├── wishlist.html
│   ├── profile.html
│   └── auth/               # login, signup, admin-signup
├── assets/images/          # Logos
├── firestore.rules
├── firestore.indexes.json
├── netlify.toml
├── SETUP_GUIDE.md
├── USER_GUIDE.md
└── .env.example
```

---

## Configuration Checklist

- [ ] Firebase project created
- [ ] Email/Password auth enabled
- [ ] Firestore created + `firestore.rules` published
- [ ] At least one `universities` document with a `campusCode`
- [ ] Cloudinary cloud name + unsigned upload preset
- [ ] Values pasted into `js/firebase-config.js`
- [ ] Site deployed on Netlify (or any static host)

---

## Brand & Theme

- Primary: Purple `#7047C6`
- Accent: Orange `#FFB45B`
- Background: Warm off-white / cream
- Cards: Clean white
- Text: Dark charcoal
- Logos: `assets/images/logo.png` (navbar) and `logoo.png` (footer)
- Theme toggle with localStorage persistence

---

## License & Support

Built for students, by students.  
For questions see the contact email in the site footer.

© CAMPEESHO
