(() => {
  "use strict";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const valid = (value) => ["light", "dark", "system"].includes(value);
  let preference = "dark";
  let migrate = false;
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("coca_theme="))
    ?.split("=")[1];
  if (valid(cookie)) preference = cookie;
  try {
    const saved = localStorage.getItem("theme");
    const legacy = localStorage.getItem("cocaapi-website-theme");
    if (valid(saved)) preference = saved;
    else if (!valid(cookie) && valid(legacy)) {
      preference = legacy;
      migrate = true;
    }
  } catch {}
  const theme = () =>
    preference === "system" ? (system.matches ? "dark" : "light") : preference;

  function renderButton() {
    const button = document.getElementById("home-theme");
    if (!button) return;
    const light = theme() === "light";
    const english = root.lang === "en";
    const label = light
      ? english
        ? "Switch to dark mode"
        : "切换到深色模式"
      : english
        ? "Switch to light mode"
        : "切换到浅色模式";
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  function apply(persist = false) {
    const current = theme();
    root.dataset.theme = current;
    root.style.colorScheme = current;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", current === "light" ? "#f7f7f5" : "#09090b");
    if (persist) {
      try {
        localStorage.setItem("theme", preference);
      } catch {}
      try {
        document.cookie =
          "coca_theme=" +
          preference +
          "; Path=/; Max-Age=31536000; SameSite=Lax" +
          (location.protocol === "https:" ? "; Secure" : "");
      } catch {}
    }
    renderButton();
    window.dispatchEvent(
      new CustomEvent("home-theme-change", { detail: current }),
    );
  }

  apply(migrate);
  document.addEventListener(
    "DOMContentLoaded",
    () => {
      renderButton();
      document.getElementById("home-theme")?.addEventListener("click", () => {
        preference = theme() === "dark" ? "light" : "dark";
        apply(true);
      });
    },
    { once: true },
  );
  system.addEventListener("change", () => {
    if (preference === "system") apply();
  });
  window.addEventListener("home-language-change", renderButton);
  window.addEventListener("storage", (event) => {
    if (event.key !== "theme") return;
    preference = valid(event.newValue) ? event.newValue : "dark";
    apply();
  });
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    try {
      const saved = localStorage.getItem("theme");
      if (valid(saved)) preference = saved;
    } catch {}
    apply();
  });
})();
