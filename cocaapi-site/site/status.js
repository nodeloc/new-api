import { label, element, providerName, fetchModels } from "./catalog-data.js?v=newapi1";

const summary = document.getElementById("service-status");
const gateway = document.getElementById("gateway-status");
const checked = document.getElementById("service-checked");
const models = document.getElementById("service-models");
let state = "loading";
let checkedAt;
let catalog;
let running = false;

function render() {
  const message =
    state === "healthy"
      ? label("API 网关可访问", "API gateway is reachable")
      : state === "loading"
        ? label("正在检查服务状态…", "Checking service status…")
        : label("暂时无法确认服务状态", "Unable to confirm service status");
  summary.textContent = message;
  gateway.textContent = message;
  summary.parentElement.dataset.health = state;
  checked.textContent = checkedAt
    ? label("检查时间 ", "Checked ") +
      new Intl.DateTimeFormat(document.documentElement.lang, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(checkedAt)
    : "";
  if (!catalog?.ok) {
    models.replaceChildren(
      element(
        "p",
        label("模型目录暂不可用", "Model catalog is unavailable"),
        "public-state",
      ),
    );
    return;
  }
  const providers = [...new Set(catalog.items.map((item) => item.provider))];
  models.replaceChildren(
    ...providers.map((provider) => {
      const row = element("div", undefined, "service-model-row");
      const names = catalog.items
        .filter((item) => item.provider === provider)
        .map((item) => item.id);
      row.append(
        element("strong", providerName(provider)),
        element("span", names.join(", "), "public-muted"),
        element(
          "span",
          label("已上架，未单独监测", "Listed; not independently monitored"),
          "public-muted",
        ),
      );
      return row;
    }),
  );
  if (!providers.length)
    models.append(
      element("p", label("暂无公开模型", "No public models"), "public-state"),
    );
}

async function check() {
  if (running || document.hidden) return;
  running = true;
  try {
    const [health, modelsResult] = await Promise.all([
      fetch("/api/status", {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      })
        .then(
          async (response) =>
            response.ok && (await response.json()).success === true,
        )
        .catch(() => false),
      fetchModels(),
    ]);
    state = health ? "healthy" : "unknown";
    checkedAt = new Date();
    catalog = modelsResult;
    render();
  } finally {
    running = false;
  }
}

window.addEventListener("home-language-change", render);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) check();
});
let timer = setInterval(check, 60000);
window.addEventListener("pagehide", () => clearInterval(timer));
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  clearInterval(timer);
  timer = setInterval(check, 60000);
  check();
});
check();
