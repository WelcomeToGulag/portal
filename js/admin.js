document.addEventListener("DOMContentLoaded", () => {
  RA.requireAuth({ role: "admin" });

  const dashCards = document.getElementById("dashCards");
  const chart7 = document.getElementById("chart7");
  const pageViewsList = document.getElementById("pageViewsList");
  const eventsList = document.getElementById("eventsList");

  const pendingList = document.getElementById("pendingList");
  const noPending = document.getElementById("noPending");
  const pendingCount = document.getElementById("pendingCount");
  const approvedCount = document.getElementById("approvedCount");
  const reqList = document.getElementById("reqList");

  const exportBtn = document.getElementById("exportBtn");
  const resetAnalyticsBtn = document.getElementById("resetAnalyticsBtn");

  const fmtDateTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleString();
  };

  const getLastNDaysKeys = (n) => {
    const keys = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      keys.push(`${yyyy}-${mm}-${dd}`);
    }
    return keys;
  };

  const renderAnalytics = () => {
    const a = RA.readAnalytics();

    const t = a.totals || {};
    const cards = [
      { label: "Total Page Views", value: t.pageViews || 0 },
      { label: "Auth Opens", value: t.authPanelOpens || 0 },
      { label: "Login Success", value: t.loginSuccess || 0 },
      { label: "Login Failed", value: t.loginFail || 0 },
      { label: "Registrations", value: t.registerSuccess || 0 },
      { label: "Applications", value: t.applicationsSubmitted || 0 },
      { label: "Interview Requests", value: t.interviewRequests || 0 }
    ];

    dashCards.innerHTML = cards.map(c => `
      <div class="dash-card">
        <div class="dash-label">${RA.escapeHtml(c.label)}</div>
        <div class="dash-value">${c.value}</div>
      </div>
    `).join("");

    // Page views breakdown
    const pages = Object.entries(a.pages || {})
      .sort((x, y) => (y[1] || 0) - (x[1] || 0))
      .slice(0, 12);

    pageViewsList.innerHTML = pages.length
      ? pages.map(([p, v]) => `
          <div class="item">
            <b>${RA.escapeHtml(p)}</b><br/>
            <span style="color:var(--muted);font-size:13px">${v} views</span>
          </div>
        `).join("")
      : `<div class="item" style="color:var(--muted)">No data yet.</div>`;

    // 7-day chart (pageViews)
    const days = getLastNDaysKeys(7);
    const vals = days.map(k => (a.daily?.[k]?.pageViews || 0));
    const max = Math.max(1, ...vals);

    chart7.innerHTML = `
      <div class="mini-chart-wrap">
        ${days.map((k, idx) => {
          const v = vals[idx];
          const h = Math.round((v / max) * 100);
          const label = k.slice(5); // MM-DD
          return `
            <div class="mini-bar">
              <div class="mini-bar-fill" style="height:${h}%" title="${k}: ${v} views"></div>
              <div class="mini-bar-label">${label}</div>
            </div>
          `;
        }).join("")}
      </div>
      <div class="mini-chart-legend">Page views (last 7 days)</div>
    `;

    // Recent events log
    const ev = (a.events || []).slice(0, 20);
    eventsList.innerHTML = ev.length
      ? ev.map(e => `
          <div class="item">
            <b>${RA.escapeHtml(e.type)}</b>
            <span style="color:var(--muted);font-size:13px"> • ${RA.escapeHtml(e.page || "")} • ${RA.escapeHtml(e.userRole || "")}</span><br/>
            <span style="color:var(--muted);font-size:13px">${fmtDateTime(e.ts)}${e.detail ? " • " + RA.escapeHtml(e.detail) : ""}</span>
          </div>
        `).join("")
      : `<div class="item" style="color:var(--muted)">No activity yet.</div>`;
  };

  const renderApprovalsAndRequests = () => {
    const profiles = RA.readProfiles();
    const pending = profiles.filter(p => p.status === "pending");
    const approved = profiles.filter(p => p.status === "approved");

    pendingCount.textContent = pending.length;
    approvedCount.textContent = approved.length;

    pendingList.innerHTML = "";
    if (pending.length === 0) {
      noPending.style.display = "block";
    } else {
      noPending.style.display = "none";
      for (const p of pending) {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="top">
            <div class="avatar"><img alt="${RA.escapeHtml(p.name)}" src="${p.photo || RA.svgAvatar(p.name)}"></div>
            <div class="meta">
              <b>${RA.escapeHtml(p.name)}</b>
              <span>${RA.escapeHtml(p.role)} • ${RA.escapeHtml(p.availability || "—")}</span>
            </div>
          </div>
          <div class="tags">
            ${(p.skills || []).slice(0,4).map(s => `<span class="tag">${RA.escapeHtml(s)}</span>`).join("")}
          </div>
          <div class="bottom">
            <span class="badge">Pending</span>
            <div style="display:flex;gap:8px">
              <button class="btn btn-primary" data-approve="${p.id}" type="button">Approve</button>
              <button class="btn btn-ghost" data-reject="${p.id}" type="button">Reject</button>
            </div>
          </div>
        `;
        pendingList.appendChild(card);
      }
    }

    // Interview Requests preview
    const reqs = RA.readRequests().slice(0, 12);
    reqList.innerHTML = reqs.length
      ? reqs.map(r => `
          <div class="item">
            <b>${RA.escapeHtml(r.clientName)}</b> → <b>${RA.escapeHtml(r.talentName)}</b><br/>
            <span style="color:var(--muted);font-size:13px">${RA.escapeHtml(r.date)} • ${RA.escapeHtml(r.time)} • ${RA.escapeHtml(r.clientEmail)}</span>
          </div>
        `).join("")
      : `<div class="item" style="color:var(--muted)">No requests.</div>`;
  };

  document.addEventListener("click", (e) => {
    const approveId = e.target?.getAttribute?.("data-approve");
    const rejectId = e.target?.getAttribute?.("data-reject");
    if (!approveId && !rejectId) return;

    const profiles = RA.readProfiles();
    const idx = profiles.findIndex(p => p.id === (approveId || rejectId));
    if (idx === -1) return;

    if (approveId) profiles[idx].status = "approved";
    if (rejectId) profiles.splice(idx, 1);

    RA.writeProfiles(profiles);
    renderApprovalsAndRequests();
  });

  exportBtn.addEventListener("click", () => {
    const payload = {
      analytics: RA.readAnalytics(),
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `talent_hub_analytics_${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  });

  resetAnalyticsBtn.addEventListener("click", () => {
    localStorage.removeItem(RA.keys.KEY_ANALYTICS);
    RA.toast("Analytics reset", "Tracking restarted.");
    renderAnalytics();
  });

  renderAnalytics();
  renderApprovalsAndRequests();

  // refresh analytics view every 5s while admin is open (optional)
  setInterval(() => renderAnalytics(), 5000);
});