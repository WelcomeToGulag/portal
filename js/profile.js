document.addEventListener("DOMContentLoaded", () => {
  const id = RA.getParam("id");

  const wrap = document.getElementById("wrap");
  const notfound = document.getElementById("notfound");

  const profiles = RA.readProfiles();
  const p = profiles.find(x => x.id === id);

  if (!p || p.status !== "approved") {
    notfound.style.display = "block";
    return;
  }

  wrap.style.display = "grid";
  document.getElementById("photo").src = p.photo || RA.svgAvatar(p.name);
  document.getElementById("name").textContent = p.name;
  document.getElementById("role").textContent = p.role || "—";
  document.getElementById("availability").textContent = p.availability || "—";
  document.getElementById("timezone").textContent = p.timezone || "—";
  document.getElementById("rate").textContent = p.rate || "N/A";
  document.getElementById("bio").textContent = p.bio || "—";

  document.getElementById("skills").innerHTML =
    (p.skills || []).map(s => `<span class="tag">${RA.escapeHtml(s)}</span>`).join("");

  document.getElementById("tools").innerHTML =
    (p.tools || []).map(t => `<span class="tag">${RA.escapeHtml(t)}</span>`).join("");

  const resumeEmpty = document.getElementById("resumeEmpty");
  const resumeReady = document.getElementById("resumeReady");
  const resumeObj = document.getElementById("resumeObj");
  const resumeDownload = document.getElementById("resumeDownload");

  const resumeSrc = p.resumeDataUrl || p.resumeUrl || "";
  if (!resumeSrc) {
    resumeEmpty.style.display = "block";
    resumeReady.style.display = "none";
  } else {
    resumeEmpty.style.display = "none";
    resumeReady.style.display = "block";
    resumeObj.data = resumeSrc;
    resumeDownload.href = resumeSrc;
    resumeDownload.download = `${p.name.replace(/\s+/g,"_")}_Resume.pdf`;
  }

  const port = document.getElementById("portfolio");
  const links = (p.portfolio || []).filter(Boolean);
  port.innerHTML = links.length
    ? links.map(u => `<div class="item"><a class="link" href="${RA.escapeHtml(u)}" target="_blank" rel="noopener">${RA.escapeHtml(u)}</a></div>`).join("")
    : `<div class="item" style="color:var(--muted)">No links.</div>`;

  const modal = document.getElementById("modal");
  const openBtn = document.getElementById("scheduleBtn");
  const closeBtn = document.getElementById("closeModal");
  const cancelBtn = document.getElementById("cancelBtn");
  const form = document.getElementById("scheduleForm");

  const open = () => { modal.classList.add("open"); modal.setAttribute("aria-hidden","false"); };
  const close = () => { modal.classList.remove("open"); modal.setAttribute("aria-hidden","true"); };

  openBtn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  cancelBtn.addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);

    const req = {
      id: RA.uid(),
      talentId: p.id,
      talentName: p.name,
      createdAt: Date.now(),
      clientName: fd.get("clientName"),
      clientEmail: fd.get("clientEmail"),
      date: fd.get("date"),
      time: fd.get("time"),
      notes: fd.get("notes") || ""
    };

    const list = RA.readRequests();
    list.unshift(req);
    RA.writeRequests(list);

    RA.toast("Submitted", `${req.clientName} → ${p.name}`);
    form.reset();
    close();
  });
});