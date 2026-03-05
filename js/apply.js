document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("applyForm");

  const fileToDataURL = (file) => new Promise((resolve, reject) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const splitCSV = (s) =>
    String(s || "").split(",").map(x => x.trim()).filter(Boolean).slice(0, 12);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);

    const name = String(fd.get("name") || "").trim();
    const role = String(fd.get("role") || "").trim();
    const availability = String(fd.get("availability") || "").trim();
    const timezone = String(fd.get("timezone") || "").trim();
    const rate = String(fd.get("rate") || "").trim();
    const tagline = String(fd.get("tagline") || "").trim();
    const bio = String(fd.get("bio") || "").trim();

    const skills = splitCSV(fd.get("skills"));
    const tools = splitCSV(fd.get("tools"));
    const portfolio = splitCSV(fd.get("portfolio"));

    const photoFile = fd.get("photo");
    const resumeFile = fd.get("resume");

    let photoDataUrl = "";
    let resumeDataUrl = "";

    if (photoFile && photoFile.size) {
      if (photoFile.size > 350_000) return RA.toast("Error", "Photo too large.");
      photoDataUrl = await fileToDataURL(photoFile);
    }
    if (resumeFile && resumeFile.size) {
      if (resumeFile.size > 1_200_000) return RA.toast("Error", "Resume too large.");
      resumeDataUrl = await fileToDataURL(resumeFile);
    }

    const profile = {
      id: RA.uid(),
      status: "pending",
      name, role, availability, timezone, rate, tagline, bio,
      skills, tools, portfolio,
      photo: photoDataUrl || RA.svgAvatar(name),
      resumeDataUrl: resumeDataUrl || "",
      createdAt: Date.now()
    };

    const profiles = RA.readProfiles();
    profiles.unshift(profile);
    RA.writeProfiles(profiles);

    RA.toast("Submitted", "Pending approval.");
    form.reset();
    setTimeout(() => location.href = "talent.html", 250);
  });
});