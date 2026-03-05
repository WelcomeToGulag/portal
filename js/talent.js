document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("grid");
  const empty = document.getElementById("empty");
  const count = document.getElementById("count");

  const q = document.getElementById("q");
  const availability = document.getElementById("availability");
  const role = document.getElementById("role");
  const sort = document.getElementById("sort");
  const reset = document.getElementById("reset");

  const all = RA.readProfiles();
  const approved = all.filter(p => p.status === "approved");

  const roles = Array.from(new Set(approved.map(p => p.role))).sort((a,b) => a.localeCompare(b));
  roles.forEach(r => {
    const opt = document.createElement("option");
    opt.value = r;
    opt.textContent = r;
    role.appendChild(opt);
  });

  const render = () => {
    const query = (q.value || "").trim().toLowerCase();
    const av = availability.value;
    const r = role.value;

    let items = approved.slice();

    if (query) {
      items = items.filter(p => {
        const hay = [
          p.name, p.role, p.tagline, p.bio,
          ...(p.skills || []), ...(p.tools || [])
        ].join(" ").toLowerCase();
        return hay.includes(query);
      });
    }
    if (av) items = items.filter(p => p.availability === av);
    if (r) items = items.filter(p => p.role === r);

    if (sort.value === "name") items.sort((a,b) => a.name.localeCompare(b.name));
    else items.sort((a,b) => (b.createdAt||0) - (a.createdAt||0));

    count.textContent = items.length;
    grid.innerHTML = "";

    if (items.length === 0) {
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    for (const p of items) {
      const card = document.createElement("div");
      card.className = "card reveal";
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
          <span class="badge">${RA.escapeHtml(p.rate || "N/A")} • ${RA.escapeHtml(p.timezone || "—")}</span>
          <a class="link" href="profile.html?id=${encodeURIComponent(p.id)}" data-wipe>View</a>
        </div>
      `;
      grid.appendChild(card);
    }

    setTimeout(() => document.querySelectorAll(".reveal").forEach(el => el.classList.add("is-in")), 0);
  };

  [q, availability, role, sort].forEach(el => el.addEventListener("input", render));
  reset.addEventListener("click", () => {
    q.value = "";
    availability.value = "";
    role.value = "";
    sort.value = "newest";
    render();
  });

  render();
});