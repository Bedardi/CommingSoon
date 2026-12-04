MistaHub Coaching - Modular Student App Setup
==============================================

Is ZIP ko seedha apne GitHub repo ke root folder me extract karke push kar dein (jahan index.html aur _worker.js hain).

Files Included:
1. app.css                   - Shared Royal Blue UI, Curved Floating Nav & Custom Bottom Sheets
2. layout.js                 - Shared Sidebar Drawer, Top Header, Firebase Google Auth & FCM Engine
3. login.html                - Animated Splash + 3-Slide Onboarding + Google Sign-In
4. home.html                 - Banners, Notices, Class Filter & Batches Dashboard
5. batch.html                - Batch Details, WhatsApp Unlock CTA, Chapters & Lectures List
6. player.html               - Custom Mista Player (ytm.js) + Attached PDF Viewer + Chapter Playlist
7. notices.html              - Announcements Feed + 1-Tap Push Notification Activation
8. profile.html              - Student Profile, Enrolled Batches, Class Switch & Support
9. firebase-messaging-sw.js  - Background FCM Push Notification Service Worker
10. manifest.json            - PWA Installable App Manifest

Bas 2 Chhote Steps (Deployment ke baad):
1. layout.js me line 26 par `vapidKey: "YOUR_FIREBASE_VAPID_KEY"` ki jagah apni Firebase Cloud Messaging > Web Push certificates wali VAPID Key paste kar dein.
2. Firebase Console > Authentication > Settings > Authorized domains me `coaching.mistahub.in` add ho, yeh ensure kar lein.
3. Optional: Repo ke root me `icon-192.png` aur `icon-512.png` (app logo) daal dein taaki PWA install aur notification icon clean dikhe.
