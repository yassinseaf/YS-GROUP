# SEO, favicon, WhatsApp preview, live updates

- The integrated intro animation is shown once per browser tab session on the public pages.
- Firestore `onSnapshot` listeners push content, categories, products and settings changes to visitors without a manual refresh.
- `/favicon.png` is served through a Vercel function and redirects to the favicon URL set in Admin, or to `logo/default-favicon.png` by default. Google may cache favicons for a while.
- Social crawlers (WhatsApp, Facebook, X, LinkedIn, Telegram, Slack, Discord and Googlebot) are served server-rendered Open Graph/Twitter metadata from `/api/share`. This reads the public `siteSettings/current` Firestore document, so title, description and share image are controlled from Admin.
- The default social preview image is `logo/share-card.png` (1200×630). Use a publicly accessible HTTPS URL for a custom share image. Social platforms may cache previews temporarily after changes.
- Admin route: `/ys-control-7x9`. It is not linked from the public site. Route secrecy is not authentication: Firebase Auth and Firestore rules remain the security boundary.
- Deploy the updated `firestore.rules` to Firebase along with this project. The new settings fields are validated by those rules.
