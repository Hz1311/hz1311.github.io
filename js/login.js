// Login page controller — 2 tabs (Học viên / Admin) sharing one page.
// Both POST to /api/auth/login with { username, password, expectedRole };
// the server enforces expectedRole against the account's real role (a
// learner account cannot "succeed" via the Admin tab and vice versa — the
// tab UI below is convenience only, never the security boundary).
(() => {
  const tabs = {
    LEARNER: document.getElementById("tab-learner"),
    ADMIN: document.getElementById("tab-admin"),
  };
  const panels = {
    LEARNER: document.getElementById("panel-learner"),
    ADMIN: document.getElementById("panel-admin"),
  };

  function activateTab(role) {
    for (const key of Object.keys(tabs)) {
      const isActive = key === role;
      tabs[key].classList.toggle("is-active", isActive);
      tabs[key].setAttribute("aria-selected", String(isActive));
      panels[key].hidden = !isActive;
    }
  }

  tabs.LEARNER.addEventListener("click", () => activateTab("LEARNER"));
  tabs.ADMIN.addEventListener("click", () => activateTab("ADMIN"));

  // Wire up password show/hide toggles (one per form).
  document.querySelectorAll(".login-toggle-pw").forEach((btn) => {
    const input = document.getElementById(btn.dataset.toggleFor);
    btn.addEventListener("click", () => {
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.textContent = isPassword ? "🙈" : "👁️";
    });
  });

  function wireForm(panel, role, redirectTo) {
    const form = panel;
    const errorBox = form.querySelector(`[data-error-for]`);
    const submitBtn = form.querySelector(`[data-submit-for]`);
    const submitLabel = submitBtn.textContent;

    function showError(message) {
      errorBox.textContent = message;
      errorBox.hidden = false;
    }
    function hideError() {
      errorBox.hidden = true;
      errorBox.textContent = "";
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideError();

      const username = form.querySelector('input[name="username"]').value.trim();
      const password = form.querySelector('input[name="password"]').value;
      if (!username || !password) {
        showError("Vui lòng nhập tên đăng nhập và mật khẩu.");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Đang đăng nhập...";

      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password, expectedRole: role }),
        });
        const json = await res.json().catch(() => ({}));

        if (res.ok && json.success) {
          window.location.href = redirectTo;
          return;
        }
        showError(json.error || "Sai tên đăng nhập hoặc mật khẩu");
      } catch (err) {
        showError("Không thể kết nối máy chủ. Vui lòng thử lại.");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = submitLabel;
      }
    });
  }

  wireForm(panels.LEARNER, "LEARNER", "/");
  wireForm(panels.ADMIN, "ADMIN", "/admin.html");
})();
