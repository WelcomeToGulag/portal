(() => {
  const KEY_PROFILES = "ra_talent_profiles";
  const KEY_REQUESTS = "ra_interview_requests";
  const KEY_USERS = "ra_users";
  const KEY_SESSION = "ra_session_user";
  const KEY_ANALYTICS = "ra_analytics_v1";

  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
  const $ = (sel, root=document) => root.querySelector(sel);

  const uid = () => "p_" + Math.random().toString(16).slice(2) + Date.now().toString(16);
  const getParam = (k) => new URLSearchParams(location.search).get(k);

  const readJSON = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; }
    catch { return fallback; }
  };
  const writeJSON = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  const escapeHtml = (s) =>
    String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
             .replaceAll('"',"&quot;").replaceAll("'","&#039;");

  const toast = (title, msg="") => {
    let host = $(".toast");
    if (!host) {
      host = document.createElement("div");
      host.className = "toast";
      document.body.appendChild(host);
    }
    const el = document.createElement("div");
    el.className = "t";
    el.innerHTML = `<b>${escapeHtml(title)}</b>${msg ? `<span>${escapeHtml(msg)}</span>` : ""}`;
    host.appendChild(el);
    setTimeout(() => el.style.opacity = "0", 2200);
    setTimeout(() => el.remove(), 2600);
  };

  // ---------- Avatars ----------
  const svgAvatar = (name="Talent") => {
    const initials = name.trim().split(/\s+/).slice(0,2).map(x => x[0]?.toUpperCase() || "").join("");
    const hue = (initials.charCodeAt(0) * 43 + (initials.charCodeAt(1) || 0) * 17) % 360;
    const a = encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="hsl(${hue},95%,55%)"/>
            <stop offset="1" stop-color="#ff6a00"/>
          </linearGradient>
        </defs>
        <rect width="256" height="256" rx="42" fill="url(#g)"/>
        <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle"
          font-family="system-ui, -apple-system" font-size="92"
          fill="rgba(10,10,10,.85)">${initials || "VA"}</text>
      </svg>
    `);
    return `data:image/svg+xml;charset=utf-8,${a}`;
  };

  // ---------- Seeds ----------
  const seedProfiles = () => ([
    {
      id: uid(),
      status: "approved",
      name: "Mabelle Salmorin",
      role: "General VA",
      tagline: "Inbox, calendar, research, and admin support.",
      bio: "Organized and proactive VA focused on keeping client operations smooth.",
      skills: ["Email Mgmt", "Calendar", "Research", "Docs"],
      tools: ["Google Workspace", "Notion", "Trello"],
      rate: "$6/hr",
      availability: "Full-time",
      timezone: "Asia/Manila",
      photo: svgAvatar("Mabelle Salmorin"),
      portfolio: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2
    },
    {
      id: uid(),
      status: "approved",
      name: "Jacob Berry",
      role: "Social Media VA",
      tagline: "Scheduling + Canva design support.",
      bio: "Social media assistant experienced in short-form content workflows.",
      skills: ["Canva", "Scheduling", "Captions", "Analytics"],
      tools: ["Canva", "Meta Business Suite"],
      rate: "$7/hr",
      availability: "Part-time",
      timezone: "Asia/Manila",
      photo: svgAvatar("Jacob Berry"),
      portfolio: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5
    }
  ]);

  const seedUsers = () => ([
    { id: "u_admin", role: "admin", name: "Admin", email: "admin@talenthub.com", password: "Admin123!" },
    { id: "u_user", role: "user", name: "User", email: "user@gmail.com", password: "user" }
  ]);

  const seedAnalytics = () => ({
    createdAt: Date.now(),
    totals: {
      pageViews: 0,
      authPanelOpens: 0,
      loginSuccess: 0,
      loginFail: 0,
      registerSuccess: 0,
      applicationsSubmitted: 0,
      interviewRequests: 0
    },
    pages: {},       // { "login.html": 10, "talent.html": 4, ... }
    daily: {},       // { "YYYY-MM-DD": { pageViews: 3, loginSuccess: 1, ... } }
    events: []       // recent events log (capped)
  });

  // ---------- Auth ----------
  const getSessionUser = () => readJSON(KEY_SESSION, null);
  const setSessionUser = (user) => writeJSON(KEY_SESSION, user);
  const clearSession = () => localStorage.removeItem(KEY_SESSION);

  const requireAuth = ({ role } = {}) => {
    const path = (location.pathname.split("/").pop() || "").toLowerCase();
    const isLogin = path === "login.html" || path === "";
    if (isLogin) return;

    const u = getSessionUser();
    if (!u) return location.replace("login.html");
    if (role && u.role !== role) return location.replace("index.html");
  };

  const renderNavRole = () => {
    const u = getSessionUser();
    $$(".admin-only").forEach(a => {
      a.style.display = (u && u.role === "admin") ? "inline-flex" : "none";
    });

    const chip = $("#userChip");
    const logoutBtn = $("#logoutBtn");

    if (u && chip) chip.innerHTML = `<span class="pill"><strong>${escapeHtml(u.name)}</strong> • ${escapeHtml(u.role)}</span>`;
    if (u && logoutBtn) {
      logoutBtn.style.display = "inline-flex";
      logoutBtn.onclick = () => { clearSession(); location.replace("login.html"); };
    }
  };

  // ---------- Analytics ----------
  const dayKey = (ts=Date.now()) => {
    const d = new Date(ts);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth()+1).padStart(2,"0");
    const dd = String(d.getDate()).padStart(2,"0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const readAnalytics = () => readJSON(KEY_ANALYTICS, seedAnalytics());
  const writeAnalytics = (a) => writeJSON(KEY_ANALYTICS, a);

  const track = (type, meta={}) => {
    const a = readAnalytics();
    const today = dayKey();

    // initialize daily bucket
    if (!a.daily[today]) a.daily[today] = {
      pageViews: 0,
      authPanelOpens: 0,
      loginSuccess: 0,
      loginFail: 0,
      registerSuccess: 0,
      applicationsSubmitted: 0,
      interviewRequests: 0
    };

    // increment totals + daily
    const bump = (key) => {
      a.totals[key] = (a.totals[key] || 0) + 1;
      a.daily[today][key] = (a.daily[today][key] || 0) + 1;
    };

    if (type === "page_view") {
      bump("pageViews");
      const page = meta.page || "unknown";
      a.pages[page] = (a.pages[page] || 0) + 1;
    } else if (type === "auth_open") bump("authPanelOpens");
    else if (type === "login_success") bump("loginSuccess");
    else if (type === "login_fail") bump("loginFail");
    else if (type === "register_success") bump("registerSuccess");
    else if (type === "application_submitted") bump("applicationsSubmitted");
    else if (type === "interview_request") bump("interviewRequests");

    // event log (keep recent 150)
    a.events.unshift({
      id: uid(),
      ts: Date.now(),
      type,
      page: meta.page || (location.pathname.split("/").pop() || ""),
      userRole: (getSessionUser()?.role || "guest"),
      detail: meta.detail || ""
    });
    a.events = a.events.slice(0, 150);

    writeAnalytics(a);
  };

  // Auto track page views (including login page)
  const autoTrackPageView = () => {
    const page = (location.pathname.split("/").pop() || "index.html");
    track("page_view", { page });
  };

  // ---------- UI/Effects ----------
  const initReveal = () => {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window) || els.length === 0) {
      els.forEach(el => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) e.target.classList.add("is-in");
    }, { threshold: 0.10 });
    els.forEach(el => io.observe(el));
  };

  const initPageWipe = () => {
    let wipe = $(".pagewipe");
    if (!wipe) {
      wipe = document.createElement("div");
      wipe.className = "pagewipe";
      document.body.appendChild(wipe);
    }
    document.addEventListener("click", (ev) => {
      const a = ev.target.closest("a[data-wipe]");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || a.target === "_blank") return;
      ev.preventDefault();
      wipe.classList.add("on");
      setTimeout(() => location.href = href, 220);
    });
  };

  const initCanvas = () => {
    const c = document.getElementById("bg-canvas");
    if (!c) return;
    const ctx = c.getContext("2d", { alpha: true });
    let w, h, dpr;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.floor(w * dpr);
      c.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const dots = Array.from({ length: 70 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 2,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      a: 0.20 + Math.random() * 0.25
    }));

    let t = 0;
    const loop = () => {
      t += 0.006;
      ctx.clearRect(0, 0, w, h);

      const pulse = 0.5 + 0.5 * Math.sin(t);
      ctx.fillStyle = `rgba(255, 106, 0, ${0.05 + pulse * 0.03})`;
      ctx.beginPath();
      ctx.arc(w * 0.15, h * 0.22, 240, 0, Math.PI * 2);
      ctx.fill();

      for (const p of dots) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -40) p.x = w + 40;
        if (p.x > w + 40) p.x = -40;
        if (p.y < -40) p.y = h + 40;
        if (p.y > h + 40) p.y = -40;

        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const a = dots[i], b = dots[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 140) {
            const alpha = (1 - dist / 140) * 0.10;
            ctx.strokeStyle = `rgba(255,106,0,${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(loop);
    };
    loop();
  };

  // ---------- Storage init ----------
  const initStorage = () => {
    const profiles = readJSON(KEY_PROFILES, null);
    if (!profiles || !Array.isArray(profiles) || profiles.length === 0) writeJSON(KEY_PROFILES, seedProfiles());

    const req = readJSON(KEY_REQUESTS, null);
    if (!req || !Array.isArray(req)) writeJSON(KEY_REQUESTS, []);

    const users = readJSON(KEY_USERS, null);
    if (!users || !Array.isArray(users) || users.length === 0) writeJSON(KEY_USERS, seedUsers());

    const analytics = readJSON(KEY_ANALYTICS, null);
    if (!analytics || !analytics.totals) writeJSON(KEY_ANALYTICS, seedAnalytics());
  };

  // ---------- Expose API ----------
  window.RA = {
    uid, getParam, toast, escapeHtml, svgAvatar,

    readProfiles: () => readJSON(KEY_PROFILES, []),
    writeProfiles: (arr) => writeJSON(KEY_PROFILES, arr),

    readRequests: () => readJSON(KEY_REQUESTS, []),
    writeRequests: (arr) => writeJSON(KEY_REQUESTS, arr),

    readUsers: () => readJSON(KEY_USERS, []),
    writeUsers: (arr) => writeJSON(KEY_USERS, arr),

    getSessionUser, setSessionUser, clearSession,
    requireAuth, renderNavRole,

    readAnalytics,
    track,

    keys: { KEY_PROFILES, KEY_REQUESTS, KEY_USERS, KEY_SESSION, KEY_ANALYTICS }
  };

  // ---------- Boot ----------
  document.addEventListener("DOMContentLoaded", () => {
    initStorage();
    autoTrackPageView();
    requireAuth();
    renderNavRole();
    initReveal();
    initPageWipe();
    initCanvas();
  });
})();