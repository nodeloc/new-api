import {
  label,
  element,
  price,
  tokens,
  providerName,
  fetchModels,
  copyText,
  modelLink,
} from "./catalog-data.js?v=newapi1";
import { renderDetail } from "./catalog-detail.js?v=newapi1";

const overview = document.getElementById("catalog-overview");
const detail = document.getElementById("catalog-detail");
const rows = document.getElementById("catalog-list");
const state = document.getElementById("catalog-state");
const count = document.getElementById("catalog-result-count");
const search = document.getElementById("catalog-search");
const chips = document.getElementById("catalog-providers");
const sort = document.getElementById("catalog-sort");
const pagination = document.getElementById("catalog-pagination");
let items = [];
let phase = "loading";

function updateFilters() {
  const url = new URL(location.href);
  if (search.value) url.searchParams.set("q", search.value);
  else url.searchParams.delete("q");
  if (sort.value !== "name") url.searchParams.set("sort", sort.value);
  else url.searchParams.delete("sort");
  url.searchParams.delete("page");
  history.replaceState(null, "", url);
  render();
}

function renderRow(model) {
  const row = element("tr");
  const name = element("td");
  name.title = model.id;
  name.append(modelLink(model));
  const mode = element("td");
  mode.append(
    element(
      "span",
      model.mode || label("未提供", "Not provided"),
      "public-badge",
    ),
  );
  row.append(
    name,
    element("td", providerName(model.provider)),
    mode,
    element("td", tokens(model.context_window)),
  );
  for (const field of ["input", "cache_read", "output"]) {
    const cell = element(
      "td",
      price(model.pricing, field, true),
      field === "cache_read" ? "public-cached" : "",
    );
    cell.title = price(model.pricing, field);
    row.append(cell);
  }
  const action = element("td");
  const copy = element("button", label("复制 ID", "Copy ID"), "public-copy-id");
  copy.type = "button";
  copy.addEventListener("click", () => copyText(model.id));
  action.append(copy);
  row.append(action);
  const labels = [
    label("模型 ID", "Model ID"),
    label("厂商", "Provider"),
    label("类型", "Type"),
    label("上下文", "Context"),
    label("输入 / 百万", "Input / 1M"),
    label("缓存输入", "Cached input"),
    label("输出 / 百万", "Output / 1M"),
    label("复制", "Copy"),
  ];
  [...row.children].forEach((cell, index) => {
    cell.dataset.label = labels[index];
  });
  return row;
}

function renderProviders(selected) {
  const providers = [
    ...new Set(
      items
        .map((model) => model.provider)
        .filter((value) => typeof value === "string"),
    ),
  ].sort();
  chips.replaceChildren(
    ...["", ...providers].map((value) => {
      const button = element(
        "button",
        value ? providerName(value) : label("全部", "All"),
        "provider-chip",
      );
      button.type = "button";
      button.dataset.provider = value;
      button.setAttribute("aria-pressed", String(value === selected));
      button.addEventListener("click", () => {
        const url = new URL(location.href);
        if (value) url.searchParams.set("provider", value);
        else url.searchParams.delete("provider");
        url.searchParams.delete("page");
        history.replaceState(null, "", url);
        render();
      });
      return button;
    }),
  );
}

function render() {
  const query = new URL(location.href).searchParams;
  const id = query.get("model");
  const selected = items.find((model) => model.id === id);
  const showDetail = phase === "ready" && !!selected;
  overview.hidden = showDetail;
  detail.hidden = !showDetail;
  if (showDetail) {
    renderDetail(selected, items);
    return;
  }
  document.title = label("模型目录 · CocaAPI", "Models · CocaAPI");
  search.value = query.get("q") || "";
  sort.value = ["input", "output", "context"].includes(query.get("sort"))
    ? query.get("sort")
    : "name";
  renderProviders(query.get("provider") || "");
  state.replaceChildren();
  pagination.replaceChildren();
  if (phase !== "ready") {
    rows.replaceChildren();
    count.textContent = "";
    state.append(
      element(
        "span",
        phase === "loading"
          ? label("正在加载模型…", "Loading models…")
          : label("暂时无法加载模型", "Unable to load models"),
      ),
    );
    if (phase === "error") {
      const retry = element("button", label("重试", "Retry"), "home-control");
      retry.type = "button";
      retry.addEventListener("click", () => load());
      state.append(retry);
    }
    return;
  }
  const needle = search.value.trim().toLowerCase();
  const visible = items.filter(
    (model) =>
      (!query.get("provider") || model.provider === query.get("provider")) &&
      [model.id, model.display_name, providerName(model.provider)].some(
        (value) =>
          typeof value === "string" && value.toLowerCase().includes(needle),
      ),
  );
  visible.sort((a, b) => {
    if (sort.value === "context")
      return (b.context_window || 0) - (a.context_window || 0);
    if (sort.value === "input" || sort.value === "output") {
      const left = a.pricing?.[sort.value]?.min;
      const right = b.pricing?.[sort.value]?.min;
      return (
        (left == null ? Infinity : Number(left)) -
        (right == null ? Infinity : Number(right))
      );
    }
    return a.id.localeCompare(b.id);
  });
  const size = [20, 50, 100].includes(Number(query.get("size")))
    ? Number(query.get("size"))
    : 20;
  const pages = Math.max(1, Math.ceil(visible.length / size));
  const requested = Number(query.get("page"));
  const page =
    Number.isSafeInteger(requested) && requested > 0
      ? Math.min(requested, pages)
      : 1;
  rows.replaceChildren(
    ...visible.slice((page - 1) * size, page * size).map(renderRow),
  );
  if (visible.length) renderPagination(page, pages, size);
  count.textContent = label(
    visible.length + " 个模型",
    visible.length + " models",
  );
  if (id && !selected)
    state.textContent = label(
      "该模型已关闭或当前不可用，请选择其它模型",
      "This model is disabled or unavailable. Choose another model",
    );
  else if (!items.length)
    state.textContent = label("暂无公开模型", "No public models");
  else if (!visible.length)
    state.textContent = label(
      "没有匹配的模型，请调整搜索或厂商筛选",
      "No models match. Try another search or provider",
    );
}

function renderPagination(page, pages, size) {
  const change = (next, nextSize = size) => {
    const url = new URL(location.href);
    if (next > 1) url.searchParams.set("page", String(next));
    else url.searchParams.delete("page");
    if (nextSize !== 20) url.searchParams.set("size", String(nextSize));
    else url.searchParams.delete("size");
    history.pushState(null, "", url);
    render();
  };
  const sizes = element("select");
  sizes.setAttribute("aria-label", label("每页模型数", "Models per page"));
  for (const value of [20, 50, 100]) {
    const option = element(
      "option",
      label(`${value} 条 / 页`, `${value} per page`),
    );
    option.value = String(value);
    sizes.append(option);
  }
  sizes.value = String(size);
  sizes.addEventListener("change", () => change(1, Number(sizes.value)));
  const previous = element(
    "button",
    label("上一页", "Previous"),
    "public-copy-id",
  );
  const next = element("button", label("下一页", "Next"), "public-copy-id");
  previous.type = next.type = "button";
  previous.disabled = page === 1;
  next.disabled = page === pages;
  previous.addEventListener("click", () => change(page - 1));
  next.addEventListener("click", () => change(page + 1));
  const status = element(
    "span",
    label(`第 ${page} / ${pages} 页`, `Page ${page} of ${pages}`),
  );
  status.setAttribute("aria-live", "polite");
  pagination.setAttribute("aria-label", label("模型分页", "Model pagination"));
  pagination.append(sizes, previous, status, next);
}

async function load(background = false) {
  if (!background) {
    phase = "loading";
    render();
  }
  const result = await fetchModels();
  if (background && !result.ok) return;
  if (background && JSON.stringify(result.items) === JSON.stringify(items)) return;
  phase = result.ok ? "ready" : "error";
  items = result.ok ? result.items : [];
  render();
}

search.addEventListener("input", updateFilters);
sort.addEventListener("change", updateFilters);
window.addEventListener("popstate", render);
window.addEventListener("home-language-change", render);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) void load(true);
});
window.setInterval(() => {
  if (!document.hidden) void load(true);
}, 60000);
document.addEventListener("click", (event) => {
  const anchor = event.target.closest("a");
  if (
    !anchor ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey ||
    anchor.target
  )
    return;
  const url = new URL(anchor.href);
  if (url.origin !== location.origin || url.pathname !== "/model-catalog/")
    return;
  event.preventDefault();
  history.pushState(null, "", url);
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
});
load();
