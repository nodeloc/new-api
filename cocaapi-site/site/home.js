(function () {
  "use strict";

  const root = document.documentElement;
  const modelBody = document.getElementById("home-models-body");
  const allModels = document.getElementById("all-models");
  const codeLines = document.getElementById("code-lines");
  const copyStatus = document.getElementById("copy-status");
  const navigation = document.getElementById("home-nav");
  const menuButton = document.getElementById("home-menu-toggle");
  const scrollArrow = document.querySelector("#home-hero button.bob");
  const languageOptions = document.querySelectorAll("[data-home-language]");
  const dictionary = window.CocaHomeCopy || {};
  const reverseDictionary = new Map(
    Object.entries(dictionary).map(([english, chinese]) => [chinese, english]),
  );
  const englishTitle = englishText(document.title.trim());
  const translationSkip =
    "script,style,code,pre,canvas,#code-lines,#home-models-body,#all-models,[data-home-language],#copy-status";
  const currentYear = String(new Date().getFullYear());
  const textEntries = [];
  const attributeEntries = [];
  let language = "zh";
  let selectedCode = 0;
  let models = [];
  let modelPhase = "loading";
  let copyPhase = "idle";
  let copyTimer;

  const codeExamples = [
    [
      ["from openai import OpenAI", false],
      ["", false],
      ["client = OpenAI(", false],
      ['    base_url="https://cocaapi.com/v1",', true],
      ['    api_key="YOUR_API_KEY",', true],
      [")", false],
      ["", false],
      ["client.chat.completions.create(", false],
      ['    model="YOUR_MODEL_NAME",', false],
      ['    messages=[{"role": "user", "content": "Hi"}],', false],
      [")", false],
    ],
    [
      ['import OpenAI from "openai";', false],
      ["", false],
      ["const client = new OpenAI({", false],
      ['  baseURL: "https://cocaapi.com/v1",', true],
      ['  apiKey: "YOUR_API_KEY",', true],
      ["});", false],
      ["", false],
      ["await client.chat.completions.create({", false],
      ['  model: "YOUR_MODEL_NAME",', false],
      ['  messages: [{ role: "user", content: "Hi" }],', false],
      ["});", false],
    ],
    [
      ["curl https://cocaapi.com/v1/chat/completions \\", true],
      ['  -H "Authorization: Bearer YOUR_API_KEY" \\', true],
      ['  -H "Content-Type: application/json" \\', false],
      ["  -d '{", false],
      ['    "model": "YOUR_MODEL_NAME",', false],
      ['    "messages": [{"role": "user", "content": "Hi"}]', false],
      ["  }'", false],
    ],
  ];
  const providers = Object.freeze({
    openai: "OpenAI",
    anthropic: "Anthropic",
    google: "Google",
    gemini: "Google",
    vertex_ai: "Google",
    deepseek: "DeepSeek",
    mistral: "Mistral",
    qwen: "Qwen",
    dashscope: "Qwen",
    alibaba: "Qwen",
    xai: "xAI",
    x_ai: "xAI",
    meta: "Meta",
    meta_llama: "Meta",
    cohere: "Cohere",
    moonshot: "Moonshot",
    moonshot_ai: "Moonshot",
    zai: "Z.ai",
    zhipu: "Z.ai",
    minimax: "MiniMax",
  });

  function label(chinese, english) {
    return language === "zh" ? chinese : english;
  }

  function element(tag, text, style) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (style) node.style.cssText = style;
    return node;
  }

  function replaceLabel(node, text) {
    if (!node) return;
    const icons = Array.from(node.children).filter(
      (child) => child.tagName.toLowerCase() === "svg",
    );
    node.replaceChildren(document.createTextNode(text), ...icons);
  }

  function englishText(value) {
    const normalized = value.replace(/\s+/g, " ").trim();
    if (Object.prototype.hasOwnProperty.call(dictionary, normalized))
      return normalized;
    return (
      reverseDictionary.get(normalized) ||
      reverseDictionary.get(normalized.replace(/\b\d{4}\b/g, "[YEAR]"))
    );
  }

  function renderText(value) {
    return value.replace(/\[YEAR\]/g, currentYear);
  }

  function collectTranslations() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement.closest(translationSkip)) continue;
      const value = node.textContent;
      const normalized = value.replace(/\s+/g, " ").trim();
      const original = node.parentElement.getAttribute("data-home-english");
      const sourceText = original && dictionary[original];
      const matchesSource =
        sourceText &&
        (sourceText === normalized ||
          sourceText === normalized.replace(/\b\d{4}\b/g, "[YEAR]"));
      const english = matchesSource ? original : englishText(normalized);
      if (!english) continue;
      textEntries.push({
        node,
        english,
        before: value.match(/^\s*/)[0],
        after: value.match(/\s*$/)[0],
      });
    }
    document
      .querySelectorAll("[aria-label],[placeholder],[title]")
      .forEach((node) => {
        if (node.closest(translationSkip)) return;
        ["aria-label", "placeholder", "title"].forEach((attribute) => {
          const english = englishText(node.getAttribute(attribute) || "");
          if (english) attributeEntries.push({ node, attribute, english });
        });
      });
  }

  function renderCopyStatus() {
    if (!copyStatus) return;
    copyStatus.textContent =
      copyPhase === "success"
        ? label("已复制", "Copied")
        : copyPhase === "error"
          ? label(
              "复制失败，请手动复制代码",
              "Copy failed. Please copy the code manually",
            )
          : "";
  }

  function siteLanguage(value) {
    if (!value) return "";
    return value.toLowerCase().startsWith("zh") ? "zh" : "en";
  }

  function setLanguage(value) {
    language = value === "en" ? "en" : "zh";
    root.lang = language === "zh" ? "zh-CN" : "en";
    root.dataset.language = language;
    if (englishTitle)
      document.title = renderText(
        language === "zh" ? dictionary[englishTitle] : englishTitle,
      );
    textEntries.forEach(({ node, english, before, after }) => {
      node.textContent =
        before +
        renderText(language === "zh" ? dictionary[english] : english) +
        after;
    });
    attributeEntries.forEach(({ node, attribute, english }) => {
      node.setAttribute(
        attribute,
        renderText(language === "zh" ? dictionary[english] : english),
      );
    });
    languageOptions.forEach((button) =>
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.homeLanguage === language),
      ),
    );
    try {
      localStorage.setItem("cocaapi-website-language", language);
      localStorage.setItem("cocaapi.locale", language);
      // The console (i18next) keeps its language in i18nextLng and offers
      // more languages than this site; change it only when it would show
      // the other of Chinese and English.
      const consoleLanguage = localStorage.getItem("i18nextLng");
      if (siteLanguage(consoleLanguage) !== language)
        localStorage.setItem("i18nextLng", language === "zh" ? "zhCN" : "en");
    } catch {}
    try {
      document.cookie =
        "coca_locale=" +
        language +
        "; Path=/; Max-Age=31536000; SameSite=Lax" +
        (location.protocol === "https:" ? "; Secure" : "");
    } catch {}
    window.dispatchEvent(
      new CustomEvent("home-language-change", { detail: { language } }),
    );
  }

  function updateMenu(open) {
    if (!menuButton || !navigation) return;
    navigation.dataset.open = String(open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute(
      "aria-label",
      open ? label("关闭菜单", "Close menu") : label("打开菜单", "Open menu"),
    );
  }

  function bindTabs(containerId, attribute, onSelect, style) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const buttons = Array.from(
      container.querySelectorAll("[" + attribute + "]"),
    );
    const panelId = "code-lines";
    const panel = document.getElementById(panelId);
    const select = (index, focus) => {
      buttons.forEach((button, position) => {
        const active = position === index;
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", String(active));
        button.tabIndex = active ? 0 : -1;
        button.style.cssText = style(active);
      });
      if (panel) panel.setAttribute("aria-labelledby", buttons[index].id);
      onSelect(index);
      if (focus) buttons[index].focus();
    };
    container.setAttribute("role", "tablist");
    buttons.forEach((button, index) => {
      button.id = `${containerId}-tab-${index}`;
      button.setAttribute("aria-controls", panelId);
      button.addEventListener("click", () => select(index, false));
      button.addEventListener("keydown", (event) => {
        const next =
          event.key === "ArrowRight"
            ? (index + 1) % buttons.length
            : event.key === "ArrowLeft"
              ? (index + buttons.length - 1) % buttons.length
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? buttons.length - 1
                  : null;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });
    if (buttons.length) select(0, false);
  }

  function renderCode(index) {
    selectedCode = index;
    if (!codeLines) return;
    codeLines.replaceChildren(
      ...codeExamples[index].map(([text, highlight], line) => {
        const row = element(
          "div",
          undefined,
          "padding-right: 24px; color: " +
            (highlight ? "var(--public-text)" : "var(--public-secondary)") +
            "; background: " +
            (highlight ? "rgba(var(--public-glow-rgb), 0.12)" : "transparent") +
            "; box-shadow: inset 2px 0 0 " +
            (highlight ? "var(--public-purple-strong)" : "transparent"),
        );
        const number = element(
          "span",
          String(line + 1),
          "display: inline-block; width: 44px; padding-right: 16px; text-align: right; color: var(--public-border-hover); user-select: none",
        );
        number.setAttribute("aria-hidden", "true");
        row.append(number, element("span", text || " ", "white-space: pre"));
        return row;
      }),
    );
  }

  async function copyText(value) {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(value);
      copyPhase = "success";
    } catch {
      copyPhase = "error";
    }
    renderCopyStatus();
    copyTimer = setTimeout(() => {
      copyPhase = "idle";
      renderCopyStatus();
    }, 4000);
  }

  function decimal(value) {
    if (typeof value !== "string" && typeof value !== "number") return null;
    const text = String(value).trim();
    if (!/^\d+(?:\.\d+)?$/.test(text) || !Number.isFinite(Number(text)))
      return null;
    return text.includes(".")
      ? text.replace(/0+$/, "").replace(/\.$/, "")
      : text;
  }

  function price(pricing, field) {
    const unavailable = label("未提供", "Unavailable");
    if (
      !pricing ||
      pricing.currency !== "USD" ||
      pricing.unit !== "million_tokens"
    )
      return unavailable;
    const range = pricing[field];
    if (!range || typeof range !== "object") return unavailable;
    const minimum = decimal(range.min);
    const maximum = decimal(range.max);
    if (
      minimum === null ||
      maximum === null ||
      Number(minimum) > Number(maximum)
    )
      return unavailable;
    return Number(minimum) === Number(maximum)
      ? "$" + minimum
      : "$" + minimum + " - $" + maximum;
  }

  function contextSize(value) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
      return label("未提供", "Unavailable");
    const formatter = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    });
    return value >= 1000000
      ? formatter.format(value / 1000000) + "M"
      : value >= 1000
        ? formatter.format(value / 1000) + "K"
        : formatter.format(value);
  }

  function providerName(value) {
    if (typeof value !== "string" || !value.trim())
      return label("未知厂商", "Unknown provider");
    return (
      providers[value.trim().toLowerCase().replace(/[ -]/g, "_")] ||
      value.trim()
    );
  }

  function renderModel(model) {
    const row = element("tr");
    row.className = "row";
    const cellStyle =
      "padding: 14px 20px; border-bottom: 1px solid var(--public-line-subtle);";
    const monoStyle = "font-family: 'Geist Mono', ui-monospace, monospace;";
    const name = element(
      "td",
      undefined,
      cellStyle + monoStyle + "color: var(--public-text)",
    );
    const link = element(
      "a",
      model.id,
      "color: inherit; text-decoration: none",
    );
    link.href = "/model-catalog/?model=" + encodeURIComponent(model.id);
    name.append(link);
    const provider = element(
      "td",
      providerName(model.provider),
      cellStyle + "color: var(--public-secondary)",
    );
    const context = element(
      "td",
      contextSize(model.context_window),
      cellStyle + monoStyle + "color: var(--public-secondary)",
    );
    row.append(name, provider, context);
    ["input", "output", "cache_read"].forEach((field) => {
      row.append(
        element(
          "td",
          price(model.pricing, field),
          cellStyle + monoStyle + "text-align: right",
        ),
      );
    });
    return row;
  }

  function renderModels() {
    if (!modelBody) return;
    replaceLabel(
      allModels,
      modelPhase === "ready"
        ? label(
            "查看全部 " + models.length + " 个模型 ",
            "View all " + models.length + " models ",
          )
        : label("查看全部模型 ", "View all models "),
    );
    modelBody.setAttribute("aria-busy", String(modelPhase === "loading"));
    if (modelPhase === "ready" && models.length > 0) {
      modelBody.replaceChildren(...models.slice(0, 6).map(renderModel));
      return;
    }
    const row = element("tr");
    const message =
      modelPhase === "loading"
        ? label("正在加载模型…", "Loading models…")
        : modelPhase === "error"
          ? label(
              "暂时无法加载模型，请稍后重试",
              "Unable to load models. Please try again",
            )
          : label("暂无公开模型", "No public models available");
    const cell = element(
      "td",
      message,
      "padding: 32px 20px; color: var(--public-secondary); text-align: center",
    );
    cell.colSpan = 6;
    cell.setAttribute("role", "status");
    if (modelPhase === "error") {
      const retry = element(
        "button",
        label("重新加载", "Retry"),
        "margin-left: 12px; padding: 4px 10px; border: 1px solid var(--public-border); border-radius: 6px; background: transparent; color: var(--public-text); cursor: pointer; font: inherit",
      );
      retry.type = "button";
      retry.addEventListener("click", loadModels);
      cell.append(retry);
    }
    row.append(cell);
    modelBody.replaceChildren(row);
  }

  async function loadModels() {
    modelPhase = "loading";
    renderModels();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/pricing", {
        credentials: "omit",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        modelPhase = "error";
        return;
      }
      const { catalog } = await import("/site/new-api.mjs");
      const data = catalog(await response.json());
      if (!data || !Array.isArray(data.items)) {
        modelPhase = "error";
        return;
      }
      models = data.items.filter(
        (model) => model && typeof model.id === "string" && model.id.trim(),
      );
      modelPhase = "ready";
    } catch {
      modelPhase = "error";
    } finally {
      clearTimeout(timeout);
      renderModels();
    }
  }

  if (scrollArrow) {
    const updateScrollArrow = () => {
      const hidden = window.scrollY > 48;
      if (scrollArrow.disabled === hidden) return;
      scrollArrow.disabled = hidden;
      scrollArrow.setAttribute("aria-hidden", String(hidden));
    };
    window.addEventListener("scroll", updateScrollArrow, { passive: true });
    window.addEventListener("pageshow", updateScrollArrow);
    updateScrollArrow();
  }

  collectTranslations();
  window.addEventListener("home-language-change", () => {
    renderModels();
    renderCopyStatus();
    if (navigation) updateMenu(navigation.dataset.open === "true");
  });
  // The language the console shows wins, then one chosen on this site
  // earlier, then the browser's, as the console's own detection does.
  language = siteLanguage(navigator.language) || "zh";
  try {
    const saved = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith("coca_locale="))
      ?.split("=")[1];
    if (saved === "zh" || saved === "en") language = saved;
  } catch {}
  try {
    language =
      siteLanguage(localStorage.getItem("i18nextLng")) ||
      siteLanguage(localStorage.getItem("cocaapi-website-language")) ||
      language;
  } catch {}
  setLanguage(language);
  languageOptions.forEach((button) =>
    button.addEventListener("click", () =>
      setLanguage(button.dataset.homeLanguage),
    ),
  );

  bindTabs(
    "code-tabs",
    "data-code-tab",
    renderCode,
    (active) =>
      "height: 26px; padding: 0 10px; border: 0; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 500; background: " +
      (active ? "var(--public-border)" : "transparent") +
      "; color: " +
      (active ? "var(--public-text)" : "var(--public-muted)"),
  );

  const copyButton = document.getElementById("copy-code");
  if (copyButton)
    copyButton.addEventListener("click", () =>
      copyText(codeExamples[selectedCode].map(([line]) => line).join("\n")),
    );
  if (menuButton)
    menuButton.addEventListener("click", () =>
      updateMenu(menuButton.getAttribute("aria-expanded") !== "true"),
    );
  if (navigation)
    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) updateMenu(false);
    });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      navigation &&
      navigation.dataset.open === "true"
    ) {
      updateMenu(false);
      menuButton.focus();
    }
  });
  if (modelBody) loadModels();
})();
