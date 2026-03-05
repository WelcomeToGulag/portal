document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const normalizeEmail = (s) => String(s || "").trim().toLowerCase();

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      const email = normalizeEmail(fd.get("email"));
      const password = String(fd.get("password") || "");

      const users = RA.readUsers();
      const found = users.find(u => normalizeEmail(u.email) === email && u.password === password);

      if (!found) {
        RA.track("login_fail", { page: "login.html", detail: "invalid_credentials" });
        RA.toast("Login failed", "Invalid credentials.");
        return;
      }

      RA.track("login_success", { page: "login.html", detail: found.role });
      RA.setSessionUser({ id: found.id, role: found.role, name: found.name, email: found.email });
      setTimeout(() => location.replace("index.html"), 200);
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(registerForm);

      const name = String(fd.get("name") || "").trim();
      const email = normalizeEmail(fd.get("email"));
      const password = String(fd.get("password") || "");

      if (password.length < 6) {
        RA.toast("Error", "Password must be at least 6 characters.");
        return;
      }

      const users = RA.readUsers();
      if (users.some(u => normalizeEmail(u.email) === email)) {
        RA.toast("Error", "Email already exists.");
        return;
      }

      users.unshift({ id: RA.uid(), role: "user", name, email, password });
      RA.writeUsers(users);

      RA.track("register_success", { page: "login.html" });
      registerForm.reset();
      RA.toast("Success", "Account created. Please login.");
    });
  }
});