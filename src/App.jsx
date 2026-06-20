import React, { useEffect, useMemo, useState } from "react";
import { cloudEnabled, demoEnabled, supabase } from "./supabaseClient";

const STORE = {
  name: "SUPERNEX",
  discordUrl: "https://discord.gg/eD772YYDhZ",
  supportText: "24/7 Discord Support",
};

// Demo-only local admin login. Change these before sharing the project.
// A real public website must move authentication and orders to a secure backend.
const ADMIN_EMAIL = "admin@supernex.gg";
const ADMIN_PASSWORD = "Supernex@2026";
const BRANDING_PRICE = 100;

const DB_KEYS = {
  users: "supernex_users_v3",
  orders: "supernex_orders_v3",
  session: "supernex_session_v3",
};

const products = [
  {
    id: "guard",
    name: "SUPERNEX GUARD",
    type: "Security",
    label: "ANTI-NUKE SECURITY",
    description:
      "Brutal server protection against raids, nukes, mass bans, webhook attacks, dangerous bots, and permission abuse.",
    price: 349,
    oldPrice: 499,
    stock: 14,
    icon: "⛨",
    accent: "#00f5c8",
    accent2: "#00a8ff",
    featured: true,
    features: [
      "Anti-Nuke & Anti-Raid",
      "Dangerous Permission Lock",
      "Whitelist & Trusted Roles",
      "Instant Security Logs",
    ],
  },
  {
    id: "antilouder",
    name: "SUPERNEX ANTI-LOUDER",
    type: "Voice",
    label: "VOICE CONTROL",
    description:
      "Detects extreme microphone volume, repeated soundboard abuse, loud users, and disruptive voice activity.",
    price: 249,
    oldPrice: 349,
    stock: 7,
    icon: "⌁",
    accent: "#ff5d8f",
    accent2: "#ff8a00",
    featured: true,
    features: [
      "Live Voice Monitoring",
      "Auto Warn, Mute & Disconnect",
      "Custom Loudness Limits",
      "Detailed Voice Logs",
    ],
  },
  {
    id: "mod",
    name: "SUPERNEX MOD",
    type: "Moderation",
    label: "AUTO MODERATION",
    description:
      "A fast moderation system for spam, links, bad words, mass mentions, suspicious accounts, and rule violations.",
    price: 299,
    oldPrice: 399,
    stock: 18,
    icon: "◆",
    accent: "#a855f7",
    accent2: "#6366f1",
    featured: false,
    features: [
      "Anti-Spam & Anti-Link",
      "Mass Mention Protection",
      "Warnings & Punishments",
      "Moderation Dashboard Logs",
    ],
  },
  {
    id: "tickets",
    name: "SUPERNEX TICKETS",
    type: "Utility",
    label: "SUPPORT SYSTEM",
    description:
      "Premium ticket panels for orders, support, reports, applications, transcripts, and staff management.",
    price: 199,
    oldPrice: 299,
    stock: 23,
    icon: "▰",
    accent: "#ffd166",
    accent2: "#ff7a18",
    featured: false,
    features: [
      "Unlimited Ticket Panels",
      "Claim, Close & Reopen",
      "HTML Transcripts",
      "Staff Performance Logs",
    ],
  },
  {
    id: "music",
    name: "SUPERNEX MUSIC",
    type: "Entertainment",
    label: "HIGH QUALITY AUDIO",
    description:
      "A clean music experience with queues, filters, playlists, autoplay, volume control, and responsive commands.",
    price: 179,
    oldPrice: 249,
    stock: 11,
    icon: "♫",
    accent: "#22d3ee",
    accent2: "#ec4899",
    featured: false,
    features: [
      "High Quality Playback",
      "Queue & Playlist System",
      "Audio Filters",
      "DJ Role Controls",
    ],
  },
  {
    id: "ultimate",
    name: "SUPERNEX ULTIMATE",
    type: "Bundle",
    label: "FULL SERVER ARSENAL",
    description:
      "Guard, Anti-Louder, Mod, Tickets, and Music combined into one powerful server protection and management package.",
    price: 899,
    oldPrice: 1299,
    stock: 5,
    icon: "✦",
    accent: "#f0abfc",
    accent2: "#7c3aed",
    featured: true,
    features: [
      "All Premium Bots Included",
      "Priority Setup & Support",
      "One Unified Configuration",
      "Best Value Bundle",
    ],
  },
];

const billingPlans = [
  { id: "1", label: "1 Month", months: 1, multiplier: 1, note: "Standard" },
  { id: "3", label: "3 Months", months: 3, multiplier: 2.7, note: "Save 10%" },
  { id: "12", label: "1 Year", months: 12, multiplier: 9, note: "Save 25%" },
];

const paymentMethods = [
  {
    id: "bkash",
    name: "bKash",
    accountLabel: "Personal number",
    account: "01859544546",
    instruction: "Send Money",
    badge: "BDT",
  },
  {
    id: "nagad",
    name: "Nagad",
    accountLabel: "Personal number",
    account: "01859544546",
    instruction: "Send Money",
    badge: "BDT",
  },
  {
    id: "binance",
    name: "Binance",
    accountLabel: "Binance Pay ID",
    account: "SUPERNOVA11",
    instruction: "Binance Pay",
    badge: "USDT",
  },
];

const ORDER_STATUSES = [
  "Pending",
  "Payment Review",
  "Processing",
  "Active",
  "Rejected",
  "Expired",
];

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function makeId(prefix = "SNX") {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;
}

async function hashPassword(value) {
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  return btoa(unescape(encodeURIComponent(value)));
}

function formatBDT(value) {
  return new Intl.NumberFormat("en-BD").format(Math.round(Number(value) || 0));
}

function formatDate(value, withTime = false) {
  if (!value) return "Not assigned";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not assigned";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

function addMonths(dateValue, months) {
  const date = new Date(dateValue);
  date.setMonth(date.getMonth() + Number(months || 1));
  return date.toISOString();
}

function getDaysLeft(expiryAt) {
  if (!expiryAt) return null;
  const difference = new Date(expiryAt).getTime() - Date.now();
  return Math.ceil(difference / 86400000);
}

function getLicenseLife(order) {
  if (!order.activatedAt || !order.expiryAt) return { percent: order.status === "Active" ? 65 : 18, days: null };
  const start = new Date(order.activatedAt).getTime();
  const end = new Date(order.expiryAt).getTime();
  const now = Date.now();
  const total = Math.max(end - start, 1);
  const remaining = Math.max(end - now, 0);
  return {
    percent: Math.max(0, Math.min(100, Math.round((remaining / total) * 100))),
    days: Math.max(0, Math.ceil(remaining / 86400000)),
  };
}

function getStatusStep(status) {
  const steps = { Pending: 1, "Payment Review": 2, Processing: 3, Active: 4, Expired: 4, Rejected: 1 };
  return steps[status] || 1;
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return Promise.resolve();
}


function profileFromRow(row, authUser = null) {
  if (!row && !authUser) return null;
  return {
    id: row?.id || authUser?.id,
    name: row?.name || authUser?.user_metadata?.name || authUser?.email?.split("@")[0] || "Customer",
    email: row?.email || authUser?.email || "",
    role: row?.role || "customer",
    discordUsername: row?.discord_username || "",
    discordServerName: row?.discord_server_name || "",
    discordServerId: row?.discord_server_id || "",
    createdAt: row?.created_at || authUser?.created_at || new Date().toISOString(),
  };
}

function orderFromRow(row) {
  return {
    _dbId: row.id,
    id: row.order_code || row.id,
    userId: row.user_id,
    userName: row.user_name,
    email: row.email,
    discordUsername: row.discord_username || "",
    discordServerName: row.discord_server_name || "",
    discordServerId: row.discord_server_id || "",
    productId: row.product_id,
    productName: row.product_name,
    planId: row.plan_id,
    planLabel: row.plan_label,
    months: row.months,
    licensePrice: Number(row.license_price || 0),
    customBranding: Boolean(row.custom_branding),
    brandingPrice: Number(row.branding_price || 0),
    brandName: row.brand_name || "",
    total: Number(row.total || 0),
    paymentMethod: row.payment_method,
    paymentAccount: row.payment_account || "",
    senderAccount: row.sender_account,
    transactionId: row.transaction_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    activatedAt: row.activated_at,
    expiryAt: row.expiry_at,
    adminNote: row.admin_note || "",
  };
}

function orderToRow(order) {
  return {
    order_code: order.id,
    user_id: order.userId,
    user_name: order.userName,
    email: order.email,
    discord_username: order.discordUsername || "",
    discord_server_name: order.discordServerName || "",
    discord_server_id: order.discordServerId || "",
    product_id: order.productId,
    product_name: order.productName,
    plan_id: order.planId,
    plan_label: order.planLabel,
    months: order.months,
    license_price: order.licensePrice,
    custom_branding: order.customBranding,
    branding_price: order.brandingPrice,
    brand_name: order.brandName || "",
    total: order.total,
    payment_method: order.paymentMethod,
    payment_account: order.paymentAccount || "",
    sender_account: order.senderAccount,
    transaction_id: order.transactionId,
    status: order.status || "Pending",
    activated_at: order.activatedAt,
    expiry_at: order.expiryAt,
    admin_note: order.adminNote || "",
  };
}

function orderUpdatesToRow(updates) {
  const map = {
    status: "status",
    expiryAt: "expiry_at",
    activatedAt: "activated_at",
    adminNote: "admin_note",
    updatedAt: "updated_at",
  };
  return Object.entries(updates).reduce((result, [key, value]) => {
    if (map[key]) result[map[key]] = value;
    return result;
  }, {});
}

async function fetchCloudProfile(authUser) {
  if (!cloudEnabled || !authUser) return null;
  const { data, error } = await supabase.from("profiles").select("*").eq("id", authUser.id).maybeSingle();
  if (error) throw error;
  return profileFromRow(data, authUser);
}

function InteractionFX() {
  useEffect(() => {
    const click = (event) => {
      const target = event.target.closest("button, a, [data-motion]");
      if (!target || target.hasAttribute("disabled")) return;
      const rect = target.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "motion-ripple";
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      target.appendChild(ripple);
      target.classList.remove("motion-impact");
      void target.offsetWidth;
      target.classList.add("motion-impact");
      window.setTimeout(() => ripple.remove(), 720);
      window.setTimeout(() => target.classList.remove("motion-impact"), 420);
    };
    document.addEventListener("pointerdown", click, true);
    return () => document.removeEventListener("pointerdown", click, true);
  }, []);
  return null;
}

function Logo({ compact = false }) {
  return (
    <div className={compact ? "brand compact-brand" : "brand"}>
      <span className="brand-mark"><span>S</span></span>
      <span className="brand-copy">
        <strong>SUPER<span>NEX</span></strong>
        {!compact && <small>PREMIUM DISCORD SYSTEMS</small>}
      </span>
    </div>
  );
}

function PremiumScene({ mode = "app" }) {
  return (
    <div className={`premium-scene ${mode}`} aria-hidden="true">
      <div className="scene-vignette" />
      <div className="deep-space-gradient" />
      <div className="scene-grid" /><div className="scene-grid scene-grid-secondary" />
      <div className="scene-beam beam-a" /><div className="scene-beam beam-b" /><div className="scene-beam beam-c" />
      <div className="scene-orb orb-red" /><div className="scene-orb orb-violet" /><div className="scene-orb orb-cyan" />
      <div className="quantum-nebula nebula-a" /><div className="quantum-nebula nebula-b" /><div className="quantum-nebula nebula-c" />
      <div className="plasma-ribbon ribbon-a" /><div className="plasma-ribbon ribbon-b" /><div className="plasma-ribbon ribbon-c" />
      <div className="cosmic-lens lens-a" /><div className="cosmic-lens lens-b" />
      <div className="quantum-web"><i /><i /><i /><i /><i /><i /></div>
      <div className="data-rain">{Array.from({ length: 14 }).map((_, index) => <i key={index} style={{ left: `${3 + index * 7.2}%`, animationDelay: `${-index * .63}s`, animationDuration: `${7 + (index % 5) * 1.15}s` }} />)}</div>
      <div className="scene-meteors">{Array.from({ length: 14 }).map((_, index) => <i key={index} style={{ left: `${2 + ((index * 17) % 97)}%`, animationDelay: `${-index * .87}s`, animationDuration: `${5.2 + (index % 5) * 1.1}s` }} />)}</div>
      <div className="scene-stars star-depth-one">{Array.from({ length: 54 }).map((_, index) => <b key={index} style={{ left: `${(index * 29) % 100}%`, top: `${(index * 47) % 100}%`, animationDelay: `${-(index % 9) * .55}s`, animationDuration: `${3.2 + (index % 6) * .72}s` }} />)}</div>
      <div className="scene-stars star-depth-two">{Array.from({ length: 28 }).map((_, index) => <b key={index} style={{ left: `${(index * 41 + 9) % 100}%`, top: `${(index * 31 + 13) % 100}%`, animationDelay: `${-(index % 7) * .8}s`, animationDuration: `${5 + (index % 5) * .9}s` }} />)}</div>
      <div className="scene-runes"><span>01</span><span>NX</span><span>SEC</span><span>24/7</span><span>SYS</span></div>
    </div>
  );
}

function BootScreen() {
  return (
    <div className="boot-screen">
      <PremiumScene mode="boot" />
      <div className="boot-core">
        <div className="boot-logo"><span>S</span><i /><b /></div>
        <div className="boot-copy"><small>SUPERNEX SECURE NETWORK</small><strong>INITIALIZING COMMAND SYSTEM</strong></div>
        <div className="boot-progress"><i /></div>
        <div className="boot-status"><span>AUTH GATE</span><span>ORDER CLOUD</span><span>SECURITY CORE</span></div>
      </div>
    </div>
  );
}

function AuthGate({ onAuthenticated }) {
  if (!cloudEnabled && !demoEnabled) {
    return (
      <div className="auth-page setup-required-page">
        <style>{styles}</style>
        <PremiumScene mode="auth" />
        <section className="setup-required-card">
          <Logo />
          <span className="section-kicker">PRODUCTION CLOUD REQUIRED</span>
          <h1>CONNECT SUPABASE<br /><em>BEFORE PUBLISHING.</em></h1>
          <p>This production build intentionally blocks local demo accounts. Add the two Supabase environment variables, run the included database schema, and redeploy.</p>
          <div className="setup-code"><span>VITE_SUPABASE_URL</span><span>VITE_SUPABASE_PUBLISHABLE_KEY</span></div>
          <small>Read README.md and PUBLISH-CHECKLIST.md inside the project folder.</small>
        </section>
      </div>
    );
  }
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const update = (field, value) => {
    setError("");
    setNotice("");
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email || !password || (mode === "register" && !form.name.trim())) {
      setError("Complete every required field.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid Gmail or email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setBusy(true);
    try {
      if (cloudEnabled) {
        if (mode === "register") {
          const { data, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { name: form.name.trim() } },
          });
          if (authError) throw authError;
          if (!data.session) {
            setNotice("Account created. Check your email and confirm the verification link, then log in.");
            setMode("login");
            return;
          }
          const profile = await fetchCloudProfile(data.user);
          onAuthenticated(profile);
          return;
        }
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        const profile = await fetchCloudProfile(data.user);
        onAuthenticated(profile);
        return;
      }

      if (mode === "login" && email === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
        const admin = { id: "supernex-admin", name: "SUPERNEX Admin", email: ADMIN_EMAIL, role: "admin", discordUsername: "", discordServerName: "SUPERNEX", discordServerId: "" };
        writeStorage(DB_KEYS.session, { userId: admin.id, role: "admin" });
        onAuthenticated(admin);
        return;
      }

      const users = readStorage(DB_KEYS.users, []);
      const passwordHash = await hashPassword(password);
      if (mode === "register") {
        if (users.some((user) => user.email.toLowerCase() === email)) throw new Error("An account already exists with this email.");
        const user = { id: makeId("USR"), name: form.name.trim(), email, passwordHash, role: "customer", discordUsername: "", discordServerName: "", discordServerId: "", createdAt: new Date().toISOString() };
        writeStorage(DB_KEYS.users, [user, ...users]);
        writeStorage(DB_KEYS.session, { userId: user.id, role: user.role });
        onAuthenticated(user);
        return;
      }
      const user = users.find((entry) => entry.email.toLowerCase() === email);
      if (!user || user.passwordHash !== passwordHash) throw new Error("Incorrect email or password.");
      writeStorage(DB_KEYS.session, { userId: user.id, role: user.role });
      onAuthenticated(user);
    } catch (authError) {
      setError(authError?.message || "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <style>{styles}</style>
      <InteractionFX />
      <PremiumScene mode="auth" />
      <div className="auth-scanline" />

      <section className="auth-showcase">
        <Logo />
        <div className="auth-copy">
          <span className="auth-kicker"><i /> SECURE CUSTOMER ACCESS</span>
          <h1>ENTER THE<br /><em>SUPERNEX NETWORK.</em></h1>
          <p>Manage premium Discord bots, payment records, custom branding, activation status, and expiry dates from one protected command center.</p>
          <div className="auth-feature-grid">
            <div><span>⛨</span><strong>Account Security</strong><small>Private customer access</small></div>
            <div><span>◆</span><strong>Live Order Sync</strong><small>Realtime cloud updates</small></div>
            <div><span>⌁</span><strong>Bot Expiry</strong><small>License countdown status</small></div>
            <div><span>✦</span><strong>Custom Identity</strong><small>Brand every selected bot</small></div>
          </div>
        </div>
        <div className="auth-network-card">
          <span className="network-pulse" />
          <div><small>{cloudEnabled ? "SUPERNEX REALTIME CLOUD" : "SUPERNEX DEMO CLOUD"}</small><strong>{cloudEnabled ? "LIVE DATABASE CONNECTED" : "LOCAL PREVIEW MODE"}</strong></div>
          <b>{cloudEnabled ? "LIVE" : "DEMO"}</b>
        </div>
      </section>

      <section className="auth-panel-wrap">
        <form className="auth-panel" onSubmit={handleSubmit}>
          <div className="auth-panel-glow" /><div className="panel-corners"><i /><i /><i /><i /></div>
          <div className="auth-panel-crown"><span><i /> SECURE TERMINAL</span><b>{cloudEnabled ? "CLOUD" : "DEMO"}</b></div>
          <div className="auth-tabs">
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); setNotice(""); }}>LOGIN</button>
            <button type="button" className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); setNotice(""); }}>REGISTER</button>
          </div>
          <div className="auth-title"><span>{mode === "login" ? "WELCOME BACK" : "CREATE ACCOUNT"}</span><h2>{mode === "login" ? "Access your command center." : "Join the SUPERNEX network."}</h2><p>{mode === "login" ? "Enter your account details to continue." : "Create your profile to order and track bots in realtime."}</p></div>
          {mode === "register" && <label className="field-label"><span>FULL NAME</span><div className="input-shell"><b>◈</b><input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Your name" autoComplete="name" /></div></label>}
          <label className="field-label"><span>GMAIL / EMAIL</span><div className="input-shell"><b>@</b><input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="name@gmail.com" autoComplete="email" /></div></label>
          <label className="field-label"><span>PASSWORD</span><div className="input-shell"><b>⌁</b><input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Minimum 6 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} /><button type="button" className="password-toggle" onClick={() => setShowPassword((current) => !current)}>{showPassword ? "HIDE" : "SHOW"}</button></div></label>
          {error && <div className="auth-error">⚠ {error}</div>}
          {notice && <div className="auth-notice">✓ {notice}</div>}
          <button className="auth-submit" type="submit" disabled={busy}><span>{busy ? "PROCESSING..." : mode === "login" ? "ENTER DASHBOARD" : "CREATE MY ACCOUNT"}</span><b>↗</b></button>
          <p className="auth-security-note">Never share your bKash, Nagad, Binance OTP, PIN, or password.</p>
        </form>
      </section>
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`status-badge status-${String(status).toLowerCase().replace(/\s+/g, "-")}`}><i />{status}</span>;
}

function AccountDashboard({ user, orders, onUpdateProfile, onOpenStore }) {
  const [profile, setProfile] = useState({
    name: user.name || "",
    discordUsername: user.discordUsername || "",
    discordServerName: user.discordServerName || "",
    discordServerId: user.discordServerId || "",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setProfile({
      name: user.name || "",
      discordUsername: user.discordUsername || "",
      discordServerName: user.discordServerName || "",
      discordServerId: user.discordServerId || "",
    });
  }, [user]);

  const totalSpent = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const activeOrders = orders.filter((order) => order.status === "Active");
  const pendingOrders = orders.filter((order) => ["Pending", "Payment Review", "Processing"].includes(order.status));
  const profileCompletion = Math.round(([profile.name, profile.discordUsername, profile.discordServerName, profile.discordServerId].filter((value) => String(value || "").trim()).length / 4) * 100);
  const recentOrders = orders.slice(0, 4);
  const nextExpiry = activeOrders
    .filter((order) => order.expiryAt)
    .sort((a, b) => new Date(a.expiryAt) - new Date(b.expiryAt))[0];

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!profile.name.trim()) return;
    await onUpdateProfile({ ...profile, name: profile.name.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <section className="dashboard-page section-shell">
      <div className="dashboard-hero premium-inside-hero">
        <div className="dashboard-hero-copy">
          <span className="section-kicker">MIDNIGHT CUSTOMER COMMAND</span>
          <h1>WELCOME, <em>{user.name.split(" ")[0]?.toUpperCase()}</em></h1>
          <p>Manage your identity, orders, transactions, Discord server details, and active bot licenses from one encrypted control deck.</p>
          <div className="dashboard-access-tags"><span><i /> ACCOUNT VERIFIED</span><span>SNX CLOUD SYNC</span><span>LIVE LICENSE MONITOR</span></div>
        </div>
        <div className="dashboard-hero-side">
          <div className="dashboard-reactor" style={{ "--profile": `${profileCompletion}%` }}>
            <div className="reactor-rings"><i /><i /><i /></div>
            <div className="reactor-core"><strong>{profileCompletion}%</strong><small>PROFILE CORE</small></div>
          </div>
          <button className="primary-button" type="button" onClick={onOpenStore}>ORDER ANOTHER BOT <b>↗</b></button>
        </div>
      </div>

      <div className="stat-grid account-stat-grid">
        <div className="stat-card"><span>◆</span><small>TOTAL ORDERS</small><strong>{orders.length}</strong><p>All submitted purchases</p></div>
        <div className="stat-card"><span>⛨</span><small>ACTIVE BOTS</small><strong>{activeOrders.length}</strong><p>Currently activated licenses</p></div>
        <div className="stat-card"><span>⌁</span><small>IN PROGRESS</small><strong>{pendingOrders.length}</strong><p>Pending or processing</p></div>
        <div className="stat-card"><span>৳</span><small>TOTAL TRANSACTIONS</small><strong>{formatBDT(totalSpent)}</strong><p>BDT submitted through orders</p></div>
      </div>

      <div className="inside-overview-grid">
        <article className="panel-card live-activity-panel">
          <div className="panel-title compact-panel-title"><div><span>LIVE ACCOUNT ACTIVITY</span><h2>Recent command stream</h2></div><b>LIVE</b></div>
          <div className="activity-stream">
            {recentOrders.length === 0 ? (
              <div className="activity-empty"><i>◇</i><span>No order signals detected yet.</span></div>
            ) : recentOrders.map((order, index) => (
              <div className="activity-item" key={order.id} style={{ "--delay": `${index * 90}ms` }}>
                <span className={`activity-node node-${String(order.status).toLowerCase().replace(/\s+/g, "-")}`}><i /></span>
                <div><strong>{order.productName}</strong><small>{order.id} • {formatDate(order.createdAt, true)}</small></div>
                <StatusBadge status={order.status} />
              </div>
            ))}
          </div>
        </article>
        <article className="panel-card system-health-panel">
          <div className="panel-title compact-panel-title"><div><span>ACCOUNT SYSTEM HEALTH</span><h2>Security telemetry</h2></div><b>99.9</b></div>
          <div className="health-orbit"><div><strong>{activeOrders.length}</strong><small>ACTIVE</small></div><i /><i /><i /></div>
          <div className="health-bars">
            <div><span>PROFILE INTEGRITY <b>{profileCompletion}%</b></span><i><em style={{ width: `${profileCompletion}%` }} /></i></div>
            <div><span>ORDER CLOUD <b>{orders.length ? "SYNCED" : "STANDBY"}</b></span><i><em style={{ width: orders.length ? "92%" : "38%" }} /></i></div>
            <div><span>NEXT EXPIRY <b>{nextExpiry ? `${getDaysLeft(nextExpiry.expiryAt)}D` : "NONE"}</b></span><i><em style={{ width: nextExpiry ? "74%" : "24%" }} /></i></div>
          </div>
        </article>
      </div>

      <div className="dashboard-grid">
        <form className="panel-card profile-card" onSubmit={saveProfile}>
          <div className="panel-title"><div><span>ACCOUNT PROFILE</span><h2>Edit your information</h2></div><b>01</b></div>
          <label className="field-label"><span>DISPLAY NAME</span><div className="input-shell"><b>◈</b><input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div></label>
          <label className="field-label"><span>ACCOUNT EMAIL</span><div className="input-shell disabled"><b>@</b><input value={user.email} disabled /></div></label>
          <label className="field-label"><span>DISCORD USERNAME</span><div className="input-shell"><b>#</b><input value={profile.discordUsername} onChange={(e) => setProfile({ ...profile, discordUsername: e.target.value })} placeholder="zodiac_01" /></div></label>
          <label className="field-label"><span>DISCORD SERVER NAME</span><div className="input-shell"><b>◇</b><input value={profile.discordServerName} onChange={(e) => setProfile({ ...profile, discordServerName: e.target.value })} placeholder="My Community" /></div></label>
          <label className="field-label"><span>DISCORD SERVER ID</span><div className="input-shell"><b>ID</b><input value={profile.discordServerId} onChange={(e) => setProfile({ ...profile, discordServerId: e.target.value })} placeholder="123456789012345678" /></div></label>
          <button className="save-profile" type="submit">{saved ? "PROFILE SAVED ✓" : "SAVE PROFILE"}</button>
        </form>

        <div className="panel-card identity-card">
          <div className="panel-title"><div><span>MEMBER IDENTITY</span><h2>SUPERNEX customer card</h2></div><b>02</b></div>
          <div className="identity-visual">
            <div className="identity-logo">S</div>
            <div><small>AUTHORIZED CUSTOMER</small><strong>{user.name}</strong><span>{user.email}</span></div>
          </div>
          <dl>
            <div><dt>ACCOUNT ID</dt><dd>{user.id}</dd></div>
            <div><dt>DISCORD</dt><dd>{profile.discordUsername || "Not connected"}</dd></div>
            <div><dt>SERVER</dt><dd>{profile.discordServerName || "Not configured"}</dd></div>
            <div><dt>MEMBER SINCE</dt><dd>{formatDate(user.createdAt)}</dd></div>
          </dl>
          <a href={STORE.discordUrl} target="_blank" rel="noreferrer" className="discord-support-card"><span>JOIN SUPPORT SERVER</span><b>↗</b></a>
        </div>
      </div>

      <div className="panel-card transactions-card">
        <div className="panel-title wide-title"><div><span>TRANSACTION HISTORY</span><h2>Your submitted orders</h2></div><b>{orders.length.toString().padStart(2, "0")}</b></div>
        {orders.length === 0 ? (
          <div className="empty-state"><span>◇</span><h3>No transactions yet</h3><p>Your submitted bot orders will appear here.</p><button type="button" onClick={onOpenStore}>VIEW BOT STORE</button></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ORDER</th><th>PRODUCT</th><th>PAYMENT</th><th>AMOUNT</th><th>STATUS</th><th>SUBMITTED</th></tr></thead>
              <tbody>{orders.map((order) => (
                <tr key={order.id}>
                  <td><strong>{order.id}</strong><small>{order.transactionId}</small></td>
                  <td><strong>{order.productName}</strong><small>{order.planLabel}{order.customBranding ? ` • ${order.brandName || "Custom branding"}` : ""}</small></td>
                  <td><strong>{order.paymentMethod}</strong><small>{order.senderAccount}</small></td>
                  <td><strong>৳{formatBDT(order.total)}</strong><small>BDT</small></td>
                  <td><StatusBadge status={order.status} /></td>
                  <td><strong>{formatDate(order.createdAt)}</strong><small>{formatDate(order.createdAt, true)}</small></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel-card licenses-card">
        <div className="panel-title wide-title"><div><span>BOT LICENSES</span><h2>Expiry and activation status</h2></div><b>{activeOrders.length.toString().padStart(2, "0")}</b></div>
        {orders.length === 0 ? (
          <div className="empty-state mini"><span>⌁</span><h3>No licenses found</h3><p>An activated bot license will show its expiry countdown here.</p></div>
        ) : (
          <div className="license-grid">
            {orders.map((order, index) => {
              const daysLeft = getDaysLeft(order.expiryAt);
              const life = getLicenseLife(order);
              return (
                <article className="license-card elite-license-card" key={order.id} style={{ "--license-delay": `${index * 80}ms`, "--life": `${life.percent}%` }}>
                  <div className="license-top"><span>{products.find((item) => item.id === order.productId)?.icon || "◆"}</span><StatusBadge status={order.status} /></div>
                  <h3>{order.productName}</h3>
                  <p>{order.planLabel}{order.customBranding ? ` • Branded as ${order.brandName || "Custom"}` : ""}</p>
                  <div className="license-core-row">
                    <div className="license-expiry-ring"><div><strong>{life.days === null ? "--" : life.days}</strong><small>{life.days === null ? "WAIT" : "DAYS"}</small></div></div>
                    <div className="license-signal"><span>LICENSE SIGNAL <b>{order.status === "Active" ? "STABLE" : order.status.toUpperCase()}</b></span><i><em /></i><small>{life.percent}% remaining lifecycle</small></div>
                  </div>
                  <div className="license-meter"><i style={{ width: `${life.percent}%` }} /></div>
                  <div className="license-details">
                    <div><small>ACTIVATED</small><strong>{formatDate(order.activatedAt)}</strong></div>
                    <div><small>EXPIRY DATE</small><strong>{formatDate(order.expiryAt)}</strong></div>
                    <div><small>TIME LEFT</small><strong>{daysLeft === null ? "Waiting" : daysLeft > 0 ? `${daysLeft} days` : "Expired"}</strong></div>
                  </div>
                  {order.adminNote && <div className="admin-note"><b>ADMIN NOTE</b><span>{order.adminNote}</span></div>}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function AdminDashboard({ orders, users, onUpdateOrder, onDeleteOrder }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    const next = {};
    orders.forEach((order) => {
      next[order.id] = {
        status: order.status,
        expiryAt: order.expiryAt ? order.expiryAt.slice(0, 10) : "",
        adminNote: order.adminNote || "",
      };
    });
    setDrafts(next);
  }, [orders]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "All" || order.status === statusFilter;
      const haystack = `${order.id} ${order.userName} ${order.email} ${order.productName} ${order.transactionId} ${order.discordUsername} ${order.discordServerName}`.toLowerCase();
      return matchesStatus && (!needle || haystack.includes(needle));
    });
  }, [orders, search, statusFilter]);

  const totalRevenue = orders.filter((order) => !["Rejected"].includes(order.status)).reduce((sum, order) => sum + Number(order.total || 0), 0);
  const activeCount = orders.filter((order) => order.status === "Active").length;
  const reviewCount = orders.filter((order) => ["Pending", "Payment Review"].includes(order.status)).length;
  const statusCounts = ORDER_STATUSES.reduce((result, status) => ({ ...result, [status]: orders.filter((order) => order.status === status).length }), {});

  const updateDraft = (orderId, field, value) => {
    setDrafts((current) => ({ ...current, [orderId]: { ...current[orderId], [field]: value } }));
  };

  const saveOrder = (order) => {
    const draft = drafts[order.id] || {};
    const wasActive = order.status === "Active";
    const becomingActive = draft.status === "Active" && !wasActive;
    let activatedAt = order.activatedAt || null;
    let expiryAt = draft.expiryAt ? new Date(`${draft.expiryAt}T23:59:59`).toISOString() : order.expiryAt || null;

    if (becomingActive) {
      activatedAt = new Date().toISOString();
      if (!expiryAt) expiryAt = addMonths(activatedAt, order.months);
    }

    onUpdateOrder(order.id, {
      status: draft.status || order.status,
      expiryAt,
      activatedAt,
      adminNote: draft.adminNote || "",
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <section className="admin-page section-shell">
      <div className="admin-hero premium-inside-hero">
        <div><span className="section-kicker">MIDNIGHT ROOT CONTROL</span><h1>ADMIN <em>ORDER COMMAND.</em></h1><p>Review payments, control order status, activate licenses, assign expiry dates, and communicate notes to customers through the live operations matrix.</p><div className="dashboard-access-tags"><span><i /> ROOT AUTHORITY</span><span>DATABASE LINKED</span><span>ORDER FEED LIVE</span></div></div>
        <div className="admin-hero-radar radar-v2">
          <div className="radar-halo" />
          <div className="radar-grid" />
          <div className="radar-ring radar-ring-a" /><div className="radar-ring radar-ring-b" /><div className="radar-ring radar-ring-c" />
          <div className="radar-sweep" /><div className="radar-sweep radar-sweep-secondary" />
          <div className="radar-beam" />
          <span className="radar-coordinate coordinate-a">N-12</span><span className="radar-coordinate coordinate-b">Q-07</span>
          <div className="radar-core"><span>SCANNING</span><strong>{reviewCount}</strong><small>QUEUE SIGNALS</small></div>
          <i className="radar-blip blip-a" /><i className="radar-blip blip-b" /><i className="radar-blip blip-c" /><i className="radar-blip blip-d" /><i className="radar-blip blip-e" />
        </div>
        <div className="admin-live"><i /> ADMIN SYSTEM ONLINE</div>
      </div>

      <div className="stat-grid admin-stat-grid">
        <div className="stat-card"><span>◆</span><small>ALL ORDERS</small><strong>{orders.length}</strong><p>Across every customer</p></div>
        <div className="stat-card"><span>⌁</span><small>NEEDS REVIEW</small><strong>{reviewCount}</strong><p>Pending payment checks</p></div>
        <div className="stat-card"><span>⛨</span><small>ACTIVE LICENSES</small><strong>{activeCount}</strong><p>Currently deployed bots</p></div>
        <div className="stat-card"><span>৳</span><small>ORDER VALUE</small><strong>{formatBDT(totalRevenue)}</strong><p>BDT excluding rejected orders</p></div>
      </div>

      <div className="admin-command-matrix panel-card">
        <div className="matrix-head"><div><span>LIVE ORDER PIPELINE</span><strong>Operational command matrix</strong></div><b>{orders.length.toString().padStart(2, "0")} SIGNALS</b></div>
        <div className="matrix-stages">
          {ORDER_STATUSES.map((status, index) => (
            <button type="button" key={status} className={statusFilter === status ? "active" : ""} onClick={() => setStatusFilter(statusFilter === status ? "All" : status)}>
              <i style={{ "--stage-delay": `${index * 120}ms` }} /><span>{status}</span><strong>{statusCounts[status] || 0}</strong>
            </button>
          ))}
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, customer, transaction ID..." /></div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option>All</option>{ORDER_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
        <span className="result-count">{filtered.length} RESULTS</span>
      </div>

      {filtered.length === 0 ? (
        <div className="panel-card empty-state"><span>◇</span><h3>No matching orders</h3><p>New customer orders will appear in this admin panel.</p></div>
      ) : (
        <div className="admin-order-list">
          {filtered.map((order, orderIndex) => {
            const draft = drafts[order.id] || { status: order.status, expiryAt: "", adminNote: "" };
            const statusStep = getStatusStep(order.status);
            return (
              <article className="admin-order-card elite-admin-card" key={order.id} style={{ "--order-delay": `${orderIndex * 70}ms` }}>
                <div className="admin-order-head">
                  <div className="order-id-block"><span>{products.find((item) => item.id === order.productId)?.icon || "◆"}</span><div><small>ORDER ID</small><strong>{order.id}</strong><p>{formatDate(order.createdAt, true)}</p></div></div>
                  <StatusBadge status={order.status} />
                  <div className="admin-order-price"><small>TOTAL</small><strong>৳{formatBDT(order.total)}</strong></div>
                </div>

                <div className={`order-stage-line ${["Rejected", "Expired"].includes(order.status) ? "terminal-stage" : ""}`}>
                  {["PAYMENT", "VERIFY", "DEPLOY", "ACTIVE"].map((stage, index) => <div className={index + 1 <= statusStep ? "complete" : ""} key={stage}><i><b /></i><span>{stage}</span></div>)}
                </div>

                <div className="admin-order-body">
                  <div className="order-information">
                    <div className="info-group"><small>CUSTOMER</small><strong>{order.userName}</strong><span>{order.email}</span></div>
                    <div className="info-group"><small>DISCORD PROFILE</small><strong>{order.discordUsername || "Not provided"}</strong><span>{order.discordServerName || "No server name"}</span></div>
                    <div className="info-group"><small>SERVER ID</small><strong>{order.discordServerId || "Not provided"}</strong><span>Customer server</span></div>
                    <div className="info-group"><small>PRODUCT</small><strong>{order.productName}</strong><span>{order.planLabel}{order.customBranding ? ` • Brand: ${order.brandName || "Custom"}` : ""}</span></div>
                    <div className="info-group"><small>PAYMENT</small><strong>{order.paymentMethod}</strong><span>Sender: {order.senderAccount}</span></div>
                    <div className="info-group transaction-highlight"><small>TRANSACTION ID</small><strong>{order.transactionId}</strong><button type="button" onClick={() => copyText(order.transactionId)}>COPY</button></div>
                  </div>

                  <div className="admin-controls">
                    <label><span>ORDER STATUS</span><select value={draft.status} onChange={(e) => updateDraft(order.id, "status", e.target.value)}>{ORDER_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
                    <label><span>EXPIRY DATE</span><input type="date" value={draft.expiryAt} onChange={(e) => updateDraft(order.id, "expiryAt", e.target.value)} /></label>
                    <label className="admin-note-field"><span>ADMIN NOTE FOR CUSTOMER</span><textarea value={draft.adminNote} onChange={(e) => updateDraft(order.id, "adminNote", e.target.value)} placeholder="Example: Payment verified. Setup scheduled for tonight." /></label>
                    <div className="quick-command-row"><span>QUICK COMMAND</span><button type="button" onClick={() => updateDraft(order.id, "status", "Payment Review")}>VERIFY</button><button type="button" onClick={() => updateDraft(order.id, "status", "Processing")}>DEPLOY</button><button type="button" onClick={() => updateDraft(order.id, "status", "Active")}>ACTIVATE</button><button type="button" className="danger" onClick={() => updateDraft(order.id, "status", "Rejected")}>REJECT</button></div>
                    <div className="admin-control-actions"><button type="button" className="save-order-button" onClick={() => saveOrder(order)}>SAVE CHANGES</button><button type="button" className="delete-order-button" onClick={() => { if (window.confirm(`Delete ${order.id}?`)) onDeleteOrder(order.id); }}>DELETE</button></div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="panel-card users-panel">
        <div className="panel-title wide-title"><div><span>REGISTERED CUSTOMERS</span><h2>User accounts</h2></div><b>{users.length.toString().padStart(2, "0")}</b></div>
        <div className="user-grid">
          {users.length === 0 ? <p className="muted-text">No customer account has registered yet.</p> : users.map((customer) => {
            const customerOrders = orders.filter((order) => order.userId === customer.id);
            return <div className="user-card" key={customer.id}><span>{customer.name.slice(0, 1).toUpperCase()}</span><div><strong>{customer.name}</strong><small>{customer.email}</small><p>{customer.discordUsername || "No Discord username"} • {customerOrders.length} orders</p></div></div>;
          })}
        </div>
      </div>
    </section>
  );
}

function Storefront({ user, onOpenAccount, onCreateOrder }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [billing, setBilling] = useState("1");
  const [paymentMethod, setPaymentMethod] = useState("bkash");
  const [customBranding, setCustomBranding] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ brandName: "", senderAccount: "", transactionId: "" });

  const categories = useMemo(() => ["All", ...new Set(products.map((product) => product.type))], []);
  const filteredProducts = activeCategory === "All" ? products : products.filter((product) => product.type === activeCategory);
  const selectedPlan = billingPlans.find((plan) => plan.id === billing);
  const selectedPayment = paymentMethods.find((method) => method.id === paymentMethod);
  const licensePrice = selectedProduct ? selectedProduct.price * selectedPlan.multiplier : 0;
  const finalPrice = licensePrice + (customBranding ? BRANDING_PRICE : 0);

  useEffect(() => {
    if (!selectedProduct) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (event) => event.key === "Escape" && setSelectedProduct(null);
    window.addEventListener("keydown", close);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", close); };
  }, [selectedProduct]);

  const openOrder = (product) => {
    setSelectedProduct(product);
    setBilling("1");
    setPaymentMethod("bkash");
    setCustomBranding(false);
    setForm({ brandName: "", senderAccount: "", transactionId: "" });
    setError("");
  };

  const submitOrder = async () => {
    if (!form.senderAccount.trim() || !form.transactionId.trim()) {
      setError("Enter the sender account and transaction ID after payment.");
      return;
    }
    if (customBranding && !form.brandName.trim()) {
      setError("Enter the requested custom bot or brand name.");
      return;
    }
    const order = {
      id: makeId("ORD"),
      userId: user.id,
      userName: user.name,
      email: user.email,
      discordUsername: user.discordUsername || "",
      discordServerName: user.discordServerName || "",
      discordServerId: user.discordServerId || "",
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      planId: selectedPlan.id,
      planLabel: selectedPlan.label,
      months: selectedPlan.months,
      licensePrice: Math.round(licensePrice),
      customBranding,
      brandingPrice: customBranding ? BRANDING_PRICE : 0,
      brandName: customBranding ? form.brandName.trim() : "",
      total: Math.round(finalPrice),
      paymentMethod: selectedPayment.name,
      paymentAccount: selectedPayment.account,
      senderAccount: form.senderAccount.trim(),
      transactionId: form.transactionId.trim(),
      status: "Pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      activatedAt: null,
      expiryAt: null,
      adminNote: "",
    };
    try {
      await onCreateOrder(order);
    } catch (submitError) {
      setError(submitError?.message || "Could not submit this order. Please try again.");
      return;
    }
    const summary = [
      "SUPERNEX BOT ORDER",
      `Order: ${order.id}`,
      `Product: ${order.productName}`,
      `Plan: ${order.planLabel}`,
      `Branding: ${order.customBranding ? `${order.brandName} (+৳100)` : "No"}`,
      `Total: ৳${formatBDT(order.total)} BDT`,
      `Customer: ${order.userName}`,
      `Email: ${order.email}`,
      `Discord: ${order.discordUsername || "Not provided"}`,
      `Server: ${order.discordServerName || "Not provided"}`,
      `Payment: ${order.paymentMethod}`,
      `Transaction ID: ${order.transactionId}`,
    ].join("\n");
    await copyText(summary);
    setCopied(true);
    setTimeout(() => { setSelectedProduct(null); setCopied(false); }, 1300);
  };

  return (
    <>
      <section className="hero section-shell" id="home">
        <div className="hero-copy">
          <div className="hero-edition"><span>◆</span> MIDNIGHT QUANTUM NETWORK <b>LEVEL // ULTRA</b></div>
          <div className="eyebrow"><span className="status-light" /> LOGGED IN AS {user.name.toUpperCase()}</div>
          <h1>CONTROL THE SERVER.<span>COMMAND THE SYSTEM.</span></h1>
          <p className="hero-text">Elite Discord security, moderation, voice protection, ticketing, music, custom branding, and complete customer tracking under one premium network.</p>
          <div className="hero-actions"><button className="primary-button" type="button" onClick={() => document.getElementById("bots")?.scrollIntoView({ behavior: "smooth" })}>EXPLORE BOT STORE <b>↗</b></button><button className="secondary-button" type="button" onClick={onOpenAccount}>MY DASHBOARD</button></div>
          <div className="hero-trust"><div><strong>6</strong><span>Premium systems</span></div><div><strong>+৳100</strong><span>Custom branding</span></div><div><strong>24/7</strong><span>Discord support</span></div></div>
        </div>

        <div className="hero-visual">
          <div className="quantum-scan-shell">
            <div className="scanner-ring ring-one" /><div className="scanner-ring ring-two" /><div className="scanner-ring ring-three" />
            <div className="scanner-orbit scanner-orbit-a"><i /></div><div className="scanner-orbit scanner-orbit-b"><i /></div>
            <div className="scanner-line" /><div className="scanner-pulse" />
            <span className="scan-target target-a" /><span className="scan-target target-b" /><span className="scan-target target-c" />
          </div>
          <div className="visual-crown"><i /> QUANTUM SECURITY CLOUD <b>LIVE</b></div>
          <div className="core-shield"><div className="shield-inner"><span className="shield-symbol">S</span><small>SUPERNEX CORE</small></div></div>
          <div className="floating-card card-security"><span>⛨</span><div><small>THREAT ENGINE</small><strong>PROTECTED</strong></div></div>
          <div className="floating-card card-voice"><span>⌁</span><div><small>ACCOUNT SYSTEM</small><strong>ONLINE</strong></div></div>
          <div className="floating-card card-stock"><span>◆</span><div><small>ORDER CONTROL</small><strong>CONNECTED</strong></div></div>
          <div className="floating-card card-branding"><span>✦</span><div><small>CUSTOM BRANDING</small><strong>+৳100</strong></div></div>
          <div className="hero-hud hud-left"><small>ENCRYPTION</small><strong>AES-256</strong><i /></div>
          <div className="hero-hud hud-right"><small>LATENCY</small><strong>08 MS</strong><i /></div>
          <div className="hero-console"><div><span><i /> LIVE SECURITY FEED</span><b>SNX//CORE</b></div><p><em>›</em> Anti-nuke shield initialized</p><p><em>›</em> Order account linked</p><p><em>›</em> Discord gateway protected</p></div>
        </div>
      </section>

      <section className="ticker"><div className="ticker-track">{[0, 1].map((group) => <div className="ticker-group" key={group}><span>ANTI-NUKE</span><i>✦</i><span>ANTI-LOUDER</span><i>✦</i><span>ACCOUNT DASHBOARD</span><i>✦</i><span>TRANSACTION TRACKING</span><i>✦</i><span>BOT EXPIRY</span><i>✦</i><span>CUSTOM BRANDING</span><i>✦</i></div>)}</div></section>

      <div className="premium-divider section-shell"><span>SUPERNEX</span><i /><b>ELITE AUTOMATION INFRASTRUCTURE</b><i /><span>2026</span></div>
      <section className="products-section section-shell" id="bots">
        <div className="section-heading"><div><span className="section-kicker">BOT INVENTORY</span><h2>CHOOSE YOUR <em>WEAPON.</em></h2></div><p>Select a system, complete payment, and submit the transaction. Your order will immediately appear in your account and the admin control panel.</p></div>
        <div className="category-row">{categories.map((category) => <button key={category} className={activeCategory === category ? "category active" : "category"} type="button" onClick={() => setActiveCategory(category)}>{category}</button>)}</div>
        <div className="product-grid">{filteredProducts.map((product) => (
          <article className={`${product.featured ? "product-card featured" : "product-card"} product-${product.id}`} data-motion key={product.id} style={{ "--accent": product.accent, "--accent2": product.accent2 }}>
            <div className="card-top-line" /><div className="card-shine" /><div className="product-rank">{product.featured ? "ELITE" : "PRO"}</div>
            <div className="product-head"><div className="product-icon"><span>{product.icon}</span></div><div className="stock-badge"><i /> {product.stock} IN STOCK</div></div>
            <span className="product-label">{product.label}</span><h3>{product.name}</h3><p>{product.description}</p>
            <ul>{product.features.map((feature) => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
            <div className="product-branding-chip"><span>✦</span><div><strong>CUSTOM BRANDING</strong><small>Name • Avatar • Status</small></div><b>+৳100</b></div>
            <div className="product-footer"><div className="price-block"><small>STARTING AT</small><div><strong>৳{formatBDT(product.price)}</strong><span>/month</span></div><del>৳{formatBDT(product.oldPrice)}</del></div><button type="button" onClick={() => openOrder(product)}>ORDER <span>↗</span></button></div>
          </article>
        ))}</div>
      </section>

      <section className="account-promo section-shell">
        <div className="account-promo-copy"><span className="section-kicker">SMART CUSTOMER SYSTEM</span><h2>EVERY ORDER.<br /><em>ONE COMMAND CENTER.</em></h2><p>Update your identity, save Discord server details, review transactions, read admin notes, and see exactly when each bot license expires.</p><button className="primary-button" type="button" onClick={onOpenAccount}>OPEN MY ACCOUNT <b>↗</b></button></div>
        <div className="account-preview">
          <div className="preview-header"><div><i /><span>SUPERNEX CUSTOMER PANEL</span></div><b>LIVE</b></div>
          <div className="preview-stats"><div><small>ACTIVE BOTS</small><strong>03</strong></div><div><small>PENDING</small><strong>01</strong></div><div><small>NEXT EXPIRY</small><strong>28 DAYS</strong></div></div>
          <div className="preview-order"><span>⛨</span><div><strong>SUPERNEX GUARD</strong><small>Payment verified • Active</small></div><b>ACTIVE</b></div>
          <div className="preview-order"><span>⌁</span><div><strong>SUPERNEX ANTI-LOUDER</strong><small>Transaction submitted</small></div><b className="pending-text">PENDING</b></div>
        </div>
      </section>

      {selectedProduct && (
        <div className="modal-backdrop" style={{ "--accent": selectedProduct.accent, "--accent2": selectedProduct.accent2 }} onMouseDown={(event) => event.target === event.currentTarget && setSelectedProduct(null)}>
          <div className="checkout-modal" style={{ "--accent": selectedProduct.accent, "--accent2": selectedProduct.accent2 }}>
            <button className="modal-close" type="button" onClick={() => setSelectedProduct(null)}>×</button>
            <div className="checkout-head"><span className="checkout-icon" style={{ "--accent": selectedProduct.accent }}>{selectedProduct.icon}</span><div><small>SECURE ORDER CHECKOUT</small><h2>{selectedProduct.name}</h2><p>Your account and Discord profile will be attached automatically.</p></div></div>

            <div className="checkout-grid">
              <div className="checkout-main">
                <div className="checkout-block"><span className="block-label">01 — SELECT LICENSE</span><div className="plan-grid">{billingPlans.map((plan) => <button type="button" key={plan.id} className={billing === plan.id ? "plan active" : "plan"} onClick={() => setBilling(plan.id)}><strong>{plan.label}</strong><small>{plan.note}</small><b>৳{formatBDT(selectedProduct.price * plan.multiplier)}</b></button>)}</div></div>
                <div className="checkout-block"><span className="block-label">02 — CUSTOM BRANDING</span><button type="button" className={customBranding ? "branding-toggle active" : "branding-toggle"} onClick={() => setCustomBranding((current) => !current)}><span>{customBranding ? "✓" : "✦"}</span><div><strong>Add custom bot identity</strong><small>Custom name, avatar, activity status and branded command identity.</small></div><b>+৳100</b></button>{customBranding && <label className="field-label"><span>REQUESTED BOT / BRAND NAME</span><div className="input-shell"><b>✦</b><input value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} placeholder="Example: ZODIAC GUARD" /></div></label>}</div>
                <div className="checkout-block"><span className="block-label">03 — PAYMENT METHOD</span><div className="payment-tabs">{paymentMethods.map((method) => <button type="button" key={method.id} className={paymentMethod === method.id ? `payment-tab active ${method.id}` : `payment-tab ${method.id}`} onClick={() => setPaymentMethod(method.id)}><strong>{method.name}</strong><small>{method.badge}</small></button>)}</div><div className={`payment-account ${selectedPayment.id}`}><div><small>{selectedPayment.instruction.toUpperCase()} TO</small><strong>{selectedPayment.account}</strong><span>{selectedPayment.accountLabel}</span></div><button type="button" onClick={() => copyText(selectedPayment.account)}>COPY</button></div></div>
                <div className="checkout-block"><span className="block-label">04 — SUBMIT PAYMENT DETAILS</span><div className="checkout-fields"><label className="field-label"><span>SENDER NUMBER / BINANCE ACCOUNT</span><div className="input-shell"><b>◇</b><input value={form.senderAccount} onChange={(e) => setForm({ ...form, senderAccount: e.target.value })} placeholder="Account used for payment" /></div></label><label className="field-label"><span>TRANSACTION ID</span><div className="input-shell"><b>ID</b><input value={form.transactionId} onChange={(e) => setForm({ ...form, transactionId: e.target.value })} placeholder="Enter payment transaction ID" /></div></label></div><p className="payment-warning">Never enter or share an OTP, PIN, password, or verification code.</p></div>
                {error && <div className="auth-error">⚠ {error}</div>}
              </div>

              <aside className="order-summary"><span>ORDER SUMMARY</span><div className="summary-product"><i style={{ "--accent": selectedProduct.accent }}>{selectedProduct.icon}</i><div><strong>{selectedProduct.name}</strong><small>{selectedPlan.label}</small></div></div><dl><div><dt>License</dt><dd>৳{formatBDT(licensePrice)}</dd></div><div><dt>Custom branding</dt><dd>{customBranding ? `৳${BRANDING_PRICE}` : "Not selected"}</dd></div><div><dt>Payment</dt><dd>{selectedPayment.name}</dd></div><div><dt>Customer</dt><dd>{user.name}</dd></div></dl><div className="summary-total"><span>TOTAL</span><strong>৳{formatBDT(finalPrice)}</strong><small>BDT</small></div><button className="submit-order" type="button" onClick={submitOrder}>{copied ? "ORDER SUBMITTED ✓" : "SUBMIT ORDER"}<b>↗</b></button><p>After submission, the order appears in your account and admin panel.</p></aside>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState(() => cloudEnabled ? [] : readStorage(DB_KEYS.users, []));
  const [orders, setOrders] = useState(() => cloudEnabled ? [] : readStorage(DB_KEYS.orders, []));
  const [view, setView] = useState("store");
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [cloudLoading, setCloudLoading] = useState(cloudEnabled);
  const [cloudState, setCloudState] = useState(cloudEnabled ? "CONNECTING" : "DEMO");
  const [booting, setBooting] = useState(() => !sessionStorage.getItem("supernex_boot_seen"));

  useEffect(() => {
    if (!booting) return undefined;
    const timer = setTimeout(() => {
      sessionStorage.setItem("supernex_boot_seen", "1");
      setBooting(false);
    }, 1850);
    return () => clearTimeout(timer);
  }, [booting]);

  const refreshCloudData = async (profile) => {
    if (!cloudEnabled || !profile) return;
    const orderQuery = supabase.from("orders").select("*").order("created_at", { ascending: false });
    const { data: orderRows, error: orderError } = profile.role === "admin" ? await orderQuery : await orderQuery.eq("user_id", profile.id);
    if (orderError) throw orderError;
    setOrders((orderRows || []).map(orderFromRow));
    if (profile.role === "admin") {
      const { data: profileRows, error: profileError } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (profileError) throw profileError;
      setUsers((profileRows || []).map((row) => profileFromRow(row)));
    }
    setCloudState("LIVE");
  };

  useEffect(() => {
    if (!cloudEnabled) {
      if (!demoEnabled) return undefined;
      const session = readStorage(DB_KEYS.session, null);
      if (session?.role === "admin" && session.userId === "supernex-admin") {
        setCurrentUser({ id: "supernex-admin", name: "SUPERNEX Admin", email: ADMIN_EMAIL, role: "admin", discordUsername: "", discordServerName: "SUPERNEX", discordServerId: "" });
        setView("admin");
      } else if (session) {
        const savedUsers = readStorage(DB_KEYS.users, []);
        const user = savedUsers.find((entry) => entry.id === session.userId);
        if (user) setCurrentUser(user);
      }
      return undefined;
    }

    let alive = true;
    const syncSession = async (session) => {
      if (!alive) return;
      if (!session?.user) {
        setCurrentUser(null);
        setOrders([]);
        setUsers([]);
        setCloudLoading(false);
        setCloudState("READY");
        return;
      }
      try {
        setCloudState("SYNCING");
        const profile = await fetchCloudProfile(session.user);
        if (!alive) return;
        setCurrentUser(profile);
        setView(profile.role === "admin" ? "admin" : "store");
        await refreshCloudData(profile);
      } catch (error) {
        console.error("Cloud session sync failed", error);
        setCloudState("ERROR");
      } finally {
        if (alive) setCloudLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => syncSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => syncSession(session), 0);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!cloudEnabled || !currentUser) return undefined;
    const channel = supabase
      .channel(`supernex-live-${currentUser.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        window.setTimeout(() => refreshCloudData(currentUser).catch((error) => console.error(error)), 0);
      });
    if (currentUser.role === "admin") {
      channel.on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        window.setTimeout(() => refreshCloudData(currentUser).catch((error) => console.error(error)), 0);
      });
    }
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") setCloudState("LIVE");
      if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) setCloudState("RECONNECTING");
    });
    return () => { supabase.removeChannel(channel); };
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => { if (!cloudEnabled) writeStorage(DB_KEYS.users, users); }, [users]);
  useEffect(() => { if (!cloudEnabled) writeStorage(DB_KEYS.orders, orders); }, [orders]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };

  const handleAuthenticated = async (user) => {
    setCurrentUser(user);
    if (cloudEnabled) {
      setCloudLoading(true);
      try { await refreshCloudData(user); } finally { setCloudLoading(false); }
    } else {
      setUsers(readStorage(DB_KEYS.users, []));
    }
    setView(user.role === "admin" ? "admin" : "store");
  };

  const logout = async () => {
    if (cloudEnabled) await supabase.auth.signOut();
    else localStorage.removeItem(DB_KEYS.session);
    setCurrentUser(null);
    setOrders([]);
    setUsers([]);
    setView("store");
  };

  const updateProfile = async (updates) => {
    if (cloudEnabled) {
      const payload = {
        name: updates.name,
        discord_username: updates.discordUsername || "",
        discord_server_name: updates.discordServerName || "",
        discord_server_id: updates.discordServerId || "",
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await supabase.from("profiles").update(payload).eq("id", currentUser.id).select("*").single();
      if (error) throw error;
      const updatedUser = profileFromRow(data);
      setCurrentUser(updatedUser);
      showToast("Profile synced to the realtime cloud.");
      return;
    }
    const updatedUser = { ...currentUser, ...updates };
    setCurrentUser(updatedUser);
    setUsers((current) => current.map((user) => user.id === updatedUser.id ? updatedUser : user));
    setOrders((current) => current.map((order) => order.userId === updatedUser.id ? { ...order, userName: updatedUser.name, discordUsername: updatedUser.discordUsername, discordServerName: updatedUser.discordServerName, discordServerId: updatedUser.discordServerId } : order));
    showToast("Profile updated successfully.");
  };

  const createOrder = async (order) => {
    if (cloudEnabled) {
      const { data, error } = await supabase.from("orders").insert(orderToRow(order)).select("*").single();
      if (error) throw error;
      setOrders((current) => [orderFromRow(data), ...current.filter((item) => item.id !== order.id)]);
      showToast("Order submitted to the live admin queue.");
      return;
    }
    setOrders((current) => [order, ...current]);
    showToast("Order submitted and added to your account.");
  };

  const updateOrder = async (orderId, updates) => {
    if (cloudEnabled) {
      const target = orders.find((order) => order.id === orderId);
      const { error } = await supabase.from("orders").update(orderUpdatesToRow(updates)).eq("id", target?._dbId || orderId);
      if (error) throw error;
      setOrders((current) => current.map((order) => order.id === orderId ? { ...order, ...updates } : order));
      showToast("Order changes broadcast to the customer.");
      return;
    }
    setOrders((current) => current.map((order) => order.id === orderId ? { ...order, ...updates } : order));
    showToast("Order changes saved.");
  };

  const deleteOrder = async (orderId) => {
    if (cloudEnabled) {
      const target = orders.find((order) => order.id === orderId);
      const { error } = await supabase.from("orders").delete().eq("id", target?._dbId || orderId);
      if (error) throw error;
    }
    setOrders((current) => current.filter((order) => order.id !== orderId));
    showToast("Order deleted.");
  };

  if (booting || cloudLoading) return <><style>{styles}</style><BootScreen /></>;
  if (!currentUser) return <AuthGate onAuthenticated={handleAuthenticated} />;

  const customerOrders = currentUser.role === "admin" ? orders : orders.filter((order) => order.userId === currentUser.id);
  const goTo = (nextView) => {
    setView(nextView);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="sn-app" onPointerMove={(event) => { event.currentTarget.style.setProperty("--mouse-x", `${event.clientX}px`); event.currentTarget.style.setProperty("--mouse-y", `${event.clientY}px`); }}>
      <style>{styles}</style>
      <InteractionFX />
      <PremiumScene mode="app" />
      <div className="cursor-aura"><i /></div><div className="noise" />

      <header className="navbar">
        <button className="brand-button" type="button" onClick={() => goTo(currentUser.role === "admin" ? "admin" : "store")}><Logo /></button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          {currentUser.role !== "admin" && <><button type="button" className={view === "store" ? "active" : ""} onClick={() => goTo("store")}>Store</button><button type="button" className={view === "account" ? "active" : ""} onClick={() => goTo("account")}>My Account</button></>}
          {currentUser.role === "admin" && <button type="button" className={view === "admin" ? "active" : ""} onClick={() => goTo("admin")}>Admin Panel</button>}
          <a href={STORE.discordUrl} target="_blank" rel="noreferrer">Discord Support</a>
        </nav>
        <div className="user-nav">
          <button className="user-pill" type="button" onClick={() => goTo(currentUser.role === "admin" ? "admin" : "account")}><span>{currentUser.name.slice(0, 1).toUpperCase()}</span><div><strong>{currentUser.name}</strong><small>{currentUser.role === "admin" ? "ADMINISTRATOR" : "CUSTOMER ACCOUNT"}</small></div></button>
          <button className="logout-button" type="button" onClick={logout}>LOGOUT</button>
          <button className="menu-button" type="button" onClick={() => setMenuOpen((current) => !current)}>{menuOpen ? "×" : "☰"}</button>
        </div>
      </header>
      <div className="top-status-rail"><div><i /> NETWORK <b>ONLINE</b></div><span /><div>REALTIME CLOUD <b>{cloudState}</b></div><span /><div>ORDER FEED <b>{cloudEnabled ? "SYNCED" : "DEMO"}</b></div><em>{currentUser.role === "admin" ? "ADMIN AUTHORITY" : "CUSTOMER ACCESS"}</em></div>

      <main className={`view-${view}`} key={view}>
        {view === "store" && currentUser.role !== "admin" && <Storefront user={currentUser} onOpenAccount={() => goTo("account")} onCreateOrder={createOrder} />}
        {view === "account" && currentUser.role !== "admin" && <AccountDashboard user={currentUser} orders={customerOrders} onUpdateProfile={updateProfile} onOpenStore={() => goTo("store")} />}
        {view === "admin" && currentUser.role === "admin" && <AdminDashboard orders={orders} users={users} onUpdateOrder={updateOrder} onDeleteOrder={deleteOrder} />}
      </main>

      <footer className="footer"><Logo compact /><p>Premium Discord automation, realtime customer tracking, transaction management, and license control.</p><a href={STORE.discordUrl} target="_blank" rel="noreferrer">JOIN DISCORD ↗</a></footer>
      {toast && <div className="toast"><span>✓</span>{toast}</div>}
    </div>
  );
}

const styles = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Orbitron:wght@600;700;800;900&display=swap');

:root { --red:#b026ff; --violet:#8b5cf6; --cyan:#a855f7; --panel:rgba(11,11,18,.8); --line:rgba(255,255,255,.09); --muted:#9695a5; }
*{box-sizing:border-box} button,input,select,textarea{font:inherit}.sn-app,.auth-page{min-height:100vh;color:#f8f7ff;background:#050508;font-family:Inter,system-ui,sans-serif;position:relative;overflow:hidden}.sn-app{--mouse-x:50vw;--mouse-y:50vh}.sn-app main,.navbar,.footer{position:relative;z-index:4}.section-shell{width:min(1240px,calc(100% - 40px));margin:0 auto}.background-grid,.auth-grid{position:fixed;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px);background-size:52px 52px;mask-image:linear-gradient(to bottom,black,transparent 88%)}.noise{position:fixed;inset:0;pointer-events:none;opacity:.035;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.7'/%3E%3C/svg%3E")}.cursor-aura{position:fixed;left:var(--mouse-x);top:var(--mouse-y);width:430px;height:430px;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(139,92,246,.12),transparent 65%);pointer-events:none;z-index:1}.aurora{position:fixed;width:520px;height:520px;border-radius:50%;filter:blur(90px);opacity:.16;pointer-events:none;animation:auroraMove 12s ease-in-out infinite alternate}.aurora-one{background:#7c3aed;left:-180px;top:-160px}.aurora-two{background:#7c3aed;right:-220px;top:30%;animation-delay:-5s}.particles{position:fixed;inset:0;pointer-events:none;z-index:2}.particles span{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;box-shadow:0 0 12px #8b5cf6;opacity:.25;animation:particleFloat linear infinite}@keyframes particleFloat{50%{transform:translateY(-30px);opacity:.7}}@keyframes auroraMove{to{transform:translate(100px,80px) scale(1.2)}}

/* Authentication */
.auth-page{display:grid;grid-template-columns:1.15fr .85fr;min-height:100vh}.auth-orb{position:fixed;width:480px;height:480px;border-radius:50%;filter:blur(95px);opacity:.24}.auth-orb-one{background:#b026ff;left:-220px;top:-160px}.auth-orb-two{background:#6d28d9;right:-200px;bottom:-180px}.auth-particles{position:fixed;inset:0;pointer-events:none}.auth-particles i{position:absolute;bottom:-10px;width:2px;height:70px;background:linear-gradient(transparent,#8b5cf6,transparent);animation:authRain 6s linear infinite;opacity:.35}@keyframes authRain{to{transform:translateY(-115vh)}}.auth-showcase{padding:58px clamp(38px,6vw,92px);display:flex;flex-direction:column;justify-content:space-between;position:relative;z-index:2;border-right:1px solid rgba(255,255,255,.07)}.brand{display:inline-flex;align-items:center;gap:13px}.brand-mark{width:48px;height:48px;border:1px solid rgba(192,132,252,.6);background:linear-gradient(145deg,rgba(176,38,255,.22),rgba(124,58,237,.12));display:grid;place-items:center;transform:rotate(45deg);box-shadow:0 0 32px rgba(176,38,255,.28),inset 0 0 20px rgba(255,255,255,.04)}.brand-mark span{font:900 24px Orbitron;transform:rotate(-45deg)}.brand-copy{display:flex;flex-direction:column}.brand-copy strong{font:900 24px Orbitron;letter-spacing:1px}.brand-copy strong span{color:var(--red);text-shadow:0 0 18px rgba(176,38,255,.7)}.brand-copy small{font-size:9px;letter-spacing:3px;color:#777587;margin-top:4px}.auth-copy{max-width:720px}.auth-kicker,.section-kicker{font-size:11px;letter-spacing:3px;color:#bdb9cb;font-weight:800}.auth-kicker i{display:inline-block;width:7px;height:7px;background:#e879f9;border-radius:50%;box-shadow:0 0 15px #e879f9;margin-right:9px}.auth-copy h1{font:900 clamp(48px,6vw,88px)/.94 Orbitron;margin:24px 0;letter-spacing:-4px}.auth-copy h1 em,.dashboard-hero h1 em,.admin-hero h1 em,.section-heading h2 em,.account-promo h2 em{font-style:normal;color:transparent;-webkit-text-stroke:1px #c084fc;text-shadow:0 0 35px rgba(176,38,255,.3)}.auth-copy>p{max-width:650px;color:#a7a5b4;font-size:16px;line-height:1.8}.auth-feature-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:34px}.auth-feature-grid div{display:grid;grid-template-columns:44px 1fr;grid-template-rows:auto auto;padding:16px;border:1px solid var(--line);background:rgba(8,8,14,.64);backdrop-filter:blur(16px)}.auth-feature-grid span{grid-row:1/3;width:34px;height:34px;display:grid;place-items:center;color:#d8b4fe;background:rgba(176,38,255,.1);border:1px solid rgba(176,38,255,.24)}.auth-feature-grid strong{font-size:12px;letter-spacing:.5px}.auth-feature-grid small{color:#757484;font-size:10px;margin-top:4px}.auth-network-card{display:flex;align-items:center;gap:14px;padding:15px 18px;border:1px solid var(--line);background:rgba(9,9,15,.74);max-width:560px}.network-pulse{width:12px;height:12px;border-radius:50%;background:#c084fc;box-shadow:0 0 20px #c084fc;animation:pulse 1.5s infinite}.auth-network-card div{display:flex;flex-direction:column;flex:1}.auth-network-card small{font-size:9px;letter-spacing:2px;color:#777}.auth-network-card strong{font:700 11px Orbitron;margin-top:4px}.auth-network-card b{color:#d8b4fe;font:800 12px Orbitron}.auth-panel-wrap{display:grid;place-items:center;padding:38px;position:relative;z-index:3}.auth-panel{width:min(510px,100%);padding:34px;border:1px solid rgba(255,255,255,.12);background:linear-gradient(155deg,rgba(17,16,27,.94),rgba(6,6,10,.98));box-shadow:0 35px 100px rgba(0,0,0,.6),0 0 70px rgba(139,92,246,.08);position:relative;overflow:hidden}.auth-panel-glow{position:absolute;width:280px;height:280px;border-radius:50%;right:-150px;top:-170px;background:#7c3aed;filter:blur(70px);opacity:.22}.auth-tabs{display:grid;grid-template-columns:1fr 1fr;padding:4px;background:rgba(255,255,255,.035);border:1px solid var(--line);position:relative}.auth-tabs button{height:45px;background:transparent;border:0;color:#777585;font-size:10px;font-weight:900;letter-spacing:2px;cursor:pointer}.auth-tabs button.active{color:#fff;background:linear-gradient(90deg,rgba(176,38,255,.18),rgba(124,58,237,.18));box-shadow:inset 0 0 0 1px rgba(192,132,252,.3)}.auth-title{margin:30px 0 25px}.auth-title>span{font-size:9px;letter-spacing:3px;color:#c084fc;font-weight:900}.auth-title h2{font:800 25px Orbitron;margin:8px 0}.auth-title p{color:#888695;font-size:13px}.field-label{display:block;margin:15px 0}.field-label>span,.admin-controls label>span{display:block;font-size:9px;letter-spacing:1.8px;color:#858391;font-weight:900;margin-bottom:8px}.input-shell{height:51px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.025);display:flex;align-items:center;transition:.25s}.input-shell:focus-within{border-color:rgba(168,85,247,.65);box-shadow:0 0 28px rgba(176,38,255,.1)}.input-shell>b{width:47px;text-align:center;color:#c084fc;font-size:11px}.input-shell input{height:100%;flex:1;min-width:0;border:0;outline:0;color:#fff;background:transparent;padding:0 13px 0 0}.input-shell input::placeholder{color:#575562}.input-shell.disabled{opacity:.6}.password-toggle{height:100%;padding:0 14px;border:0;background:transparent;color:#8f8d9b;font-size:9px;letter-spacing:1px;cursor:pointer}.auth-error{margin:13px 0;padding:12px 14px;color:#e879f9;background:rgba(176,38,255,.08);border:1px solid rgba(176,38,255,.25);font-size:12px}.auth-submit,.submit-order,.save-profile,.save-order-button{height:54px;width:100%;border:1px solid #a855f7;background:linear-gradient(90deg,#6d28d9,#7c2cff);color:#fff;font-size:10px;letter-spacing:2px;font-weight:900;display:flex;align-items:center;justify-content:center;gap:20px;cursor:pointer;box-shadow:0 12px 35px rgba(176,38,255,.2);transition:.25s}.auth-submit:hover,.submit-order:hover,.save-profile:hover,.save-order-button:hover{transform:translateY(-2px);box-shadow:0 16px 42px rgba(176,38,255,.35)}.auth-submit:disabled{opacity:.55;cursor:wait}.auth-security-note{text-align:center;color:#646270;font-size:10px;line-height:1.6;margin:17px 0 0}

/* Navigation */
.navbar{height:78px;width:min(1400px,calc(100% - 32px));margin:16px auto 0;padding:0 18px;display:flex;align-items:center;justify-content:space-between;gap:25px;position:sticky;top:12px;z-index:50;border:1px solid rgba(255,255,255,.1);background:rgba(6,6,11,.79);backdrop-filter:blur(24px);box-shadow:0 20px 55px rgba(0,0,0,.32)}.brand-button{border:0;background:transparent;color:#fff;cursor:pointer}.navbar .brand-mark{width:38px;height:38px}.navbar .brand-mark span{font-size:18px}.navbar .brand-copy strong{font-size:18px}.navbar .brand-copy small{font-size:7px}.nav-links{display:flex;align-items:center;gap:8px}.nav-links button,.nav-links a{border:0;background:transparent;color:#858392;text-decoration:none;padding:11px 12px;font-size:9px;letter-spacing:1.5px;font-weight:900;cursor:pointer}.nav-links button:hover,.nav-links a:hover,.nav-links button.active{color:#fff}.nav-links button.active{background:rgba(176,38,255,.08);box-shadow:inset 0 -1px #c084fc}.user-nav{display:flex;align-items:center;gap:9px}.user-pill{display:flex;align-items:center;gap:9px;background:rgba(255,255,255,.035);border:1px solid var(--line);color:#fff;padding:6px 10px 6px 6px;cursor:pointer}.user-pill>span{width:34px;height:34px;display:grid;place-items:center;background:linear-gradient(135deg,#b026ff,#6d28d9);font:800 13px Orbitron}.user-pill div{display:flex;flex-direction:column;text-align:left}.user-pill strong{font-size:10px;max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.user-pill small{font-size:7px;color:#797785;letter-spacing:1px;margin-top:3px}.logout-button{height:44px;border:1px solid rgba(176,38,255,.25);background:rgba(176,38,255,.06);color:#c084fc;padding:0 14px;font-size:8px;letter-spacing:1.5px;font-weight:900;cursor:pointer}.menu-button{display:none;width:44px;height:44px;border:1px solid var(--line);background:#0b0a10;color:#fff}

/* Hero & store */
.hero{min-height:750px;display:grid;grid-template-columns:1.06fr .94fr;align-items:center;gap:35px;padding-top:70px;padding-bottom:65px}.hero-copy{position:relative;z-index:3}.hero-edition{display:inline-flex;align-items:center;gap:10px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.025);padding:9px 12px;font-size:8px;letter-spacing:1.8px;color:#9c99a8}.hero-edition span{color:#c084fc}.hero-edition b{background:rgba(176,38,255,.12);color:#e879f9;padding:4px 7px}.eyebrow{font-size:10px;letter-spacing:2.5px;color:#aaa7b5;font-weight:800;margin:23px 0}.status-light{display:inline-block;width:7px;height:7px;border-radius:50%;background:#d946ef;box-shadow:0 0 16px #d946ef;margin-right:10px;animation:pulse 1.7s infinite}@keyframes pulse{50%{opacity:.35;transform:scale(.75)}}.hero h1{font:900 clamp(52px,6.3vw,90px)/.93 Orbitron;letter-spacing:-5px;margin:0}.hero h1 span{display:block;color:transparent;-webkit-text-stroke:1px #c084fc;text-shadow:0 0 45px rgba(176,38,255,.25)}.hero-text{max-width:675px;color:#9a98a7;font-size:15px;line-height:1.8;margin:28px 0}.hero-actions{display:flex;gap:12px}.primary-button,.secondary-button{height:54px;padding:0 23px;border:1px solid #c084fc;color:#fff;font-size:9px;letter-spacing:1.7px;font-weight:900;cursor:pointer}.primary-button{background:linear-gradient(90deg,#d30d3a,#6f2ee8);box-shadow:0 14px 38px rgba(176,38,255,.22)}.secondary-button{background:rgba(255,255,255,.025);border-color:var(--line)}.hero-trust{display:flex;gap:34px;margin-top:36px}.hero-trust div{display:flex;flex-direction:column}.hero-trust strong{font:800 20px Orbitron}.hero-trust span{font-size:9px;color:#6f6d79;margin-top:5px}.hero-visual{height:610px;position:relative;display:grid;place-items:center}.scanner-ring{position:absolute;border:1px solid rgba(168,85,247,.17);border-radius:50%;animation:spin 18s linear infinite}.ring-one{width:470px;height:470px;border-style:dashed}.ring-two{width:350px;height:350px;border-color:rgba(139,92,246,.25);animation-direction:reverse;animation-duration:12s}@keyframes spin{to{transform:rotate(360deg)}}.scanner-line{position:absolute;width:460px;height:2px;background:linear-gradient(90deg,transparent,#c084fc,transparent);box-shadow:0 0 25px #c084fc;animation:scan 4s ease-in-out infinite}@keyframes scan{50%{transform:translateY(170px);opacity:.3}}.core-shield{width:230px;height:270px;clip-path:polygon(50% 0,92% 16%,86% 70%,50% 100%,14% 70%,8% 16%);padding:2px;background:linear-gradient(155deg,#b026ff,#7c3aed);filter:drop-shadow(0 0 38px rgba(176,38,255,.36));animation:coreFloat 4s ease-in-out infinite}.shield-inner{width:100%;height:100%;clip-path:inherit;background:radial-gradient(circle at 50% 25%,#261326,#08070d 62%);display:flex;flex-direction:column;align-items:center;justify-content:center}.shield-symbol{font:900 94px Orbitron;text-shadow:0 0 35px rgba(255,255,255,.35)}.shield-inner small{font-size:8px;letter-spacing:2px;color:#d8b4fe}@keyframes coreFloat{50%{transform:translateY(-12px)}}.visual-crown{position:absolute;top:62px;font-size:8px;letter-spacing:3px;color:#777484}.floating-card{position:absolute;display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid rgba(255,255,255,.1);background:rgba(8,8,14,.78);backdrop-filter:blur(14px);box-shadow:0 18px 45px rgba(0,0,0,.35);animation:cardFloat 4s ease-in-out infinite}.floating-card>span{width:35px;height:35px;display:grid;place-items:center;color:#e879f9;background:rgba(176,38,255,.1)}.floating-card div{display:flex;flex-direction:column}.floating-card small{font-size:7px;color:#73717e;letter-spacing:1.3px}.floating-card strong{font:700 9px Orbitron;margin-top:4px}.card-security{left:0;top:170px}.card-voice{right:5px;top:150px;animation-delay:-1s}.card-stock{left:25px;bottom:130px;animation-delay:-2s}.card-branding{right:0;bottom:120px;animation-delay:-3s}@keyframes cardFloat{50%{transform:translateY(-9px)}}.ticker{overflow:hidden;border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:rgba(255,255,255,.018);height:54px;display:flex;align-items:center}.ticker-track{display:flex;width:max-content;animation:ticker 29s linear infinite}.ticker-group{display:flex;align-items:center;gap:30px;padding-right:30px}.ticker-group span{font:700 9px Orbitron;letter-spacing:2px;color:#817f8b}.ticker-group i{color:#c084fc}@keyframes ticker{to{transform:translateX(-50%)}}.products-section{padding-top:100px;padding-bottom:100px}.section-heading{display:flex;align-items:end;justify-content:space-between;gap:30px;margin-bottom:38px}.section-heading h2,.account-promo h2{font:900 clamp(37px,5vw,62px)/1 Orbitron;margin:12px 0 0;letter-spacing:-3px}.section-heading>p{max-width:510px;color:#8e8c9a;line-height:1.7;font-size:13px}.category-row{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:28px}.category{height:39px;padding:0 16px;border:1px solid var(--line);background:rgba(255,255,255,.02);color:#777582;font-size:8px;letter-spacing:1.3px;font-weight:900;cursor:pointer}.category.active{color:#fff;border-color:rgba(192,132,252,.55);background:rgba(176,38,255,.1);box-shadow:0 0 24px rgba(176,38,255,.1)}.product-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:15px}.product-card{position:relative;overflow:hidden;min-height:560px;padding:26px;border:1px solid rgba(255,255,255,.09);background:linear-gradient(155deg,rgba(17,16,24,.9),rgba(7,7,11,.96));transition:.3s}.product-card:hover{transform:translateY(-8px);border-color:color-mix(in srgb,var(--accent),transparent 45%);box-shadow:0 25px 70px color-mix(in srgb,var(--accent),transparent 88%)}.card-top-line{position:absolute;top:0;left:0;width:100%;height:2px;background:linear-gradient(90deg,transparent,var(--accent),var(--accent2),transparent)}.card-shine{position:absolute;top:-100%;left:-50%;width:60%;height:250%;transform:rotate(18deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.04),transparent);transition:.7s}.product-card:hover .card-shine{left:120%}.product-rank{position:absolute;right:19px;top:19px;font-size:7px;letter-spacing:1.8px;color:var(--accent);font-weight:900}.product-head{display:flex;align-items:center;justify-content:space-between;margin:9px 0 25px}.product-icon{width:60px;height:60px;display:grid;place-items:center;border:1px solid color-mix(in srgb,var(--accent),transparent 50%);background:color-mix(in srgb,var(--accent),transparent 91%);box-shadow:0 0 30px color-mix(in srgb,var(--accent),transparent 82%)}.product-icon span{font-size:28px;color:var(--accent)}.stock-badge{font-size:7px;letter-spacing:1px;color:#65e9aa}.stock-badge i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#d946ef;box-shadow:0 0 10px #d946ef;margin-right:5px}.product-label{font-size:8px;letter-spacing:2px;color:var(--accent);font-weight:900}.product-card h3{font:800 21px Orbitron;margin:11px 0 14px}.product-card>p{min-height:68px;color:#878593;font-size:12px;line-height:1.65}.product-card ul{list-style:none;padding:0;margin:20px 0}.product-card li{display:flex;gap:10px;color:#b1afbc;font-size:11px;padding:7px 0}.product-card li span{color:var(--accent)}.product-branding-chip{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.02)}.product-branding-chip>span{color:#d946ef}.product-branding-chip div{display:flex;flex-direction:column;flex:1}.product-branding-chip strong{font-size:8px;letter-spacing:1px}.product-branding-chip small{font-size:8px;color:#666472;margin-top:3px}.product-branding-chip b{font-size:10px;color:#d970f2}.product-footer{display:flex;align-items:end;justify-content:space-between;margin-top:24px}.price-block small{font-size:7px;letter-spacing:1px;color:#6f6d79}.price-block>div strong{font:800 25px Orbitron}.price-block>div span{font-size:8px;color:#777}.price-block del{font-size:10px;color:#5f5d68}.product-footer button{height:44px;padding:0 18px;border:1px solid color-mix(in srgb,var(--accent),transparent 45%);background:color-mix(in srgb,var(--accent),transparent 88%);color:#fff;font-size:8px;letter-spacing:1.4px;font-weight:900;cursor:pointer}.account-promo{display:grid;grid-template-columns:1fr 1fr;gap:55px;align-items:center;padding-top:40px;padding-bottom:120px}.account-promo-copy>p{color:#91909e;line-height:1.8;max-width:570px;font-size:13px;margin:25px 0}.account-preview{padding:25px;border:1px solid rgba(255,255,255,.1);background:linear-gradient(145deg,rgba(18,16,29,.88),rgba(6,6,10,.96));box-shadow:0 40px 100px rgba(0,0,0,.45),0 0 65px rgba(124,58,237,.09);transform:perspective(1000px) rotateY(-5deg)}.preview-header{display:flex;justify-content:space-between;align-items:center;padding-bottom:18px;border-bottom:1px solid var(--line);font-size:8px;letter-spacing:1.4px}.preview-header i{display:inline-block;width:7px;height:7px;background:#d946ef;border-radius:50%;box-shadow:0 0 10px #d946ef;margin-right:7px}.preview-header b{color:#a855f7}.preview-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:17px 0}.preview-stats div{padding:16px;background:rgba(255,255,255,.025);border:1px solid var(--line)}.preview-stats small{display:block;font-size:7px;color:#777;letter-spacing:1px}.preview-stats strong{display:block;font:800 20px Orbitron;margin-top:7px}.preview-order{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid var(--line);margin-top:8px;background:rgba(255,255,255,.018)}.preview-order>span{width:36px;height:36px;display:grid;place-items:center;color:#c084fc;background:rgba(176,38,255,.1)}.preview-order div{display:flex;flex-direction:column;flex:1}.preview-order strong{font-size:9px}.preview-order small{font-size:8px;color:#6d6b77;margin-top:4px}.preview-order>b{font-size:7px;color:#d946ef}.preview-order .pending-text{color:#a78bfa}

/* Dashboard */
.dashboard-page,.admin-page{padding-top:85px;padding-bottom:120px;min-height:850px}.dashboard-hero,.admin-hero{display:flex;align-items:end;justify-content:space-between;gap:30px;margin-bottom:36px}.dashboard-hero h1,.admin-hero h1{font:900 clamp(40px,5vw,67px)/1 Orbitron;margin:12px 0;letter-spacing:-3px}.dashboard-hero p,.admin-hero p{color:#908e9d;max-width:690px;line-height:1.7;font-size:13px}.stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}.stat-card{min-height:145px;padding:20px;border:1px solid var(--line);background:linear-gradient(145deg,rgba(17,16,25,.85),rgba(7,7,11,.95));position:relative;overflow:hidden}.stat-card:after{content:"";position:absolute;width:130px;height:130px;border-radius:50%;right:-80px;bottom:-80px;background:#7c3aed;filter:blur(50px);opacity:.16}.stat-card>span{color:#c084fc}.stat-card small{display:block;color:#777582;font-size:8px;letter-spacing:1.4px;margin-top:18px}.stat-card strong{display:block;font:800 28px Orbitron;margin-top:5px}.stat-card p{font-size:9px;color:#65636f}.dashboard-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:15px}.panel-card{border:1px solid var(--line);background:linear-gradient(145deg,rgba(16,15,24,.88),rgba(7,7,11,.96));padding:24px;box-shadow:0 24px 60px rgba(0,0,0,.25)}.panel-title{display:flex;justify-content:space-between;align-items:start;border-bottom:1px solid var(--line);padding-bottom:18px;margin-bottom:20px}.panel-title span{font-size:8px;letter-spacing:2px;color:#c084fc;font-weight:900}.panel-title h2{font:700 17px Orbitron;margin:7px 0 0}.panel-title>b{font:900 28px Orbitron;color:rgba(255,255,255,.06)}.save-profile{margin-top:20px}.identity-visual{display:flex;align-items:center;gap:18px;padding:20px;border:1px solid rgba(168,85,247,.18);background:linear-gradient(100deg,rgba(176,38,255,.09),rgba(124,58,237,.08))}.identity-logo{width:74px;height:74px;display:grid;place-items:center;background:linear-gradient(145deg,#b026ff,#6d28d9);font:900 34px Orbitron;clip-path:polygon(50% 0,95% 22%,82% 80%,50% 100%,18% 80%,5% 22%)}.identity-visual>div:last-child{display:flex;flex-direction:column}.identity-visual small{font-size:8px;letter-spacing:2px;color:#e879f9}.identity-visual strong{font:800 17px Orbitron;margin:7px 0}.identity-visual span{font-size:10px;color:#858391}.identity-card dl{margin:18px 0}.identity-card dl div{display:flex;justify-content:space-between;gap:20px;padding:13px 0;border-bottom:1px solid rgba(255,255,255,.05)}.identity-card dt{font-size:8px;letter-spacing:1px;color:#696773}.identity-card dd{font-size:9px;color:#b1afbb;margin:0;text-align:right;word-break:break-all}.discord-support-card{height:50px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border:1px solid rgba(88,101,242,.35);background:rgba(88,101,242,.09);color:#aab1ff;text-decoration:none;font-size:9px;letter-spacing:1.3px;font-weight:900}.transactions-card,.licenses-card,.users-panel{margin-top:15px}.wide-title{align-items:center}.table-wrap{overflow:auto}.data-table{width:100%;border-collapse:collapse;min-width:850px}.data-table th{text-align:left;padding:12px 10px;color:#666470;font-size:7px;letter-spacing:1.4px;border-bottom:1px solid var(--line)}.data-table td{padding:16px 10px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:middle}.data-table td>strong,.data-table td>small{display:block}.data-table td>strong{font-size:9px}.data-table td>small{font-size:8px;color:#666470;margin-top:4px}.status-badge{display:inline-flex!important;align-items:center;gap:7px;padding:7px 9px;border:1px solid rgba(255,255,255,.1);font-size:7px!important;letter-spacing:.9px;font-weight:900;white-space:nowrap}.status-badge i{width:5px;height:5px;border-radius:50%;background:currentColor;box-shadow:0 0 9px currentColor}.status-active{color:#d946ef;background:rgba(217,70,239,.06)}.status-pending,.status-payment-review{color:#a78bfa;background:rgba(167,139,250,.06)}.status-processing{color:#51cfff;background:rgba(81,207,255,.06)}.status-rejected,.status-expired{color:#c084fc;background:rgba(176,38,255,.06)}.empty-state{text-align:center;padding:65px 20px}.empty-state>span{font-size:40px;color:#a855f7}.empty-state h3{font:700 16px Orbitron}.empty-state p{color:#777582;font-size:11px}.empty-state button{height:42px;border:1px solid rgba(192,132,252,.45);background:rgba(176,38,255,.08);color:#fff;padding:0 18px;font-size:8px;letter-spacing:1.2px;font-weight:900;cursor:pointer}.license-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.license-card{padding:18px;border:1px solid var(--line);background:rgba(255,255,255,.018)}.license-top{display:flex;justify-content:space-between;align-items:center}.license-top>span{width:42px;height:42px;display:grid;place-items:center;color:#c084fc;background:rgba(176,38,255,.08);border:1px solid rgba(176,38,255,.17)}.license-card h3{font:700 13px Orbitron;margin:17px 0 6px}.license-card>p{font-size:9px;color:#777582;min-height:27px}.license-meter{height:3px;background:rgba(255,255,255,.06);margin:17px 0}.license-meter i{display:block;height:100%;background:linear-gradient(90deg,#b026ff,#8b5cf6);box-shadow:0 0 10px #b026ff}.license-details{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.license-details div{padding:9px;background:rgba(255,255,255,.02)}.license-details small{display:block;font-size:6px;color:#696773;letter-spacing:.8px}.license-details strong{display:block;font-size:8px;margin-top:5px}.admin-note{display:flex;flex-direction:column;padding:10px;margin-top:12px;background:rgba(124,58,237,.08);border-left:2px solid #8b5cf6}.admin-note b{font-size:7px;color:#b999ff}.admin-note span{font-size:9px;color:#aaa7b5;margin-top:5px;line-height:1.5}

/* Admin */
.admin-live{padding:12px 15px;border:1px solid rgba(217,70,239,.22);background:rgba(217,70,239,.05);color:#42f2a6;font-size:8px;letter-spacing:1.5px;font-weight:900}.admin-live i{display:inline-block;width:7px;height:7px;background:#d946ef;border-radius:50%;box-shadow:0 0 10px #d946ef;margin-right:8px}.admin-toolbar{display:flex;gap:10px;margin:20px 0}.admin-search{height:48px;flex:1;display:flex;align-items:center;border:1px solid var(--line);background:rgba(255,255,255,.025)}.admin-search span{width:45px;text-align:center;color:#a855f7}.admin-search input{flex:1;height:100%;border:0;background:transparent;color:#fff;outline:0}.admin-toolbar select,.admin-controls select,.admin-controls input{height:48px;border:1px solid var(--line);background:#0d0c13;color:#fff;padding:0 13px;outline:0}.result-count{height:48px;display:flex;align-items:center;padding:0 15px;border:1px solid var(--line);color:#777582;font-size:8px;letter-spacing:1.3px}.admin-order-list{display:grid;gap:13px}.admin-order-card{border:1px solid var(--line);background:linear-gradient(145deg,rgba(16,15,24,.9),rgba(7,7,11,.97));overflow:hidden}.admin-order-head{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:25px;padding:18px 21px;border-bottom:1px solid var(--line)}.order-id-block{display:flex;align-items:center;gap:12px}.order-id-block>span{width:43px;height:43px;display:grid;place-items:center;color:#c084fc;background:rgba(176,38,255,.08)}.order-id-block div{display:flex;flex-direction:column}.order-id-block small,.admin-order-price small{font-size:7px;letter-spacing:1.3px;color:#6f6d79}.order-id-block strong{font:700 11px Orbitron;margin:3px 0}.order-id-block p{font-size:8px;color:#5f5d68;margin:0}.admin-order-price{text-align:right}.admin-order-price strong{display:block;font:800 18px Orbitron;margin-top:5px}.admin-order-body{display:grid;grid-template-columns:1.4fr .6fr}.order-information{padding:21px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;border-right:1px solid var(--line)}.info-group{min-height:76px;padding:12px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.04);display:flex;flex-direction:column}.info-group small{font-size:7px;color:#686672;letter-spacing:1px}.info-group strong{font-size:9px;margin:7px 0 4px;word-break:break-word}.info-group span{font-size:8px;color:#777582;word-break:break-word}.transaction-highlight{border-color:rgba(167,139,250,.18);position:relative}.transaction-highlight strong{color:#a78bfa}.transaction-highlight button{position:absolute;right:7px;top:7px;border:0;background:transparent;color:#a78bfa;font-size:6px;cursor:pointer}.admin-controls{padding:21px;display:grid;grid-template-columns:1fr 1fr;gap:10px}.admin-controls label{display:block}.admin-controls select,.admin-controls input{width:100%}.admin-note-field{grid-column:1/-1}.admin-note-field textarea{width:100%;height:78px;resize:vertical;border:1px solid var(--line);background:#0d0c13;color:#fff;padding:11px;outline:0}.admin-control-actions{grid-column:1/-1;display:grid;grid-template-columns:1fr auto;gap:9px}.save-order-button{height:45px}.delete-order-button{height:45px;padding:0 16px;border:1px solid rgba(176,38,255,.24);background:rgba(176,38,255,.06);color:#d8b4fe;font-size:8px;letter-spacing:1px;font-weight:900;cursor:pointer}.user-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.user-card{display:flex;align-items:center;gap:11px;padding:14px;border:1px solid var(--line);background:rgba(255,255,255,.018)}.user-card>span{width:38px;height:38px;display:grid;place-items:center;background:linear-gradient(135deg,#b026ff,#6d28d9);font:800 13px Orbitron}.user-card div{display:flex;flex-direction:column;min-width:0}.user-card strong{font-size:9px}.user-card small{font-size:8px;color:#74727f;margin:3px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.user-card p{font-size:7px;color:#5d5b67;margin:0}.muted-text{color:#74727f;font-size:11px}

/* Checkout */
.modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.82);backdrop-filter:blur(14px);z-index:100;display:grid;place-items:center;padding:20px;overflow:auto}.checkout-modal{width:min(1100px,100%);max-height:94vh;overflow:auto;position:relative;padding:28px;background:linear-gradient(150deg,#11101a,#07070b 70%);border:1px solid rgba(255,255,255,.12);box-shadow:0 50px 150px #000,0 0 90px rgba(124,58,237,.12)}.modal-close{position:absolute;right:18px;top:16px;width:38px;height:38px;border:1px solid var(--line);background:#0c0b12;color:#fff;font-size:21px;cursor:pointer;z-index:2}.checkout-head{display:flex;align-items:center;gap:15px;padding-bottom:22px;border-bottom:1px solid var(--line)}.checkout-icon{width:57px;height:57px;display:grid;place-items:center;border:1px solid color-mix(in srgb,var(--accent),transparent 45%);background:color-mix(in srgb,var(--accent),transparent 90%);color:var(--accent);font-size:27px}.checkout-head small{font-size:8px;letter-spacing:2px;color:#d8b4fe}.checkout-head h2{font:800 21px Orbitron;margin:6px 0}.checkout-head p{font-size:9px;color:#74727f;margin:0}.checkout-grid{display:grid;grid-template-columns:1fr 330px;gap:18px;margin-top:22px}.checkout-main{display:grid;gap:12px}.checkout-block{padding:17px;border:1px solid var(--line);background:rgba(255,255,255,.018)}.block-label{display:block;font-size:8px;letter-spacing:1.7px;color:#8f8d9a;font-weight:900;margin-bottom:13px}.plan-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.plan{padding:13px;border:1px solid var(--line);background:rgba(255,255,255,.02);color:#fff;text-align:left;cursor:pointer}.plan strong,.plan small,.plan b{display:block}.plan strong{font-size:9px}.plan small{font-size:7px;color:#777;margin:4px 0 10px}.plan b{font:700 14px Orbitron}.plan.active{border-color:rgba(192,132,252,.55);background:rgba(176,38,255,.08);box-shadow:inset 0 0 25px rgba(176,38,255,.05)}.branding-toggle{width:100%;display:flex;align-items:center;gap:12px;padding:13px;border:1px solid var(--line);background:rgba(255,255,255,.02);color:#fff;text-align:left;cursor:pointer}.branding-toggle>span{width:36px;height:36px;display:grid;place-items:center;color:#d962ef;background:rgba(217,70,239,.08)}.branding-toggle div{display:flex;flex-direction:column;flex:1}.branding-toggle strong{font-size:9px}.branding-toggle small{font-size:8px;color:#73717e;margin-top:4px}.branding-toggle>b{font-size:10px;color:#d962ef}.branding-toggle.active{border-color:rgba(217,70,239,.45);background:rgba(217,70,239,.06)}.payment-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.payment-tab{height:50px;border:1px solid var(--line);background:rgba(255,255,255,.02);color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 13px;cursor:pointer}.payment-tab strong{font-size:9px}.payment-tab small{font-size:7px;color:#777}.payment-tab.active{border-color:#e879f9;background:rgba(176,38,255,.07)}.payment-tab.nagad.active{border-color:#7c3aed;background:rgba(124,58,237,.07)}.payment-tab.binance.active{border-color:#f3ba2f;background:rgba(243,186,47,.07)}.payment-account{display:flex;align-items:center;justify-content:space-between;margin-top:9px;padding:13px;border:1px solid rgba(255,255,255,.07);background:#0b0a10}.payment-account div{display:flex;flex-direction:column}.payment-account small{font-size:7px;color:#777}.payment-account strong{font:700 14px Orbitron;margin:4px 0}.payment-account span{font-size:7px;color:#5f5d68}.payment-account button{height:35px;border:1px solid var(--line);background:rgba(255,255,255,.035);color:#fff;padding:0 12px;font-size:7px;cursor:pointer}.checkout-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}.payment-warning{font-size:9px;color:#c084fc;margin:7px 0 0}.order-summary{padding:20px;border:1px solid rgba(192,132,252,.18);background:linear-gradient(145deg,rgba(176,38,255,.055),rgba(124,58,237,.04));height:max-content;position:sticky;top:0}.order-summary>span{font-size:8px;letter-spacing:1.8px;color:#c084fc;font-weight:900}.summary-product{display:flex;align-items:center;gap:12px;padding:18px 0;border-bottom:1px solid var(--line)}.summary-product i{width:43px;height:43px;display:grid;place-items:center;color:var(--accent);background:rgba(255,255,255,.03);font-style:normal}.summary-product div{display:flex;flex-direction:column}.summary-product strong{font-size:9px}.summary-product small{font-size:8px;color:#777;margin-top:5px}.order-summary dl{margin:15px 0}.order-summary dl div{display:flex;justify-content:space-between;gap:10px;padding:9px 0}.order-summary dt{font-size:8px;color:#777}.order-summary dd{font-size:8px;color:#bbb8c4;margin:0;text-align:right}.summary-total{padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin-bottom:15px}.summary-total span{display:block;font-size:8px;color:#777}.summary-total strong{font:800 30px Orbitron}.summary-total small{font-size:8px;color:#777;margin-left:6px}.submit-order{height:50px}.order-summary>p{font-size:8px;color:#666470;line-height:1.5;text-align:center}

.footer{width:min(1240px,calc(100% - 40px));margin:0 auto;padding:28px 0 45px;border-top:1px solid var(--line);display:flex;align-items:center;gap:25px}.compact-brand .brand-mark{width:35px;height:35px}.compact-brand .brand-mark span{font-size:16px}.compact-brand .brand-copy strong{font-size:15px}.footer p{flex:1;color:#6c6a76;font-size:9px}.footer>a{color:#a855f7;text-decoration:none;font-size:8px;letter-spacing:1.4px;font-weight:900}.toast{position:fixed;right:22px;bottom:22px;z-index:200;display:flex;align-items:center;gap:10px;padding:14px 17px;background:#11101a;border:1px solid rgba(217,70,239,.25);box-shadow:0 20px 50px #000;color:#d9fff0;font-size:10px}.toast span{color:#d946ef}

@media(max-width:1050px){.auth-page{grid-template-columns:1fr}.auth-showcase{min-height:auto;border-right:0;border-bottom:1px solid var(--line);gap:50px}.auth-copy h1{font-size:58px}.hero{grid-template-columns:1fr;padding-top:95px}.hero-visual{height:530px}.product-grid{grid-template-columns:repeat(2,1fr)}.account-promo{grid-template-columns:1fr}.dashboard-grid{grid-template-columns:1fr}.license-grid{grid-template-columns:repeat(2,1fr)}.admin-order-body{grid-template-columns:1fr}.order-information{border-right:0;border-bottom:1px solid var(--line)}.checkout-grid{grid-template-columns:1fr}.order-summary{position:static}.stat-grid{grid-template-columns:repeat(2,1fr)}.user-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:800px){.navbar{height:auto;min-height:70px;flex-wrap:wrap;padding:11px}.navbar .brand-copy small{display:none}.nav-links{display:none;order:3;width:100%;flex-direction:column;align-items:stretch;padding-top:9px;border-top:1px solid var(--line)}.nav-links.open{display:flex}.nav-links button,.nav-links a{text-align:left}.logout-button{display:none}.menu-button{display:block}.user-pill div{display:none}.section-shell{width:min(100% - 24px,1240px)}.hero h1{font-size:54px;letter-spacing:-3px}.hero-visual{transform:scale(.86);margin:-35px 0}.section-heading,.dashboard-hero,.admin-hero{align-items:start;flex-direction:column}.product-grid{grid-template-columns:1fr}.account-promo{padding-bottom:80px}.account-preview{transform:none}.order-information{grid-template-columns:repeat(2,1fr)}.checkout-modal{padding:18px}.checkout-fields{grid-template-columns:1fr}.user-grid{grid-template-columns:1fr}.auth-panel-wrap{padding:20px}.auth-showcase{padding:35px 25px}.auth-copy h1{font-size:48px;letter-spacing:-3px}}
@media(max-width:560px){.auth-feature-grid{grid-template-columns:1fr}.auth-copy h1{font-size:39px}.auth-network-card b{display:none}.auth-panel{padding:23px}.brand-copy small{display:none}.hero{min-height:auto;padding-top:75px}.hero h1{font-size:40px}.hero-text{font-size:13px}.hero-actions{flex-direction:column}.hero-actions button{width:100%}.hero-trust{gap:15px;justify-content:space-between}.hero-trust strong{font-size:15px}.hero-visual{height:440px;transform:scale(.68);margin:-70px -100px}.section-heading h2,.account-promo h2,.dashboard-hero h1,.admin-hero h1{font-size:35px;letter-spacing:-2px}.stat-grid{grid-template-columns:1fr 1fr}.stat-card{min-height:125px;padding:15px}.stat-card strong{font-size:20px}.dashboard-page,.admin-page{padding-top:60px}.panel-card{padding:16px}.license-grid{grid-template-columns:1fr}.license-details{grid-template-columns:1fr}.admin-toolbar{flex-direction:column}.admin-toolbar select,.result-count{width:100%}.admin-order-head{grid-template-columns:1fr auto}.admin-order-head>.status-badge{grid-column:1/-1;grid-row:2}.admin-order-price{grid-column:2;grid-row:1}.order-information{grid-template-columns:1fr}.admin-controls{grid-template-columns:1fr}.admin-note-field,.admin-control-actions{grid-column:1}.plan-grid,.payment-tabs{grid-template-columns:1fr}.checkout-head{padding-right:35px}.checkout-head p{display:none}.footer{flex-direction:column;text-align:center}.footer p{flex:auto}.user-nav{margin-left:auto}.navbar{width:calc(100% - 16px)}.navbar .brand-copy strong{font-size:14px}.navbar .brand-mark{width:32px;height:32px}.user-pill{padding:4px}.user-pill>span{width:31px;height:31px}}

/* ===== APEX PREMIUM VISUAL UPGRADE ===== */
html{scroll-behavior:smooth;background:#030306}body{margin:0;background:#030306}.sn-app,.auth-page{background:radial-gradient(circle at 50% -10%,#171022 0,#06060a 38%,#020204 100%)}
.premium-scene{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}.scene-vignette{position:absolute;inset:0;background:radial-gradient(circle at center,transparent 20%,rgba(0,0,0,.32) 68%,rgba(0,0,0,.86) 100%);z-index:8}.scene-grid{position:absolute;inset:-10%;background-image:linear-gradient(rgba(255,255,255,.033) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.033) 1px,transparent 1px);background-size:58px 58px;transform:perspective(600px) rotateX(62deg) translateY(37%);transform-origin:center bottom;mask-image:linear-gradient(to bottom,transparent 5%,#000 46%,transparent 95%);animation:gridDrift 16s linear infinite}.scene-grid-secondary{transform:none;background-size:110px 110px;opacity:.16;animation:gridPulse 7s ease-in-out infinite}.scene-beam{position:absolute;width:2px;height:150vh;top:-25%;opacity:.24;background:linear-gradient(transparent,#c026ff 35%,#8b5cf6 65%,transparent);box-shadow:0 0 28px #c026ff;transform:rotate(25deg);animation:beamSweep 10s ease-in-out infinite}.beam-a{left:16%}.beam-b{right:20%;animation-delay:-4s;transform:rotate(-22deg)}.beam-c{left:54%;animation-delay:-7s;opacity:.12}.scene-orb{position:absolute;border-radius:50%;filter:blur(105px);mix-blend-mode:screen;animation:orbFloat 13s ease-in-out infinite alternate}.orb-red{width:520px;height:520px;background:#c026ff;left:-260px;top:-180px;opacity:.21}.orb-violet{width:650px;height:650px;background:#6d28d9;right:-300px;top:20%;opacity:.18;animation-delay:-5s}.orb-cyan{width:360px;height:360px;background:#00d9ff;left:40%;bottom:-240px;opacity:.08;animation-delay:-8s}.scene-meteors i{position:absolute;top:-15%;width:1px;height:115px;background:linear-gradient(transparent,#fff,#d946ef,transparent);transform:rotate(27deg);opacity:0;animation:meteor linear infinite}.scene-stars b{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;box-shadow:0 0 8px #fff,0 0 16px #8b5cf6;animation:starBlink ease-in-out infinite}.scene-runes span{position:absolute;color:rgba(255,255,255,.12);font:700 8px Orbitron;letter-spacing:3px;writing-mode:vertical-rl}.scene-runes span:nth-child(1){left:3%;top:25%}.scene-runes span:nth-child(2){right:4%;top:16%}.scene-runes span:nth-child(3){left:8%;bottom:13%}.scene-runes span:nth-child(4){right:8%;bottom:18%}.scene-runes span:nth-child(5){left:51%;top:5%;writing-mode:horizontal-tb}@keyframes gridDrift{to{background-position:0 58px,58px 0}}@keyframes gridPulse{50%{opacity:.28;transform:scale(1.035)}}@keyframes beamSweep{0%,100%{transform:translateX(-90px) rotate(25deg);opacity:.08}50%{transform:translateX(130px) rotate(25deg);opacity:.34}}@keyframes orbFloat{to{transform:translate(110px,80px) scale(1.16)}}@keyframes meteor{0%,70%{transform:translate3d(-150px,-250px,0) rotate(27deg);opacity:0}74%{opacity:.65}100%{transform:translate3d(300px,120vh,0) rotate(27deg);opacity:0}}@keyframes starBlink{50%{opacity:.15;transform:scale(.4)}}
.boot-screen{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#020204;color:#fff;font-family:Inter,system-ui;overflow:hidden;animation:bootExit .55s ease 1.45s forwards}.boot-core{position:relative;z-index:10;width:min(520px,calc(100% - 40px));display:flex;flex-direction:column;align-items:center}.boot-logo{position:relative;width:112px;height:112px;display:grid;place-items:center;border:1px solid rgba(232,121,249,.4);transform:rotate(45deg);background:linear-gradient(145deg,rgba(176,38,255,.18),rgba(124,58,237,.12));box-shadow:0 0 80px rgba(176,38,255,.24),inset 0 0 30px rgba(255,255,255,.04);animation:bootLogo 1.2s cubic-bezier(.2,.8,.2,1)}.boot-logo span{font:900 54px Orbitron;transform:rotate(-45deg);text-shadow:0 0 28px #d946ef}.boot-logo i,.boot-logo b{position:absolute;inset:-18px;border:1px solid rgba(139,92,246,.32);animation:bootOrbit 5s linear infinite}.boot-logo b{inset:-34px;border-color:rgba(168,85,247,.16);animation-direction:reverse;animation-duration:8s}.boot-copy{text-align:center;margin:40px 0 20px}.boot-copy small{display:block;color:#d8b4fe;font-size:9px;letter-spacing:5px;margin-bottom:11px}.boot-copy strong{font:800 15px Orbitron;letter-spacing:2px}.boot-progress{width:100%;height:3px;background:rgba(255,255,255,.07);overflow:hidden}.boot-progress i{display:block;width:100%;height:100%;background:linear-gradient(90deg,#7c3aed,#8b5cf6,#a855f7);box-shadow:0 0 18px #d946ef;transform-origin:left;animation:bootLoad 1.45s cubic-bezier(.3,.8,.2,1)}.boot-status{width:100%;display:flex;justify-content:space-between;margin-top:13px;color:#666371;font:700 7px Orbitron;letter-spacing:1.5px}@keyframes bootLogo{from{opacity:0;transform:rotate(10deg) scale(.3);filter:blur(10px)}}@keyframes bootOrbit{to{transform:rotate(360deg)}}@keyframes bootLoad{from{transform:scaleX(0)}}@keyframes bootExit{to{opacity:0;visibility:hidden;transform:scale(1.04)}}
.auth-scanline{position:fixed;inset:0;background:linear-gradient(transparent 49%,rgba(255,255,255,.025) 50%,transparent 51%);background-size:100% 7px;opacity:.2;pointer-events:none;z-index:1}.auth-showcase,.auth-panel-wrap{z-index:10}.auth-showcase:after{content:"";position:absolute;right:-1px;top:8%;bottom:8%;width:1px;background:linear-gradient(transparent,#d946ef,#7c3aed,transparent);box-shadow:0 0 18px #d946ef}.auth-copy h1{background:linear-gradient(180deg,#fff 15%,#c8c5d2 70%,#676371);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 12px 60px rgba(0,0,0,.7)}.auth-copy h1 em{background:linear-gradient(90deg,#d946ef,#a855f7,#00dfff);-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:0;color:transparent;filter:drop-shadow(0 0 20px rgba(217,70,239,.32))}.auth-feature-grid div{position:relative;overflow:hidden;transition:.4s cubic-bezier(.2,.8,.2,1)}.auth-feature-grid div:before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 20%,rgba(255,255,255,.08),transparent 70%);transform:translateX(-120%);transition:.6s}.auth-feature-grid div:hover{transform:translateY(-5px);border-color:rgba(217,70,239,.28);box-shadow:0 18px 45px rgba(0,0,0,.35)}.auth-feature-grid div:hover:before{transform:translateX(120%)}
.auth-panel{border-color:transparent;background:linear-gradient(#0d0c14,#07070b) padding-box,conic-gradient(from var(--panel-angle),rgba(217,70,239,.9),rgba(124,58,237,.18),rgba(168,85,247,.45),rgba(217,70,239,.9)) border-box;animation:panelBorder 8s linear infinite;box-shadow:0 50px 130px rgba(0,0,0,.72),0 0 100px rgba(124,58,237,.14),inset 0 1px rgba(255,255,255,.06)}@property --panel-angle{syntax:"<angle>";inherits:false;initial-value:0deg}@keyframes panelBorder{to{--panel-angle:360deg}}.panel-corners i{position:absolute;width:18px;height:18px;border-color:#d946ef;opacity:.7}.panel-corners i:nth-child(1){left:8px;top:8px;border-left:1px solid;border-top:1px solid}.panel-corners i:nth-child(2){right:8px;top:8px;border-right:1px solid;border-top:1px solid}.panel-corners i:nth-child(3){left:8px;bottom:8px;border-left:1px solid;border-bottom:1px solid}.panel-corners i:nth-child(4){right:8px;bottom:8px;border-right:1px solid;border-bottom:1px solid}.auth-panel-crown{display:flex;justify-content:space-between;align-items:center;margin:-8px 0 18px;font:800 7px Orbitron;letter-spacing:2px;color:#74717e}.auth-panel-crown span{color:#aaa7b4}.auth-panel-crown i{display:inline-block;width:5px;height:5px;border-radius:50%;background:#d946ef;box-shadow:0 0 10px #d946ef;margin-right:7px}.auth-panel-crown b{color:#d8b4fe}.auth-submit,.primary-button,.submit-order,.save-profile,.save-order-button{position:relative;overflow:hidden;background:linear-gradient(100deg,#e20c3e,#8a2be2 58%,#325cff);background-size:180% 100%;animation:buttonGradient 5s ease infinite;box-shadow:0 12px 38px rgba(124,58,237,.26),0 0 0 1px rgba(255,255,255,.07) inset}.auth-submit:before,.primary-button:before,.submit-order:before,.save-profile:before,.save-order-button:before{content:"";position:absolute;inset:-1px;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.38),transparent 68%);transform:translateX(-130%);animation:buttonShine 3.8s ease-in-out infinite}@keyframes buttonGradient{50%{background-position:100% 0}}@keyframes buttonShine{55%,100%{transform:translateX(130%)}}
.brand-mark{position:relative;animation:brandHover 5s ease-in-out infinite}.brand-mark:before,.brand-mark:after{content:"";position:absolute;inset:-8px;border:1px solid rgba(139,92,246,.28);animation:brandOrbit 9s linear infinite}.brand-mark:after{inset:-15px;border-color:rgba(168,85,247,.12);animation-direction:reverse;animation-duration:13s}@keyframes brandHover{50%{transform:rotate(45deg) translateY(-3px);box-shadow:0 0 48px rgba(176,38,255,.42)}}@keyframes brandOrbit{to{transform:rotate(360deg)}}
.navbar{background:linear-gradient(135deg,rgba(14,13,22,.88),rgba(5,5,8,.78));border-color:rgba(255,255,255,.11);box-shadow:0 20px 70px rgba(0,0,0,.45),0 0 35px rgba(124,58,237,.06);backdrop-filter:blur(28px) saturate(145%)}.navbar:before{content:"";position:absolute;left:10%;right:10%;bottom:-1px;height:1px;background:linear-gradient(90deg,transparent,#d946ef,#8b5cf6,transparent);box-shadow:0 0 13px #d946ef}.top-status-rail{position:relative;z-index:5;width:min(1180px,calc(100% - 64px));margin:88px auto -68px;height:30px;display:flex;align-items:center;justify-content:center;gap:15px;color:#666372;font:800 6px Orbitron;letter-spacing:1.4px}.top-status-rail div{display:flex;align-items:center;gap:6px}.top-status-rail div i{width:5px;height:5px;border-radius:50%;background:#d946ef;box-shadow:0 0 9px #d946ef}.top-status-rail b{color:#aaa6b5}.top-status-rail>span{width:1px;height:10px;background:rgba(255,255,255,.12)}.top-status-rail em{margin-left:auto;font-style:normal;color:#e879f9;border:1px solid rgba(217,70,239,.22);padding:5px 8px;background:rgba(176,38,255,.045)}
.hero{position:relative}.hero:before{content:"";position:absolute;left:-15%;top:14%;width:46%;height:70%;background:radial-gradient(circle,rgba(176,38,255,.12),transparent 68%);filter:blur(20px);pointer-events:none}.hero-copy,.hero-visual{position:relative;z-index:2}.hero h1{background:linear-gradient(180deg,#fff 0,#d6d2df 55%,#66616f 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 25px 55px rgba(0,0,0,.55))}.hero h1 span{background:linear-gradient(90deg,#b026ff,#d946ef 55%,#a855f7);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:0!important;filter:drop-shadow(0 0 25px rgba(176,38,255,.28))}.core-shield{box-shadow:0 0 90px rgba(176,38,255,.24),0 0 140px rgba(124,58,237,.13),inset 0 0 55px rgba(255,255,255,.05);animation:coreBreathe 4s ease-in-out infinite}@keyframes coreBreathe{50%{transform:scale(1.035);filter:brightness(1.16)}}.floating-card{background:linear-gradient(135deg,rgba(20,18,30,.9),rgba(6,6,10,.82));backdrop-filter:blur(20px);box-shadow:0 18px 55px rgba(0,0,0,.5),inset 0 1px rgba(255,255,255,.055)}.hero-hud{position:absolute;z-index:5;width:112px;padding:10px;border-left:1px solid rgba(217,70,239,.35);background:linear-gradient(90deg,rgba(176,38,255,.07),transparent);font-family:Orbitron}.hero-hud small{display:block;color:#6d6977;font-size:6px;letter-spacing:1.5px}.hero-hud strong{display:block;color:#dad7e2;font-size:10px;margin:4px 0}.hero-hud i{display:block;width:100%;height:2px;background:linear-gradient(90deg,#d946ef,transparent);box-shadow:0 0 8px #d946ef}.hud-left{left:5%;top:30%}.hud-right{right:2%;bottom:28%;border-left-color:#a855f7}.hud-right i{background:linear-gradient(90deg,#a855f7,transparent);box-shadow:0 0 8px #a855f7}.hero-console{position:absolute;left:50%;bottom:2%;transform:translateX(-50%);width:260px;padding:12px 14px;border:1px solid rgba(255,255,255,.08);background:rgba(5,5,9,.78);backdrop-filter:blur(14px);box-shadow:0 20px 55px rgba(0,0,0,.45);z-index:7}.hero-console>div{display:flex;justify-content:space-between;color:#777382;font:800 6px Orbitron;letter-spacing:1.2px;margin-bottom:8px}.hero-console>div span{color:#a9a5b4}.hero-console>div i{display:inline-block;width:5px;height:5px;border-radius:50%;background:#d946ef;box-shadow:0 0 8px #d946ef;margin-right:6px}.hero-console p{margin:5px 0;color:#74717f;font:600 7px Orbitron}.hero-console p em{color:#c084fc;font-style:normal;margin-right:6px}.premium-divider{position:relative;z-index:4;display:flex;align-items:center;gap:15px;margin-top:42px;margin-bottom:12px;color:#5e5b67;font:800 6px Orbitron;letter-spacing:2px}.premium-divider i{height:1px;flex:1;background:linear-gradient(90deg,transparent,rgba(217,70,239,.32),rgba(139,92,246,.25),transparent)}.premium-divider b{color:#8e8a99;font-size:7px}.premium-divider span:first-child{color:#e879f9}
.product-card,.panel-card,.admin-order-card,.license-card,.stat-card,.account-preview{background:linear-gradient(145deg,rgba(17,16,25,.88),rgba(5,5,8,.9));backdrop-filter:blur(18px) saturate(130%);box-shadow:0 25px 70px rgba(0,0,0,.35),inset 0 1px rgba(255,255,255,.045)}.product-card{transform-style:preserve-3d;perspective:1000px;animation:cardReveal .65s both}.product-card:nth-child(2){animation-delay:.08s}.product-card:nth-child(3){animation-delay:.16s}.product-card:nth-child(4){animation-delay:.24s}.product-card:nth-child(5){animation-delay:.32s}.product-card:nth-child(6){animation-delay:.4s}.product-card:hover{transform:translateY(-12px) rotateX(2deg) rotateY(-1.5deg);box-shadow:0 35px 90px rgba(0,0,0,.58),0 0 45px color-mix(in srgb,var(--accent),transparent 80%);border-color:color-mix(in srgb,var(--accent),transparent 50%)}.product-icon{box-shadow:0 0 35px color-mix(in srgb,var(--accent),transparent 72%);animation:iconFloat 4s ease-in-out infinite}@keyframes cardReveal{from{opacity:0;transform:translateY(35px) scale(.97);filter:blur(8px)}}@keyframes iconFloat{50%{transform:translateY(-5px) rotate(3deg)}}.dashboard-page,.admin-page{animation:viewReveal .5s ease both}.dashboard-hero,.admin-hero{position:relative;overflow:hidden;border:1px solid rgba(255,255,255,.08);background:linear-gradient(135deg,rgba(176,38,255,.04),rgba(124,58,237,.04),transparent);padding:24px}.stat-card{position:relative;overflow:hidden;transition:.35s}.stat-card:before{content:"";position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,transparent,var(--stat-color,#d946ef),transparent);animation:statScan 3s linear infinite}.stat-card:hover{transform:translateY(-6px);box-shadow:0 25px 65px rgba(0,0,0,.45)}.stat-card:nth-child(2){--stat-color:#8b5cf6}.stat-card:nth-child(3){--stat-color:#a855f7}.stat-card:nth-child(4){--stat-color:#d946ef}@keyframes statScan{from{transform:translateX(-100%)}to{transform:translateX(100%)}}@keyframes viewReveal{from{opacity:0;transform:translateY(15px);filter:blur(5px)}}
.modal-backdrop{animation:backdropIn .25s ease both}.checkout-modal{border-color:transparent;background:linear-gradient(#0d0c14,#07070b) padding-box,linear-gradient(135deg,#d946ef,rgba(124,58,237,.16),#a855f7) border-box;animation:modalIn .4s cubic-bezier(.2,.8,.2,1) both;box-shadow:0 70px 180px #000,0 0 120px rgba(124,58,237,.17)}@keyframes backdropIn{from{opacity:0}}@keyframes modalIn{from{opacity:0;transform:translateY(30px) scale(.97);filter:blur(8px)}}.cursor-aura{z-index:2;width:520px;height:520px;background:radial-gradient(circle,rgba(176,38,255,.105),rgba(139,92,246,.055) 34%,transparent 68%);mix-blend-mode:screen}.cursor-aura i{position:absolute;left:50%;top:50%;width:8px;height:8px;border:1px solid rgba(255,255,255,.25);transform:translate(-50%,-50%) rotate(45deg);box-shadow:0 0 14px #d946ef}
@media(max-width:1050px){.top-status-rail{margin-top:82px}.hero-console{bottom:-1%}}@media(max-width:800px){.top-status-rail{display:none}.hero-hud,.hero-console{display:none}.premium-divider{margin-top:0}.auth-showcase:after{display:none}.scene-runes{display:none}}@media(max-width:560px){.boot-logo{width:86px;height:86px}.boot-logo span{font-size:40px}.boot-copy strong{font-size:11px}.boot-status span:nth-child(2){display:none}.auth-panel-crown{margin-top:0}.premium-divider b{display:none}.scene-beam{opacity:.1}}
/* ===== INNER COMMAND CENTER — ULTRA PREMIUM UPGRADE ===== */
.premium-inside-hero{min-height:285px;align-items:center!important;border-color:rgba(255,255,255,.105)!important;background:radial-gradient(circle at 82% 45%,rgba(139,92,246,.16),transparent 28%),radial-gradient(circle at 12% 20%,rgba(176,38,255,.12),transparent 34%),linear-gradient(125deg,rgba(17,15,27,.94),rgba(6,6,11,.96))!important;box-shadow:0 35px 100px rgba(0,0,0,.46),inset 0 1px rgba(255,255,255,.055)!important;isolation:isolate}.premium-inside-hero:before{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 18%,rgba(255,255,255,.025) 42%,transparent 62%);transform:translateX(-110%);animation:insideHeroSweep 6s ease-in-out infinite;z-index:-1}.premium-inside-hero:after{content:"";position:absolute;inset:auto 0 0;height:1px;background:linear-gradient(90deg,transparent,#d946ef,#8b5cf6,#a855f7,transparent);box-shadow:0 0 22px rgba(139,92,246,.65)}@keyframes insideHeroSweep{55%,100%{transform:translateX(110%)}}
.dashboard-hero-copy{max-width:760px}.dashboard-access-tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}.dashboard-access-tags span{display:inline-flex;align-items:center;gap:7px;padding:8px 10px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.025);color:#7e7a88;font:800 6px Orbitron;letter-spacing:1.35px}.dashboard-access-tags span:first-child{color:#52f0ad;border-color:rgba(217,70,239,.18);background:rgba(217,70,239,.04)}.dashboard-access-tags i{width:5px;height:5px;border-radius:50%;background:#d946ef;box-shadow:0 0 10px #d946ef;animation:accessPulse 1.5s ease-in-out infinite}@keyframes accessPulse{50%{opacity:.25;transform:scale(.65)}}
.dashboard-hero-side{display:flex;align-items:center;gap:24px}.dashboard-reactor{--profile:75%;width:150px;height:150px;position:relative;display:grid;place-items:center;filter:drop-shadow(0 0 28px rgba(139,92,246,.22))}.dashboard-reactor:before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(#d946ef 0 var(--profile),rgba(255,255,255,.06) var(--profile) 100%);mask:radial-gradient(transparent 58%,#000 59%);animation:reactorGlow 3s ease-in-out infinite}.reactor-rings,.reactor-rings i{position:absolute;inset:8px;border:1px solid rgba(139,92,246,.24);border-radius:50%;animation:reactorSpin 10s linear infinite}.reactor-rings i:nth-child(1){inset:9px -3px;border-style:dashed;border-color:rgba(217,70,239,.32);animation-duration:7s}.reactor-rings i:nth-child(2){inset:-8px 15px;border-color:rgba(168,85,247,.15);animation-direction:reverse;animation-duration:13s}.reactor-rings i:nth-child(3){inset:22px -12px;border-color:rgba(255,255,255,.08);animation-duration:17s}.reactor-core{width:86px;height:86px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle,rgba(139,92,246,.18),rgba(6,6,10,.96) 70%);border:1px solid rgba(255,255,255,.1);box-shadow:inset 0 0 25px rgba(139,92,246,.13)}.reactor-core strong{font:900 20px Orbitron}.reactor-core small{font:800 6px Orbitron;color:#777381;letter-spacing:1px;margin-top:4px}@keyframes reactorSpin{to{transform:rotate(360deg)}}@keyframes reactorGlow{50%{filter:brightness(1.35);transform:scale(1.025)}}
.inside-overview-grid{display:grid;grid-template-columns:1.25fr .75fr;gap:15px;margin-bottom:15px}.compact-panel-title{margin-bottom:12px}.compact-panel-title>b{font-size:13px;color:#4df0aa;text-shadow:0 0 18px rgba(217,70,239,.5)}.live-activity-panel,.system-health-panel{min-height:310px;position:relative;overflow:hidden}.live-activity-panel:before,.system-health-panel:before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(255,255,255,.018),transparent);transform:translateX(-100%);animation:panelScan 7s linear infinite}.system-health-panel:before{animation-delay:-3.5s}@keyframes panelScan{to{transform:translateX(100%)}}
.activity-stream{display:grid;gap:8px}.activity-item{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:10px;padding:11px 12px;border:1px solid rgba(255,255,255,.055);background:linear-gradient(90deg,rgba(255,255,255,.025),transparent);animation:activityEnter .5s both;animation-delay:var(--delay)}.activity-item:hover{border-color:rgba(139,92,246,.28);transform:translateX(4px)}.activity-node{width:26px;height:26px;display:grid;place-items:center;border:1px solid rgba(217,70,239,.18);background:rgba(176,38,255,.055)}.activity-node i{width:6px;height:6px;border-radius:50%;background:#a855f7;box-shadow:0 0 12px #d946ef}.node-active i{background:#d946ef;box-shadow:0 0 12px #d946ef}.node-processing i{background:#a855f7;box-shadow:0 0 12px #a855f7}.activity-item div{display:flex;flex-direction:column;min-width:0}.activity-item strong{font:700 8px Orbitron}.activity-item small{color:#666371;font-size:7px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.activity-empty{min-height:170px;display:grid;place-items:center;align-content:center;color:#676471;gap:10px}.activity-empty i{font-size:28px;color:#e879f9}@keyframes activityEnter{from{opacity:0;transform:translateX(-18px);filter:blur(5px)}}
.system-health-panel{display:grid;grid-template-columns:150px 1fr;grid-template-rows:auto 1fr;gap:12px}.system-health-panel .panel-title{grid-column:1/-1}.health-orbit{position:relative;width:130px;height:130px;display:grid;place-items:center;align-self:center;justify-self:center;border-radius:50%;border:1px solid rgba(139,92,246,.24);box-shadow:0 0 45px rgba(139,92,246,.12),inset 0 0 35px rgba(139,92,246,.08)}.health-orbit:before{content:"";position:absolute;inset:12px;border:1px dashed rgba(217,70,239,.24);border-radius:50%;animation:reactorSpin 11s linear infinite}.health-orbit>div{text-align:center}.health-orbit strong{display:block;font:900 25px Orbitron}.health-orbit small{font:800 6px Orbitron;color:#777381;letter-spacing:1.5px}.health-orbit>i{position:absolute;width:7px;height:7px;border-radius:50%;background:#d946ef;box-shadow:0 0 14px #d946ef;animation:orbitNode 4s linear infinite}.health-orbit>i:nth-of-type(2){animation-delay:-1.33s;background:#8b5cf6;box-shadow:0 0 14px #8b5cf6}.health-orbit>i:nth-of-type(3){animation-delay:-2.66s;background:#a855f7;box-shadow:0 0 14px #a855f7}@keyframes orbitNode{from{transform:rotate(0deg) translateX(64px) rotate(0deg)}to{transform:rotate(360deg) translateX(64px) rotate(-360deg)}}.health-bars{display:grid;align-content:center;gap:18px}.health-bars>div>span{display:flex;justify-content:space-between;color:#716e7b;font:800 6px Orbitron;letter-spacing:1px}.health-bars b{color:#bab6c4}.health-bars>div>i{height:4px;display:block;margin-top:8px;background:rgba(255,255,255,.05);overflow:hidden}.health-bars em{display:block;height:100%;background:linear-gradient(90deg,#d946ef,#8b5cf6,#a855f7);box-shadow:0 0 12px rgba(139,92,246,.6);animation:healthFill 1.1s ease both}@keyframes healthFill{from{width:0!important}}
.elite-license-card{position:relative;overflow:hidden;animation:licenseRise .55s both;animation-delay:var(--license-delay);transition:.35s}.elite-license-card:before{content:"";position:absolute;left:-35%;top:-100%;width:60%;height:280%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.035),transparent);transform:rotate(15deg);animation:licenseSweep 7s ease-in-out infinite}.elite-license-card:hover{transform:translateY(-7px);border-color:rgba(139,92,246,.3);box-shadow:0 30px 75px rgba(0,0,0,.48),0 0 35px rgba(139,92,246,.1)}@keyframes licenseRise{from{opacity:0;transform:translateY(24px);filter:blur(5px)}}@keyframes licenseSweep{55%,100%{left:130%}}.license-core-row{display:grid;grid-template-columns:70px 1fr;align-items:center;gap:13px;margin:15px 0}.license-expiry-ring{width:66px;height:66px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#d946ef 0 var(--life),rgba(255,255,255,.055) var(--life) 100%);position:relative;filter:drop-shadow(0 0 14px rgba(217,70,239,.18))}.license-expiry-ring:before{content:"";position:absolute;inset:5px;border-radius:50%;background:#0b0a11;border:1px solid rgba(255,255,255,.065)}.license-expiry-ring>div{position:relative;text-align:center}.license-expiry-ring strong{display:block;font:900 14px Orbitron}.license-expiry-ring small{display:block;font:800 5px Orbitron;color:#777381;letter-spacing:1px}.license-signal span{display:flex;justify-content:space-between;color:#706d79;font:800 6px Orbitron;letter-spacing:.8px}.license-signal span b{color:#c084fc}.license-signal>i{display:block;height:3px;margin:8px 0;background:rgba(255,255,255,.055);overflow:hidden}.license-signal em{display:block;width:var(--life);height:100%;background:linear-gradient(90deg,#d946ef,#8b5cf6);box-shadow:0 0 10px #8b5cf6}.license-signal>small{color:#5f5c68;font-size:7px}
.admin-hero-radar{width:145px;height:145px;min-width:145px;border-radius:50%;position:relative;display:grid;place-items:center;background:repeating-radial-gradient(circle,rgba(217,70,239,.07) 0 1px,transparent 1px 22px);border:1px solid rgba(217,70,239,.2);overflow:hidden;box-shadow:0 0 50px rgba(217,70,239,.08)}.admin-hero-radar:before,.admin-hero-radar:after{content:"";position:absolute;background:rgba(217,70,239,.12)}.admin-hero-radar:before{width:1px;height:100%}.admin-hero-radar:after{height:1px;width:100%}.radar-sweep{position:absolute;inset:50% 50% 0 0;background:conic-gradient(from 0deg,rgba(217,70,239,.32),transparent 35deg);transform-origin:100% 0;animation:radarSweep 3s linear infinite}.radar-core{position:relative;z-index:2;text-align:center}.radar-core strong{display:block;font:900 25px Orbitron}.radar-core small{font:800 6px Orbitron;color:#d8b4fe;letter-spacing:1px}.admin-hero-radar>i{position:absolute;width:5px;height:5px;border-radius:50%;background:#d946ef;box-shadow:0 0 11px #d946ef}.admin-hero-radar>i:nth-of-type(1){left:31px;top:43px}.admin-hero-radar>i:nth-of-type(2){right:34px;bottom:38px;animation:accessPulse 1.4s infinite}.admin-hero-radar>i:nth-of-type(3){right:28px;top:34px;animation:accessPulse 1.8s infinite}@keyframes radarSweep{to{transform:rotate(360deg)}}
.admin-command-matrix{padding:0!important;margin:18px 0;overflow:hidden}.matrix-head{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--line);background:linear-gradient(90deg,rgba(176,38,255,.04),transparent)}.matrix-head div{display:flex;flex-direction:column}.matrix-head span{color:#c084fc;font:900 7px Orbitron;letter-spacing:1.5px}.matrix-head strong{font:700 13px Orbitron;margin-top:5px}.matrix-head>b{font:800 7px Orbitron;color:#777381;letter-spacing:1.2px}.matrix-stages{display:grid;grid-template-columns:repeat(6,1fr)}.matrix-stages button{height:92px;position:relative;border:0;border-right:1px solid var(--line);background:rgba(255,255,255,.012);color:#6e6b77;cursor:pointer;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:7px;transition:.3s;overflow:hidden}.matrix-stages button:last-child{border-right:0}.matrix-stages button:before{content:"";position:absolute;inset:auto 0 0;height:2px;background:linear-gradient(90deg,transparent,#8b5cf6,transparent);transform:scaleX(0);transition:.3s}.matrix-stages button:hover,.matrix-stages button.active{background:linear-gradient(180deg,rgba(139,92,246,.075),rgba(176,38,255,.025));color:#fff}.matrix-stages button:hover:before,.matrix-stages button.active:before{transform:scaleX(1)}.matrix-stages button i{width:8px;height:8px;border-radius:50%;background:#d946ef;box-shadow:0 0 12px #d946ef;animation:matrixPulse 1.8s ease-in-out infinite;animation-delay:var(--stage-delay)}.matrix-stages button:nth-child(3) i{background:#a855f7;box-shadow:0 0 12px #a855f7}.matrix-stages button:nth-child(4) i{background:#d946ef;box-shadow:0 0 12px #d946ef}.matrix-stages button span{font:800 6px Orbitron;letter-spacing:.8px}.matrix-stages button strong{font:900 16px Orbitron}@keyframes matrixPulse{50%{transform:scale(.55);opacity:.35}}
.elite-admin-card{position:relative;animation:adminCardIn .5s both;animation-delay:var(--order-delay);box-shadow:0 25px 75px rgba(0,0,0,.36),inset 0 1px rgba(255,255,255,.04)!important}.elite-admin-card:before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:linear-gradient(#d946ef,#8b5cf6,#a855f7);box-shadow:0 0 15px #8b5cf6}.elite-admin-card:hover{border-color:rgba(139,92,246,.25);box-shadow:0 35px 95px rgba(0,0,0,.52),0 0 40px rgba(139,92,246,.07)!important}@keyframes adminCardIn{from{opacity:0;transform:translateY(22px);filter:blur(6px)}}.order-stage-line{display:grid;grid-template-columns:repeat(4,1fr);padding:12px 21px;border-bottom:1px solid var(--line);background:rgba(255,255,255,.012)}.order-stage-line>div{position:relative;display:flex;align-items:center;gap:7px;color:#585561;font:800 6px Orbitron;letter-spacing:1px}.order-stage-line>div:not(:last-child):after{content:"";height:1px;position:absolute;left:18px;right:8px;top:6px;background:rgba(255,255,255,.075)}.order-stage-line i{width:13px;height:13px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(255,255,255,.12);background:#0b0a10;position:relative;z-index:1}.order-stage-line i b{width:5px;height:5px;border-radius:50%;background:#45424d}.order-stage-line .complete{color:#9c98a7}.order-stage-line .complete i{border-color:rgba(217,70,239,.28);box-shadow:0 0 12px rgba(217,70,239,.12)}.order-stage-line .complete i b{background:#d946ef;box-shadow:0 0 8px #d946ef}.order-stage-line .complete:not(:last-child):after{background:linear-gradient(90deg,#d946ef,rgba(217,70,239,.12))}.order-stage-line.terminal-stage .complete i b{background:#d946ef;box-shadow:0 0 8px #d946ef}.quick-command-row{grid-column:1/-1;display:flex;align-items:center;gap:6px;padding:8px;border:1px solid rgba(255,255,255,.055);background:rgba(255,255,255,.018)}.quick-command-row>span{margin-right:auto;color:#666371;font:800 6px Orbitron;letter-spacing:1px}.quick-command-row button{height:29px;padding:0 9px;border:1px solid rgba(139,92,246,.2);background:rgba(139,92,246,.055);color:#aca2d8;font:800 6px Orbitron;letter-spacing:.7px;cursor:pointer;transition:.25s}.quick-command-row button:hover{color:#fff;border-color:rgba(139,92,246,.5);box-shadow:0 0 16px rgba(139,92,246,.16)}.quick-command-row button.danger{border-color:rgba(217,70,239,.2);background:rgba(217,70,239,.045);color:#e879f9}
.user-card{position:relative;overflow:hidden;transition:.3s}.user-card:after{content:"";position:absolute;inset:auto 0 0;height:1px;background:linear-gradient(90deg,transparent,#8b5cf6,transparent);transform:scaleX(0);transition:.3s}.user-card:hover{transform:translateY(-4px);border-color:rgba(139,92,246,.24);background:rgba(139,92,246,.035)}.user-card:hover:after{transform:scaleX(1)}
@media(max-width:1050px){.dashboard-hero-side{flex-direction:column}.inside-overview-grid{grid-template-columns:1fr}.admin-hero-radar{display:none}.matrix-stages{grid-template-columns:repeat(3,1fr)}.matrix-stages button:nth-child(3){border-right:0}.matrix-stages button:nth-child(-n+3){border-bottom:1px solid var(--line)}}
@media(max-width:800px){.premium-inside-hero{min-height:auto}.dashboard-hero-side{width:100%;flex-direction:row;justify-content:space-between}.dashboard-reactor{width:110px;height:110px}.reactor-core{width:66px;height:66px}.reactor-core strong{font-size:15px}.system-health-panel{grid-template-columns:1fr}.health-orbit{display:none}.matrix-stages button{height:74px}.quick-command-row{flex-wrap:wrap}.quick-command-row>span{width:100%}}
@media(max-width:560px){.dashboard-hero-side{align-items:stretch;flex-direction:column}.dashboard-reactor{align-self:center}.dashboard-access-tags span:nth-child(n+2){display:none}.inside-overview-grid{gap:10px}.activity-item{grid-template-columns:27px 1fr}.activity-item .status-badge{grid-column:2}.system-health-panel{display:block}.health-bars{margin-top:18px}.matrix-stages{grid-template-columns:repeat(2,1fr)}.matrix-stages button:nth-child(2n){border-right:0}.matrix-stages button:nth-child(3){border-right:1px solid var(--line)}.matrix-stages button:nth-child(-n+4){border-bottom:1px solid var(--line)}.order-stage-line{padding:10px 12px}.order-stage-line>div span{display:none}.quick-command-row button{flex:1}.license-core-row{grid-template-columns:62px 1fr}}


/* =========================================================
   SUPERNEX MIDNIGHT QUANTUM — ULTRA PURPLE VISUAL SYSTEM
   ========================================================= */
:root{
  --red:#c026ff;--violet:#8b5cf6;--cyan:#c084fc;
  --panel:rgba(8,4,18,.82);--line:rgba(190,130,255,.14);--muted:#a59bb9;
  --midnight:#030106;--midnight-2:#090312;--purple-glow:#a855f7;--pink-glow:#e879f9;
}
html{background:#030106;scrollbar-color:#7c3aed #08030f}
body{margin:0;background:#030106}
.sn-app,.auth-page{background:
  radial-gradient(circle at 50% -18%,rgba(139,92,246,.22),transparent 38%),
  radial-gradient(circle at 90% 42%,rgba(192,38,255,.13),transparent 32%),
  radial-gradient(circle at 8% 72%,rgba(88,28,135,.17),transparent 36%),
  linear-gradient(155deg,#020104 0%,#07020d 46%,#030106 100%);
}
.sn-app:before,.auth-page:before{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;background:
  radial-gradient(circle at var(--mouse-x,50vw) var(--mouse-y,50vh),rgba(168,85,247,.13),transparent 19%),
  linear-gradient(115deg,transparent 20%,rgba(139,92,246,.025) 45%,transparent 70%);mix-blend-mode:screen}
.sn-app:after,.auth-page:after{content:"";position:fixed;inset:0;z-index:1;pointer-events:none;box-shadow:inset 0 0 180px 55px rgba(0,0,0,.88);background:repeating-linear-gradient(0deg,transparent 0 3px,rgba(168,85,247,.012) 3px 4px)}
.premium-scene{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.scene-grid,.background-grid,.auth-grid{background-image:linear-gradient(rgba(168,85,247,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(168,85,247,.045) 1px,transparent 1px);background-size:58px 58px;transform:perspective(700px) rotateX(0deg);animation:midnightGrid 16s linear infinite}
.scene-grid-secondary{background-size:232px 232px;opacity:.22;animation-direction:reverse;animation-duration:25s}
@keyframes midnightGrid{to{background-position:0 58px,58px 0}}
.scene-vignette{background:radial-gradient(circle at center,transparent 20%,rgba(0,0,0,.82) 95%)}
.scene-orb{filter:blur(105px)!important;opacity:.22!important;mix-blend-mode:screen}
.orb-red{background:#7c3aed!important}.orb-violet{background:#c026ff!important}.orb-cyan{background:#581c87!important}
.quantum-nebula{position:absolute;width:42vw;height:42vw;border-radius:50%;filter:blur(100px);opacity:.12;mix-blend-mode:screen;animation:nebulaDrift 15s ease-in-out infinite alternate}
.nebula-a{left:14%;top:12%;background:conic-gradient(#4c1d95,#c026ff,#581c87,#4c1d95)}.nebula-b{right:3%;bottom:0;background:conic-gradient(#312e81,#8b5cf6,#d946ef,#312e81);animation-delay:-7s}
@keyframes nebulaDrift{to{transform:translate3d(6vw,4vh,0) rotate(28deg) scale(1.22)}}
.quantum-web{position:absolute;inset:0;opacity:.16}.quantum-web i{position:absolute;left:50%;top:50%;width:1px;height:78vmax;background:linear-gradient(transparent,rgba(192,132,252,.7),transparent);transform-origin:50% 0;animation:webSpin 28s linear infinite}.quantum-web i:nth-child(2){transform:rotate(30deg);animation-delay:-4s}.quantum-web i:nth-child(3){transform:rotate(60deg);animation-delay:-8s}.quantum-web i:nth-child(4){transform:rotate(90deg);animation-delay:-12s}.quantum-web i:nth-child(5){transform:rotate(120deg);animation-delay:-16s}.quantum-web i:nth-child(6){transform:rotate(150deg);animation-delay:-20s}@keyframes webSpin{to{rotate:360deg}}
.scene-stars b{background:#eadcff!important;box-shadow:0 0 10px #c084fc,0 0 24px #7c3aed!important}.scene-meteors i{background:linear-gradient(transparent,#c084fc,transparent)!important;box-shadow:0 0 12px #a855f7}.scene-runes span{color:rgba(216,180,254,.22)!important;text-shadow:0 0 18px rgba(168,85,247,.3)}
.cursor-aura{width:560px;height:560px;background:radial-gradient(circle,rgba(192,38,255,.15),rgba(124,58,237,.06) 36%,transparent 67%);filter:blur(8px)}

/* midnight glass shell */
.navbar,.auth-panel,.panel-card,.product-card,.checkout-modal,.dashboard-hero,.admin-hero,.branding-feature,.deployment-card,.hero-console,.floating-card,.stat-card,.admin-toolbar,.user-card,.license-card{
  background:linear-gradient(145deg,rgba(15,7,29,.88),rgba(5,2,11,.88))!important;
  border-color:rgba(192,132,252,.15)!important;
  box-shadow:0 28px 90px rgba(0,0,0,.58),inset 0 1px rgba(255,255,255,.035),0 0 0 1px rgba(124,58,237,.025)!important;
  backdrop-filter:blur(24px) saturate(135%);
}
.panel-card,.product-card,.stat-card,.license-card,.user-card,.elite-admin-card{position:relative;isolation:isolate;overflow:hidden}
.panel-card:after,.stat-card:after,.license-card:after,.user-card:after{content:"";position:absolute;z-index:-1;inset:-1px;background:linear-gradient(115deg,transparent 25%,rgba(168,85,247,.08),transparent 60%);transform:translateX(-120%);animation:midnightSheen 8s ease-in-out infinite}
@keyframes midnightSheen{55%,100%{transform:translateX(120%)}}
.panel-card:hover,.stat-card:hover,.license-card:hover,.user-card:hover{border-color:rgba(192,132,252,.34)!important;box-shadow:0 32px 100px rgba(0,0,0,.64),0 0 45px rgba(126,34,206,.13),inset 0 1px rgba(255,255,255,.055)!important}
.section-kicker,.auth-kicker,.product-label,.matrix-head span{color:#d8b4fe!important;text-shadow:0 0 16px rgba(192,132,252,.45)}
h1 em,h2 em,.brand-copy strong span{background:linear-gradient(90deg,#f5eaff,#c084fc,#a855f7,#e879f9);-webkit-background-clip:text;background-clip:text;color:transparent!important;text-shadow:none!important;filter:drop-shadow(0 0 20px rgba(168,85,247,.25))}
.primary-button,.auth-submit,.product-footer button,.save-button,.checkout-submit{background:linear-gradient(100deg,#5b21b6,#8b5cf6 48%,#c026ff)!important;border:1px solid rgba(216,180,254,.32)!important;box-shadow:0 12px 38px rgba(91,33,182,.38),0 0 24px rgba(168,85,247,.22),inset 0 1px rgba(255,255,255,.2)!important;position:relative;overflow:hidden}
.primary-button:before,.auth-submit:before,.product-footer button:before,.save-button:before,.checkout-submit:before{content:"";position:absolute;inset:-80% auto -80% -30%;width:32%;transform:rotate(18deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.62),transparent);animation:buttonPlasma 3.8s ease-in-out infinite}
@keyframes buttonPlasma{65%,100%{left:125%}}
.primary-button:hover,.auth-submit:hover,.product-footer button:hover,.save-button:hover,.checkout-submit:hover{transform:translateY(-3px) scale(1.015);filter:brightness(1.18);box-shadow:0 18px 48px rgba(91,33,182,.5),0 0 42px rgba(192,38,255,.38)!important}
.input-shell,input,select,textarea{background:rgba(4,1,10,.72)!important;border-color:rgba(192,132,252,.14)!important}.input-shell:focus-within,input:focus,select:focus,textarea:focus{border-color:rgba(192,132,252,.55)!important;box-shadow:0 0 0 3px rgba(168,85,247,.09),0 0 30px rgba(126,34,206,.12)!important}

/* auth becomes a midnight vault */
.auth-showcase{background:linear-gradient(125deg,rgba(9,3,20,.25),rgba(76,29,149,.05));border-color:rgba(192,132,252,.11)}
.auth-panel-wrap:before{content:"";position:absolute;width:460px;height:460px;border-radius:50%;background:conic-gradient(from 0deg,transparent,#7c3aed,transparent,#c026ff,transparent);filter:blur(55px);opacity:.18;animation:vaultOrbit 8s linear infinite}@keyframes vaultOrbit{to{transform:rotate(360deg)}}
.auth-panel{box-shadow:0 45px 130px rgba(0,0,0,.72),0 0 70px rgba(88,28,135,.18),inset 0 0 70px rgba(76,29,149,.035)!important}
.auth-panel-glow{background:conic-gradient(from var(--spin,0deg),transparent,#7c3aed,#c026ff,#a855f7,transparent)!important;animation:vaultBorder 5s linear infinite}@property --spin{syntax:"<angle>";inherits:false;initial-value:0deg}@keyframes vaultBorder{to{--spin:360deg}}
.auth-feature-grid>div:hover{border-color:rgba(192,132,252,.32)!important;box-shadow:0 0 34px rgba(124,58,237,.11)}
.auth-network-card{background:linear-gradient(90deg,rgba(91,33,182,.14),rgba(192,38,255,.05))!important;border-color:rgba(192,132,252,.2)!important}

/* home quantum scanner */
.hero{min-height:760px}.hero-copy h1{filter:drop-shadow(0 0 34px rgba(124,58,237,.12))}.hero-edition{border-color:rgba(192,132,252,.22)!important;background:linear-gradient(90deg,rgba(91,33,182,.15),rgba(192,38,255,.04))!important;box-shadow:0 0 34px rgba(124,58,237,.09)}
.hero-visual{filter:drop-shadow(0 42px 80px rgba(0,0,0,.75));isolation:isolate}.hero-visual:before{content:"";position:absolute;width:78%;height:78%;border-radius:50%;background:radial-gradient(circle,rgba(168,85,247,.14),transparent 65%);filter:blur(14px);animation:heroAura 3.6s ease-in-out infinite}@keyframes heroAura{50%{transform:scale(1.15);opacity:.55}}
.quantum-scan-shell{position:absolute;inset:5%;border-radius:50%;display:grid;place-items:center;transform-style:preserve-3d;animation:scannerFloat 6s ease-in-out infinite}@keyframes scannerFloat{50%{transform:translateY(-9px) rotateX(4deg)}}
.scanner-ring{border-color:rgba(192,132,252,.23)!important;box-shadow:inset 0 0 30px rgba(124,58,237,.05),0 0 25px rgba(124,58,237,.08)!important}.ring-one{inset:3%!important;animation:quantumRing 14s linear infinite!important}.ring-two{inset:15%!important;border-style:dashed!important;animation:quantumRing 9s linear infinite reverse!important}.ring-three{position:absolute;inset:28%;border:1px dotted rgba(232,121,249,.35);border-radius:50%;animation:quantumRing 5s linear infinite}@keyframes quantumRing{to{transform:rotate(360deg)}}
.scanner-orbit{position:absolute;inset:0;border-radius:50%;animation:quantumRing 7s linear infinite}.scanner-orbit-b{inset:17%;animation-duration:4.8s;animation-direction:reverse}.scanner-orbit i{position:absolute;left:50%;top:-4px;width:9px;height:9px;border-radius:50%;background:#e879f9;box-shadow:0 0 10px #e879f9,0 0 26px #a855f7}.scanner-orbit-b i{background:#c4b5fd;box-shadow:0 0 12px #c4b5fd,0 0 24px #7c3aed}
.scanner-line{width:1px!important;height:48%!important;top:50%!important;left:50%!important;transform-origin:50% 0!important;background:linear-gradient(#f5eaff,rgba(168,85,247,.4),transparent)!important;box-shadow:0 0 14px #c084fc;animation:scanNeedle 3.2s linear infinite!important}@keyframes scanNeedle{to{transform:rotate(360deg)}}
.scanner-pulse{position:absolute;width:26%;height:26%;border-radius:50%;border:1px solid rgba(216,180,254,.38);box-shadow:0 0 35px rgba(168,85,247,.18),inset 0 0 28px rgba(168,85,247,.08);animation:scanPulse 2.6s ease-out infinite}@keyframes scanPulse{to{width:92%;height:92%;opacity:0}}
.scan-target{position:absolute;width:7px;height:7px;border-radius:50%;background:#e879f9;box-shadow:0 0 7px #e879f9,0 0 20px #c026ff;animation:targetBlink 1.4s ease-in-out infinite}.target-a{left:22%;top:31%}.target-b{right:19%;top:42%;animation-delay:-.5s}.target-c{left:39%;bottom:17%;animation-delay:-.9s}@keyframes targetBlink{50%{opacity:.2;transform:scale(.55)}}
.core-shield{border-color:rgba(216,180,254,.42)!important;background:radial-gradient(circle,rgba(168,85,247,.23),rgba(22,7,43,.92) 55%,rgba(4,1,10,.97))!important;box-shadow:0 0 55px rgba(168,85,247,.34),0 0 130px rgba(76,29,149,.25),inset 0 0 45px rgba(192,132,252,.12)!important;animation:coreLevitate 4.4s ease-in-out infinite}@keyframes coreLevitate{50%{transform:translateY(-8px) scale(1.025);filter:brightness(1.15)}}
.shield-symbol{color:#f3e8ff!important;text-shadow:0 0 12px #fff,0 0 28px #c084fc,0 0 52px #7c3aed!important}.visual-crown{background:rgba(7,2,15,.88)!important;border-color:rgba(192,132,252,.22)!important;box-shadow:0 0 26px rgba(124,58,237,.12)}.visual-crown i{width:6px;height:6px;border-radius:50%;background:#e879f9;box-shadow:0 0 12px #e879f9;animation:targetBlink 1s infinite}.visual-crown b{color:#d8b4fe;margin-left:8px;font-size:6px;letter-spacing:1px}
.floating-card{animation:floatCard 4.5s ease-in-out infinite!important;border-color:rgba(192,132,252,.17)!important}.floating-card:nth-of-type(even){animation-delay:-2.2s!important}@keyframes floatCard{50%{transform:translateY(-10px) rotate(.7deg);box-shadow:0 24px 65px rgba(0,0,0,.56),0 0 30px rgba(124,58,237,.12)!important}}

/* premium product armor */
.product-card{border-color:rgba(192,132,252,.12)!important;background:radial-gradient(circle at 88% 0,rgba(168,85,247,.12),transparent 28%),linear-gradient(155deg,rgba(15,7,29,.96),rgba(4,1,10,.96))!important;transition:transform .48s cubic-bezier(.2,.8,.2,1),border-color .35s,box-shadow .35s!important}.product-card:after{content:"";position:absolute;inset:-1px;pointer-events:none;background:linear-gradient(120deg,transparent 20%,rgba(216,180,254,.12) 48%,transparent 62%);transform:translateX(-120%);animation:armorSweep 7s ease-in-out infinite}@keyframes armorSweep{60%,100%{transform:translateX(120%)}}.product-card:hover{transform:translateY(-13px) scale(1.018)!important;border-color:color-mix(in srgb,var(--accent) 50%,transparent)!important;box-shadow:0 38px 110px rgba(0,0,0,.68),0 0 45px color-mix(in srgb,var(--accent) 18%,transparent),inset 0 1px rgba(255,255,255,.06)!important}.product-icon{box-shadow:0 0 32px color-mix(in srgb,var(--accent) 24%,transparent),inset 0 0 20px color-mix(in srgb,var(--accent) 10%,transparent)!important}.stock-badge i,.status-light,.admin-live i{background:#d8b4fe!important;box-shadow:0 0 12px #d8b4fe,0 0 24px #7c3aed!important}.product-branding-chip{background:linear-gradient(90deg,rgba(91,33,182,.16),rgba(192,38,255,.05))!important;border-color:rgba(192,132,252,.18)!important}

/* customer reactor and telemetry */
.premium-inside-hero{background:radial-gradient(circle at 85% 50%,rgba(168,85,247,.14),transparent 32%),linear-gradient(135deg,rgba(14,6,28,.94),rgba(4,1,10,.95))!important;box-shadow:0 36px 120px rgba(0,0,0,.65),0 0 65px rgba(76,29,149,.12)!important}.premium-inside-hero:before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 34%,rgba(192,132,252,.055) 48%,transparent 63%);animation:insideScan 6s ease-in-out infinite}@keyframes insideScan{from{transform:translateX(-110%)}to{transform:translateX(110%)}}
.dashboard-reactor{filter:drop-shadow(0 0 25px rgba(168,85,247,.3))}.reactor-rings i{border-color:rgba(192,132,252,.3)!important}.reactor-rings i:nth-child(1){animation-duration:8s!important}.reactor-rings i:nth-child(2){animation-duration:5s!important}.reactor-rings i:nth-child(3){animation-duration:3s!important}.reactor-core{background:radial-gradient(circle,rgba(168,85,247,.26),rgba(7,2,15,.98) 68%)!important;border-color:rgba(216,180,254,.36)!important;box-shadow:0 0 38px rgba(168,85,247,.24),inset 0 0 22px rgba(168,85,247,.09)!important}.reactor-core strong{color:#f3e8ff;text-shadow:0 0 16px #c084fc}.license-expiry-ring{background:conic-gradient(#c026ff 0 var(--life),rgba(255,255,255,.055) var(--life) 100%)!important;filter:drop-shadow(0 0 18px rgba(168,85,247,.25))}.license-expiry-ring:before{background:#07020f!important}.health-bars em,.license-signal em,.license-meter i{background:linear-gradient(90deg,#5b21b6,#a855f7,#e879f9)!important;box-shadow:0 0 14px rgba(168,85,247,.6)!important}

/* V2 quantum radar */
.admin-hero-radar.radar-v2{width:188px;height:188px;min-width:188px;background:radial-gradient(circle,rgba(168,85,247,.12),rgba(6,2,13,.92) 58%,rgba(3,1,8,.98))!important;border:1px solid rgba(216,180,254,.28)!important;box-shadow:0 0 35px rgba(168,85,247,.24),0 0 90px rgba(76,29,149,.22),inset 0 0 48px rgba(168,85,247,.08)!important;overflow:visible!important;isolation:isolate}
.radar-v2:before,.radar-v2:after{background:linear-gradient(transparent,rgba(192,132,252,.22),transparent)!important;z-index:1}.radar-v2:after{background:linear-gradient(90deg,transparent,rgba(192,132,252,.22),transparent)!important}
.radar-halo{position:absolute;inset:-18px;border-radius:50%;border:1px solid rgba(168,85,247,.14);box-shadow:0 0 40px rgba(168,85,247,.13);animation:haloBreath 2.7s ease-in-out infinite}.radar-halo:before,.radar-halo:after{content:"";position:absolute;inset:7px;border-radius:50%;border-top:2px solid #c084fc;border-right:2px solid transparent;animation:radarOrbit 6s linear infinite}.radar-halo:after{inset:-8px;border-top-color:#e879f9;animation-direction:reverse;animation-duration:9s}@keyframes haloBreath{50%{transform:scale(1.045);opacity:.65}}@keyframes radarOrbit{to{transform:rotate(360deg)}}
.radar-grid{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:repeating-radial-gradient(circle,rgba(192,132,252,.11) 0 1px,transparent 1px 24px),repeating-conic-gradient(from 0deg,rgba(168,85,247,.075) 0 1deg,transparent 1deg 30deg);mask-image:radial-gradient(circle,#000 60%,transparent 76%)}
.radar-ring{position:absolute;border-radius:50%;border:1px solid rgba(192,132,252,.14)}.radar-ring-a{inset:18%}.radar-ring-b{inset:34%;border-style:dashed;animation:radarOrbit 8s linear infinite}.radar-ring-c{inset:7%;border-style:dotted;animation:radarOrbit 13s linear infinite reverse}
.radar-v2 .radar-sweep{position:absolute!important;inset:50% 50% 0 0!important;background:conic-gradient(from -7deg,rgba(232,121,249,.58),rgba(168,85,247,.16) 18deg,transparent 48deg)!important;transform-origin:100% 0!important;filter:drop-shadow(0 0 8px #c084fc);animation:radarSweep 2.7s linear infinite!important;z-index:2}.radar-sweep-secondary{opacity:.28;animation-duration:6.4s!important;animation-direction:reverse!important;background:conic-gradient(from -4deg,rgba(196,181,253,.4),transparent 31deg)!important}
.radar-beam{position:absolute;left:50%;top:50%;width:1px;height:43%;transform-origin:50% 0;background:linear-gradient(#f3e8ff,rgba(192,132,252,.5),transparent);box-shadow:0 0 12px #c084fc;animation:radarBeam 2.7s linear infinite;z-index:3}@keyframes radarBeam{to{transform:rotate(360deg)}}
.radar-core{width:74px;height:74px;border-radius:50%;display:flex!important;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(168,85,247,.28),rgba(6,2,13,.96) 68%)!important;border:1px solid rgba(216,180,254,.34);box-shadow:0 0 28px rgba(168,85,247,.28),inset 0 0 18px rgba(168,85,247,.12);z-index:5!important}.radar-core:before{content:"";position:absolute;inset:-7px;border-radius:50%;border:1px dashed rgba(192,132,252,.25);animation:radarOrbit 5s linear infinite}.radar-core span{font:800 5px Orbitron;color:#d8b4fe;letter-spacing:1.4px}.radar-core strong{font-size:27px!important;color:#fff;text-shadow:0 0 15px #c084fc}.radar-core small{color:#a78bfa!important;font-size:5px!important}
.radar-coordinate{position:absolute;z-index:6;font:800 5px Orbitron;color:rgba(216,180,254,.55);letter-spacing:1px}.coordinate-a{left:10px;top:50%}.coordinate-b{right:9px;top:28%}
.radar-v2 .radar-blip{position:absolute!important;width:6px!important;height:6px!important;border-radius:50%!important;background:#f0abfc!important;box-shadow:0 0 7px #f0abfc,0 0 18px #c026ff!important;z-index:6;animation:blipEcho 1.5s ease-out infinite!important}.radar-v2 .radar-blip:after{content:"";position:absolute;inset:-2px;border-radius:50%;border:1px solid #e879f9;animation:blipWave 1.5s ease-out infinite}.blip-a{left:27%!important;top:29%!important}.blip-b{right:23%!important;bottom:28%!important;animation-delay:-.4s!important}.blip-c{right:18%!important;top:29%!important;animation-delay:-.7s!important}.blip-d{left:21%!important;bottom:23%!important;animation-delay:-1.05s!important}.blip-e{right:41%!important;top:14%!important;animation-delay:-1.3s!important}@keyframes blipEcho{50%{opacity:.35;transform:scale(.55)}}@keyframes blipWave{to{inset:-14px;opacity:0}}

/* admin matrix and commands */
.admin-command-matrix{box-shadow:0 28px 95px rgba(0,0,0,.58),0 0 45px rgba(76,29,149,.1)!important}.matrix-head{background:linear-gradient(90deg,rgba(91,33,182,.16),rgba(192,38,255,.03))!important}.matrix-stages button:before{background:linear-gradient(90deg,transparent,#c084fc,#e879f9,transparent)!important}.matrix-stages button:hover,.matrix-stages button.active{background:radial-gradient(circle at 50% 100%,rgba(168,85,247,.18),transparent 66%)!important}.matrix-stages button i{background:#a855f7!important;box-shadow:0 0 10px #a855f7,0 0 25px #7c3aed!important}.matrix-stages button:nth-child(2n) i{background:#c084fc!important}.matrix-stages button:nth-child(3n) i{background:#e879f9!important}.elite-admin-card:before{background:linear-gradient(#e879f9,#8b5cf6,#5b21b6)!important;box-shadow:0 0 20px #8b5cf6!important}.order-stage-line .complete i{border-color:rgba(192,132,252,.35)!important;box-shadow:0 0 14px rgba(168,85,247,.18)!important}.order-stage-line .complete i b{background:#c084fc!important;box-shadow:0 0 9px #c084fc!important}.order-stage-line .complete:not(:last-child):after{background:linear-gradient(90deg,#a855f7,rgba(168,85,247,.14))!important}.quick-command-row button{border-color:rgba(192,132,252,.24)!important;background:rgba(91,33,182,.12)!important;color:#d8b4fe!important}.quick-command-row button:hover{border-color:rgba(232,121,249,.48)!important;box-shadow:0 0 22px rgba(168,85,247,.22)!important}

/* status spectrum stays purple-only */
.status-badge{border-color:rgba(192,132,252,.2)!important;background:rgba(91,33,182,.1)!important;color:#d8b4fe!important}.status-badge i{background:#c084fc!important;box-shadow:0 0 10px #c084fc!important}.status-active{color:#f0abfc!important;border-color:rgba(232,121,249,.28)!important}.status-rejected,.status-expired{color:#a78bfa!important;filter:saturate(.65)}
.ticker{border-color:rgba(192,132,252,.1)!important;background:rgba(5,1,11,.7)!important}.ticker i{color:#c084fc!important;text-shadow:0 0 12px #7c3aed}.premium-divider i{background:linear-gradient(90deg,transparent,#7c3aed,#c084fc,transparent)!important}
.footer{background:linear-gradient(180deg,transparent,#040108)!important;border-color:rgba(192,132,252,.1)!important}

@media(max-width:1050px){.admin-hero-radar.radar-v2{display:grid!important;width:150px;height:150px;min-width:150px}.radar-core{width:62px;height:62px}.radar-core strong{font-size:22px!important}}
@media(max-width:800px){.hero{min-height:auto}.admin-hero-radar.radar-v2{width:132px;height:132px;min-width:132px}.quantum-web{opacity:.08}.cursor-aura{display:none}}
@media(max-width:560px){.admin-hero-radar.radar-v2{width:118px;height:118px;min-width:118px;margin:18px auto}.radar-coordinate{display:none}.radar-core{width:54px;height:54px}.radar-core strong{font-size:18px!important}.quantum-nebula{width:90vw;height:90vw}.scene-grid{background-size:42px 42px}.hero-visual{transform:scale(.88);margin-inline:-5%}}

@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.001ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important}}


/* ===== REALTIME NEBULA EDITION OVERRIDES ===== */
:root { --midnight:#05020d; --midnight-2:#090318; --purple:#9b5cff; --purple-hot:#d946ef; --purple-blue:#6d5cff; }
html { background:#030108; }
body { background:radial-gradient(circle at 50% -10%,#1a0636 0,#070211 38%,#020106 100%); }
button, a, [data-motion] { position:relative; isolation:isolate; }
button:not(:disabled), a, [data-motion] { -webkit-tap-highlight-color:transparent; }
.motion-ripple { position:absolute!important; z-index:99!important; width:12px!important; height:12px!important; border-radius:50%!important; pointer-events:none!important; transform:translate(-50%,-50%) scale(0); background:radial-gradient(circle,rgba(255,255,255,.95) 0,rgba(205,150,255,.65) 28%,rgba(147,51,234,.18) 62%,transparent 72%); box-shadow:0 0 18px rgba(210,140,255,.9); animation:motionRipple .72s cubic-bezier(.15,.72,.2,1) forwards; }
.motion-impact { animation:motionImpact .38s cubic-bezier(.2,.8,.2,1); }
@keyframes motionRipple { to { transform:translate(-50%,-50%) scale(20); opacity:0; } }
@keyframes motionImpact { 0%{transform:scale(1)} 38%{transform:scale(.965)} 100%{transform:scale(1)} }
main { animation:viewMaterialize .62s cubic-bezier(.18,.82,.2,1); }
@keyframes viewMaterialize { from{opacity:0; transform:translateY(18px) scale(.992); filter:blur(7px)} to{opacity:1; transform:none; filter:none} }
.premium-scene { background:#020106; }
.deep-space-gradient { position:absolute; inset:-20%; background:radial-gradient(ellipse at 20% 16%,rgba(126,34,206,.22),transparent 34%),radial-gradient(ellipse at 78% 26%,rgba(79,70,229,.18),transparent 31%),radial-gradient(ellipse at 52% 92%,rgba(217,70,239,.12),transparent 38%),linear-gradient(135deg,#020106 0,#090316 45%,#030108 100%); animation:deepSpaceBreath 12s ease-in-out infinite alternate; }
@keyframes deepSpaceBreath { to { transform:scale(1.08) rotate(.35deg); filter:saturate(1.25) brightness(1.08); } }
.quantum-nebula { mix-blend-mode:screen; filter:blur(70px) saturate(1.4); opacity:.5; }
.nebula-a { background:conic-gradient(from 40deg,transparent,#7c3aed55,#d946ef66,transparent 64%); animation:nebulaDriftA 24s ease-in-out infinite alternate; }
.nebula-b { background:conic-gradient(from 210deg,transparent,#4338ca44,#a855f755,transparent 68%); animation:nebulaDriftB 30s ease-in-out infinite alternate; }
.nebula-c { position:absolute; width:62vw; height:62vw; left:18%; top:15%; border-radius:50%; background:radial-gradient(circle,rgba(192,38,211,.11),rgba(124,58,237,.08) 32%,transparent 68%); animation:nebulaPulse 9s ease-in-out infinite; }
@keyframes nebulaDriftA { to{transform:translate3d(10vw,8vh,0) rotate(35deg) scale(1.18)} }
@keyframes nebulaDriftB { to{transform:translate3d(-12vw,-6vh,0) rotate(-28deg) scale(1.12)} }
@keyframes nebulaPulse { 50%{transform:scale(1.22); opacity:.75} }
.plasma-ribbon { position:absolute; width:140vw; height:13vh; left:-20vw; border-radius:50%; filter:blur(22px); opacity:.28; mix-blend-mode:screen; background:linear-gradient(90deg,transparent 0,rgba(91,33,182,.15) 18%,rgba(168,85,247,.75) 43%,rgba(236,72,153,.45) 57%,transparent 82%); transform-origin:center; }
.ribbon-a { top:18%; transform:rotate(-9deg); animation:ribbonFlowA 14s ease-in-out infinite alternate; }
.ribbon-b { top:56%; transform:rotate(7deg) scaleX(.82); animation:ribbonFlowB 18s ease-in-out infinite alternate; }
.ribbon-c { top:82%; transform:rotate(-4deg) scaleX(1.1); opacity:.16; animation:ribbonFlowA 23s ease-in-out infinite alternate-reverse; }
@keyframes ribbonFlowA { to{transform:translateX(12vw) rotate(-3deg) scaleY(1.45); filter:blur(28px) hue-rotate(22deg)} }
@keyframes ribbonFlowB { to{transform:translateX(-14vw) rotate(1deg) scaleX(.95) scaleY(1.6)} }
.cosmic-lens { position:absolute; border:1px solid rgba(196,130,255,.12); border-radius:50%; box-shadow:inset 0 0 80px rgba(139,92,246,.06),0 0 100px rgba(124,58,237,.08); }
.lens-a { width:48vw; height:48vw; right:-18vw; top:-12vw; animation:lensSpin 36s linear infinite; }
.lens-b { width:34vw; height:34vw; left:-15vw; bottom:-12vw; animation:lensSpin 28s linear infinite reverse; }
@keyframes lensSpin { to{transform:rotate(360deg)} }
.data-rain { position:absolute; inset:0; overflow:hidden; opacity:.18; mask-image:linear-gradient(to bottom,transparent,#000 18%,#000 78%,transparent); }
.data-rain i { position:absolute; top:-25%; width:1px; height:22%; background:linear-gradient(to bottom,transparent,rgba(188,120,255,.8),transparent); box-shadow:0 0 10px rgba(168,85,247,.7); animation:dataFall linear infinite; }
@keyframes dataFall { to{transform:translateY(680%)} }
.star-depth-two { filter:blur(.2px); opacity:.48; transform:scale(1.04); animation:starParallax 18s ease-in-out infinite alternate; }
.star-depth-two b { width:2px!important; height:2px!important; box-shadow:0 0 10px rgba(216,180,254,.9); }
@keyframes starParallax { to{transform:translate3d(-1.5vw,1.2vh,0) scale(1.08)} }
.scene-grid { opacity:.17; animation:gridGlide 20s linear infinite; }
.scene-grid-secondary { opacity:.08; animation-duration:32s; animation-direction:reverse; }
@keyframes gridGlide { to{background-position:80px 80px} }
.cursor-aura { background:radial-gradient(circle at var(--mouse-x) var(--mouse-y),rgba(168,85,247,.18),rgba(99,102,241,.07) 19%,transparent 44%); }
.navbar,.auth-panel,.panel-card,.product-card,.checkout-modal,.account-preview { backdrop-filter:blur(26px) saturate(1.35); -webkit-backdrop-filter:blur(26px) saturate(1.35); }
.product-card { --card-glow:var(--accent); overflow:hidden; border-color:color-mix(in srgb,var(--accent) 28%,rgba(255,255,255,.08)); background:radial-gradient(circle at 85% 8%,color-mix(in srgb,var(--accent) 15%,transparent),transparent 34%),linear-gradient(145deg,rgba(17,9,31,.92),rgba(5,2,13,.95)); box-shadow:0 22px 70px rgba(0,0,0,.55),0 0 0 1px color-mix(in srgb,var(--accent) 8%,transparent),inset 0 1px rgba(255,255,255,.055); }
.product-card::before { content:""; position:absolute; inset:-2px; z-index:-1; border-radius:inherit; background:conic-gradient(from var(--spin,0deg),transparent 0 22%,var(--accent) 31%,var(--accent2) 39%,transparent 48% 76%,var(--accent) 88%,transparent); opacity:.32; filter:blur(11px); animation:cardAuraSpin 8s linear infinite; }
.product-card::after { content:""; position:absolute; width:190px; height:190px; right:-70px; top:-85px; border-radius:50%; background:radial-gradient(circle,var(--accent),transparent 68%); filter:blur(18px); opacity:.12; transition:.45s ease; }
.product-card:hover { border-color:color-mix(in srgb,var(--accent) 58%,white 4%); box-shadow:0 34px 100px rgba(0,0,0,.7),0 0 42px color-mix(in srgb,var(--accent) 38%,transparent),inset 0 0 46px color-mix(in srgb,var(--accent) 8%,transparent); transform:translateY(-13px) perspective(900px) rotateX(1.2deg); }
.product-card:hover::after { opacity:.32; transform:scale(1.28); }
@property --spin { syntax:"<angle>"; initial-value:0deg; inherits:false; }
@keyframes cardAuraSpin { to{--spin:360deg} }
.product-card .product-icon { color:var(--accent); border-color:color-mix(in srgb,var(--accent) 50%,transparent); background:radial-gradient(circle,color-mix(in srgb,var(--accent) 18%,transparent),rgba(7,3,14,.85)); box-shadow:0 0 28px color-mix(in srgb,var(--accent) 28%,transparent),inset 0 0 20px color-mix(in srgb,var(--accent) 12%,transparent); }
.product-card .product-icon::before { border-color:var(--accent) transparent var(--accent2); }
.product-card .card-top-line,.product-card .product-footer button { background:linear-gradient(90deg,var(--accent),var(--accent2)); }
.product-card .product-footer button { color:#05020b; box-shadow:0 10px 35px color-mix(in srgb,var(--accent) 28%,transparent); }
.product-card .product-footer button:hover { box-shadow:0 12px 48px color-mix(in srgb,var(--accent) 55%,transparent); }
.product-card .stock-badge i,.product-card ul li span { color:var(--accent); }
.product-card .product-branding-chip { border-color:color-mix(in srgb,var(--accent) 25%,transparent); background:linear-gradient(90deg,color-mix(in srgb,var(--accent) 9%,transparent),transparent); }
.product-guard { --identity-name:"GUARD"; }
.product-antilouder { --identity-name:"VOICE"; }
.product-mod { --identity-name:"MOD"; }
.product-tickets { --identity-name:"TICKETS"; }
.product-music { --identity-name:"MUSIC"; }
.product-ultimate { --identity-name:"ULTIMATE"; }
.checkout-modal { border-color:color-mix(in srgb,var(--accent) 42%,rgba(255,255,255,.1)); background:radial-gradient(circle at 88% 0,color-mix(in srgb,var(--accent) 15%,transparent),transparent 34%),linear-gradient(155deg,rgba(15,6,29,.985),rgba(3,1,9,.99)); box-shadow:0 40px 150px #000,0 0 75px color-mix(in srgb,var(--accent) 28%,transparent),inset 0 0 70px color-mix(in srgb,var(--accent) 5%,transparent); }
.checkout-modal::before { content:""; position:absolute; inset:0; pointer-events:none; border-radius:inherit; background:linear-gradient(115deg,transparent 0 38%,color-mix(in srgb,var(--accent) 8%,transparent) 48%,transparent 58%); animation:checkoutSweep 4.8s linear infinite; }
@keyframes checkoutSweep { from{transform:translateX(-70%)} to{transform:translateX(70%)} }
.checkout-head { border-bottom-color:color-mix(in srgb,var(--accent) 25%,transparent); }
.checkout-icon { color:var(--accent); box-shadow:0 0 45px color-mix(in srgb,var(--accent) 35%,transparent),inset 0 0 28px color-mix(in srgb,var(--accent) 14%,transparent); }
.checkout-block { border-color:color-mix(in srgb,var(--accent) 14%,rgba(255,255,255,.08)); background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 4%,rgba(12,5,23,.82)),rgba(4,2,10,.8)); box-shadow:inset 0 0 25px color-mix(in srgb,var(--accent) 3%,transparent); }
.order-summary { border-color:color-mix(in srgb,var(--accent) 32%,transparent); background:radial-gradient(circle at 50% 0,color-mix(in srgb,var(--accent) 16%,transparent),transparent 38%),linear-gradient(180deg,rgba(17,8,31,.96),rgba(5,2,13,.98)); box-shadow:0 0 55px color-mix(in srgb,var(--accent) 18%,transparent),inset 0 0 40px color-mix(in srgb,var(--accent) 5%,transparent); }
.order-summary::before { content:""; position:absolute; inset:-1px; border-radius:inherit; padding:1px; background:linear-gradient(140deg,var(--accent),transparent 30%,var(--accent2),transparent 74%,var(--accent)); -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0); -webkit-mask-composite:xor; mask-composite:exclude; opacity:.72; pointer-events:none; }
.summary-total strong,.order-summary>span { color:var(--accent); text-shadow:0 0 24px color-mix(in srgb,var(--accent) 62%,transparent); }
.submit-order { background:linear-gradient(90deg,var(--accent),var(--accent2))!important; color:#05020b!important; box-shadow:0 14px 40px color-mix(in srgb,var(--accent) 28%,transparent)!important; }
.modal-backdrop { background:radial-gradient(circle at 50% 46%,color-mix(in srgb,var(--accent) 14%,transparent),rgba(1,0,4,.84) 52%,rgba(1,0,4,.97)); }
.auth-notice { padding:13px 15px; border:1px solid rgba(110,255,203,.22); background:rgba(0,255,174,.065); color:#a7f3d0; font-size:12px; border-radius:10px; box-shadow:0 0 24px rgba(0,255,174,.06); }
.top-status-rail b { text-shadow:0 0 12px rgba(190,120,255,.75); }
.admin-hero-radar { box-shadow:0 0 90px rgba(168,85,247,.24),inset 0 0 75px rgba(139,92,246,.1); }
.radar-sweep { filter:drop-shadow(0 0 10px rgba(216,180,254,.85)); }
.radar-blip { box-shadow:0 0 12px #d8b4fe,0 0 30px #a855f7; }
@media (max-width:760px){ .plasma-ribbon{height:9vh;opacity:.2}.data-rain{opacity:.1}.product-card:hover{transform:translateY(-6px)} }
@media (prefers-reduced-motion:reduce){ .plasma-ribbon,.deep-space-gradient,.data-rain i,.star-depth-two,.product-card::before{animation:none!important}.motion-ripple{display:none} }

.setup-required-page { display:grid; place-items:center; min-height:100vh; padding:28px; }
.setup-required-card { position:relative; z-index:5; width:min(760px,100%); padding:46px; border:1px solid rgba(192,132,252,.3); border-radius:24px; background:radial-gradient(circle at 80% 0,rgba(168,85,247,.16),transparent 35%),rgba(7,2,16,.9); box-shadow:0 40px 130px #000,0 0 75px rgba(147,51,234,.18); backdrop-filter:blur(28px); }
.setup-required-card h1 { margin:34px 0 18px; font:900 clamp(34px,7vw,72px)/.95 Orbitron,sans-serif; letter-spacing:-.06em; }
.setup-required-card h1 em { color:#c084fc; font-style:normal; text-shadow:0 0 30px rgba(192,132,252,.45); }
.setup-required-card p { max-width:640px; color:#b9b3c9; line-height:1.8; }
.setup-code { display:grid; gap:10px; margin:26px 0; }
.setup-code span { padding:14px 16px; border:1px solid rgba(168,85,247,.2); border-radius:10px; background:rgba(139,92,246,.07); color:#e9d5ff; font:700 12px Orbitron,sans-serif; letter-spacing:.08em; }
.setup-required-card>small { color:#8f879f; }

`;
