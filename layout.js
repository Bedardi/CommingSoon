/**
 * MistaHub Coaching - Shared Modular Layout, Firebase Auth & FCM Engine
 * Naya page add karne ke liye bas neeche NAV_LINKS me ek entry jod dein!
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";

// ==================== CONFIG ====================
export const APP_CONFIG = {
  apiBase: "https://coaching.mistahub.in",
  appName: "MistaHub Coaching",
  ownerName: "Bitu",
  whatsappNumber: "917870692939",
  supportEmail: "support@mistahub.in",
  // Firebase Console > Project Settings > Cloud Messaging > Web Push certificates se VAPID Key yahan paste karein:
  vapidKey: "YOUR_FIREBASE_VAPID_KEY"
};

export const firebaseConfig = {
  apiKey: "AIzaSyCWKkhTOUUIopMdfjXw3JDMcMncUYbx1Nw",
  authDomain: "mistahub-store.firebaseapp.com",
  projectId: "mistahub-store",
  storageBucket: "mistahub-store.firebasestorage.app",
  messagingSenderId: "78011056923",
  appId: "1:78011056923:web:1bfa60a947eb9608cb09be"
};

// Sidebar & Navigation Links (Ek jagah edit karein, har page par update hoga)
export const NAV_LINKS = [
  { id: "home", label: "Home & Batches", href: "home.html", icon: `<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>` },
  { id: "notices", label: "Notices & Alerts", href: "notices.html", icon: `<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>` },
  { id: "profile", label: "My Profile", href: "profile.html", icon: `<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>` },
  { id: "landing", label: "Main Website", href: "index.html", icon: `<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>` }
];

// ==================== FIREBASE INIT ====================
const fbApp = initializeApp(firebaseConfig);
export const auth = getAuth(fbApp);
const googleProvider = new GoogleAuthProvider();

let _publicCache = null;
let _currentUser = null;
let _enrolledCourses = JSON.parse(localStorage.getItem("mista_enrolled") || "[]");

// ==================== UTILITIES ====================
export function esc(str) {
  return String(str || "").replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

export function toast(msg) {
  let el = document.getElementById("mistaToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "mistaToast";
    el.className = "app-toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window._mistaToastTimer);
  window._mistaToastTimer = setTimeout(() => { el.style.display = "none"; }, 2800);
}

export function whatsappLink(text) {
  return `https://wa.me/${APP_CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function getSelectedClassId() {
  return localStorage.getItem("mista_class_id") || "";
}

export function setSelectedClassId(id) {
  localStorage.setItem("mista_class_id", id || "");
}

export function getEnrolledCourses() {
  return _enrolledCourses;
}

// ==================== API CALLS ====================
export async function fetchPublicData(force = false) {
  if (!force && _publicCache) return _publicCache;
  const cached = sessionStorage.getItem("mista_public_cache");
  if (!force && cached) {
    try {
      _publicCache = JSON.parse(cached);
      return _publicCache;
    } catch (e) {}
  }
  const res = await fetch(`${APP_CONFIG.apiBase}/api/public-data${force ? "?refresh=1" : ""}`);
  const json = await res.json();
  if (json.status === "success") {
    _publicCache = json.data;
    sessionStorage.setItem("mista_public_cache", JSON.stringify(json.data));
    return json.data;
  }
  throw new Error(json.message || "Failed to load data");
}

export async function fetchCourseContent(courseId) {
  const headers = { "Content-Type": "application/json" };
  if (auth.currentUser) {
    const idToken = await auth.currentUser.getIdToken();
    headers["Authorization"] = `Bearer ${idToken}`;
  }
  const res = await fetch(`${APP_CONFIG.apiBase}/api/course-content?course_id=${encodeURIComponent(courseId)}`, { headers });
  return res.json();
}

export async function syncStudentToBackend(fcmToken = "") {
  if (!auth.currentUser) return null;
  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await fetch(`${APP_CONFIG.apiBase}/api/student/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${idToken}`
      },
      body: JSON.stringify({
        name: auth.currentUser.displayName || "",
        class_id: getSelectedClassId(),
        fcm_token: fcmToken || localStorage.getItem("mista_fcm_token") || ""
      })
    });
    const json = await res.json();
    if (json.status === "success") {
      if (json.class_id && !getSelectedClassId()) {
        setSelectedClassId(json.class_id);
      }
      const list = String(json.enrolled_courses || "").split(",").map(s => s.trim()).filter(Boolean);
      _enrolledCourses = list;
      localStorage.setItem("mista_enrolled", JSON.stringify(list));
    }
    return json;
  } catch (e) {
    return null;
  }
}

// ==================== AUTH ACTIONS ====================
export async function loginWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await syncStudentToBackend();
    return result.user;
  } catch (err) {
    if (err.code === "auth/popup-blocked" || err.code === "auth/cancelled-popup-request") {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function checkRedirectLogin() {
  try {
    const res = await getRedirectResult(auth);
    if (res && res.user) {
      await syncStudentToBackend();
      return res.user;
    }
  } catch (e) {}
  return null;
}

export async function logoutStudent() {
  await signOut(auth);
  localStorage.removeItem("mista_enrolled");
  window.location.href = "login.html";
}

// ==================== FCM PUSH NOTIFICATIONS ====================
export async function enablePushNotifications() {
  try {
    const supported = await isSupported();
    if (!supported || !("Notification" in window)) {
      toast("Push notifications is browser me supported nahi hain");
      return null;
    }
    if (!APP_CONFIG.vapidKey || APP_CONFIG.vapidKey === "YOUR_FIREBASE_VAPID_KEY") {
      toast("layout.js me Firebase VAPID Key add karein");
      return null;
    }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      toast("Notification permission allow nahi hui");
      return null;
    }
    const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    const messaging = getMessaging(fbApp);
    const token = await getToken(messaging, {
      vapidKey: APP_CONFIG.vapidKey,
      serviceWorkerRegistration: reg
    });
    if (token) {
      localStorage.setItem("mista_fcm_token", token);
      if (auth.currentUser) await syncStudentToBackend(token);
      toast("Class alerts & notifications enabled!");
      onMessage(messaging, payload => {
        const title = payload.notification?.title || "New Update";
        toast(`🔔 ${title}`);
      });
      return token;
    }
  } catch (e) {
    toast("Notification setup error: " + e.message);
  }
  return null;
}

// ==================== SHARED SHELL INJECTION ====================
export function initAppShell({ activeNav = "home", title = "MistaHub", subtitle = "Start learning today", showClassPicker = true, backHref = "", onClassChange = null, onAuthReady = null }) {
  // 1. Inject Drawer + Backdrop + Class Sheet Modal
  const drawerHtml = `
    <div class="drawer-backdrop" id="mistaDrawerBg"></div>
    <aside class="app-drawer" id="mistaDrawer">
      <div class="drawer-head">
        <div class="drawer-user">
          <div class="drawer-avatar" id="drawerAvatar">S</div>
          <div style="min-width:0;">
            <h3 id="drawerName">Student</h3>
            <p id="drawerEmail">Sign in to sync progress</p>
          </div>
        </div>
      </div>
      <div class="drawer-nav">
        ${NAV_LINKS.map(l => `
          <a href="${l.href}" class="drawer-link ${l.id === activeNav ? "active" : ""}">
            ${l.icon}<span>${l.label}</span>
          </a>`).join("")}
        <a href="${whatsappLink("Hello Bitu Sir, mujhe MistaHub Coaching App ke baare me help chahiye.")}" target="_blank" class="drawer-link">
          <svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
          <span>WhatsApp Support</span>
        </a>
      </div>
      <div class="drawer-foot" id="drawerFoot">
        <a href="login.html" class="btn btn-full">Sign In with Google</a>
      </div>
    </aside>

    <div class="sheet-backdrop" id="classSheetBg">
      <div class="sheet-modal">
        <div class="sheet-handle"></div>
        <div class="sheet-head">
          <h3>Select Your Class</h3>
          <button class="sheet-close" id="classSheetClose">×</button>
        </div>
        <div id="classSheetOptions">Loading classes...</div>
      </div>
    </div>
  `;

  // 2. Inject Top Hero Header
  const heroHtml = `
    <header class="app-hero">
      <div class="hero-top">
        ${backHref ? `
          <a href="${backHref}" class="hero-btn" aria-label="Back">
            <svg width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>
          </a>
        ` : `
          <button class="hero-btn" id="openDrawerBtn" aria-label="Menu">
            <svg width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="16" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>
          </button>
        `}
        <div style="display:flex;align-items:center;gap:8px;">
          ${showClassPicker ? `
            <button class="class-pill-btn" id="openClassPickerBtn">
              <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
              <span id="activeClassLabel">All Classes</span>
              <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          ` : ""}
          <a href="notices.html" class="hero-btn" aria-label="Notices">
            <svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          </a>
        </div>
      </div>
      <div class="hero-heading">
        <h1 id="shellTitle">${esc(title)}</h1>
        <p id="shellSubtitle">${esc(subtitle)}</p>
      </div>
    </header>
  `;

  // 3. Inject Curved Floating Bottom Nav
  const bottomNavHtml = `
    <div class="curved-nav-wrap">
      <div class="curved-nav-box">
        <svg class="curved-nav-svg" viewBox="0 0 360 68" preserveAspectRatio="none">
          <path d="M24,10 L132,10 C145,10 150,36 180,36 C210,36 215,10 228,10 L336,10 C349,10 360,21 360,34 L360,44 C360,57 349,68 336,68 L24,68 C11,68 0,57 0,44 L0,34 C0,21 11,10 24,10 Z" fill="#0014a8"/>
        </svg>
        <div class="curved-nav-items">
          <a href="home.html" class="cnav-item ${activeNav === "home" ? "active" : ""}">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            <span>Home</span>
          </a>
          <a href="home.html#batches" class="cnav-item ${activeNav === "batch" ? "active" : ""}">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            <span>Batches</span>
          </a>
          <button class="cnav-fab" id="fabClassBtn" title="Switch Class">
            <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
          </button>
          <a href="notices.html" class="cnav-item ${activeNav === "notices" ? "active" : ""}">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            <span>Notices</span>
          </a>
          <a href="profile.html" class="cnav-item ${activeNav === "profile" ? "active" : ""}">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>Profile</span>
          </a>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("afterbegin", drawerHtml + heroHtml);
  document.body.insertAdjacentHTML("beforeend", bottomNavHtml);

  // Wire Drawer
  const drawer = document.getElementById("mistaDrawer");
  const drawerBg = document.getElementById("mistaDrawerBg");
  const toggleDrawer = (open) => {
    drawer.classList.toggle("open", open);
    drawerBg.classList.toggle("open", open);
  };
  document.getElementById("openDrawerBtn")?.addEventListener("click", () => toggleDrawer(true));
  drawerBg.addEventListener("click", () => toggleDrawer(false));

  // Wire Class Picker Sheet
  const classBg = document.getElementById("classSheetBg");
  const openClassSheet = async () => {
    classBg.classList.add("open");
    const box = document.getElementById("classSheetOptions");
    try {
      const data = await fetchPublicData();
      const classes = data.Classes || [];
      const current = getSelectedClassId();
      box.innerHTML = `
        <div class="option-row ${!current ? "active" : ""}" data-cid="">
          <span>All Classes</span>
          <span>${!current ? "✓" : ""}</span>
        </div>
        ${classes.map(c => `
          <div class="option-row ${String(c.id) === String(current) ? "active" : ""}" data-cid="${esc(c.id)}">
            <span>${esc(c.name)}</span>
            <span>${String(c.id) === String(current) ? "✓" : ""}</span>
          </div>`).join("")}
      `;
      box.querySelectorAll(".option-row").forEach(row => {
        row.addEventListener("click", async () => {
          const cid = row.getAttribute("data-cid");
          setSelectedClassId(cid);
          updateClassLabel(classes);
          classBg.classList.remove("open");
          toast(cid ? `Class switched!` : "Showing All Classes");
          if (auth.currentUser) syncStudentToBackend();
          if (onClassChange) onClassChange(cid);
          else if (activeNav !== "home") window.location.href = "home.html";
        });
      });
    } catch (e) {
      box.innerHTML = `<p style="color:var(--danger);font-size:13px;">Classes load nahi ho payi.</p>`;
    }
  };

  function updateClassLabel(classes = []) {
    const lbl = document.getElementById("activeClassLabel");
    if (!lbl) return;
    const cid = getSelectedClassId();
    const found = classes.find(c => String(c.id) === String(cid));
    lbl.textContent = found ? found.name : "All Classes";
  }

  document.getElementById("openClassPickerBtn")?.addEventListener("click", openClassSheet);
  document.getElementById("fabClassBtn")?.addEventListener("click", openClassSheet);
  document.getElementById("classSheetClose").addEventListener("click", () => classBg.classList.remove("open"));
  classBg.addEventListener("click", (e) => { if (e.target === classBg) classBg.classList.remove("open"); });

  // Load class label
  fetchPublicData().then(d => updateClassLabel(d.Classes || [])).catch(() => {});

  // Firebase Auth State Listener
  onAuthStateChanged(auth, async (user) => {
    _currentUser = user;
    const nameEl = document.getElementById("drawerName");
    const emailEl = document.getElementById("drawerEmail");
    const avEl = document.getElementById("drawerAvatar");
    const footEl = document.getElementById("drawerFoot");

    if (user) {
      nameEl.textContent = user.displayName || "Student";
      emailEl.textContent = user.email || "";
      if (user.photoURL) {
        avEl.outerHTML = `<img src="${esc(user.photoURL)}" class="drawer-avatar" id="drawerAvatar" alt="User">`;
      } else {
        avEl.textContent = (user.displayName || "S")[0].toUpperCase();
      }
      footEl.innerHTML = `<button class="btn btn-danger btn-full" id="drawerLogoutBtn">Sign Out</button>`;
      document.getElementById("drawerLogoutBtn").addEventListener("click", logoutStudent);
      await syncStudentToBackend();
    } else {
      nameEl.textContent = "Guest Student";
      emailEl.textContent = "Login to unlock batches";
      footEl.innerHTML = `<a href="login.html" class="btn btn-full">Sign In with Google</a>`;
    }
    if (onAuthReady) onAuthReady(user);
  });

  return { openClassSheet, updateClassLabel };
}
