export const label = (zh, en) =>
  document.documentElement.lang.startsWith("zh") ? zh : en;

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function providerName(value) {
  const names = {
    openai: "OpenAI",
    anthropic: "Anthropic",
    deepseek: "DeepSeek",
    google: "Google",
    gemini: "Google",
    vertex_ai: "Google",
    qwen: "Qwen",
    alibaba: "Qwen",
    dashscope: "Qwen",
    mistral: "Mistral",
    xai: "xAI",
    meta: "Meta",
    moonshot: "Moonshot",
    zhipu: "Z.ai",
  };
  return typeof value === "string"
    ? names[value.toLowerCase()] || value
    : label("未提供", "Not provided");
}

export function price(pricing, field, compact = false) {
  const range = pricing?.[field];
  const valid = (value) =>
    typeof value === "string" &&
    /^\d+(?:\.\d+)?$/.test(value) &&
    Number.isFinite(Number(value));
  if (
    pricing?.currency !== "USD" ||
    pricing?.unit !== "million_tokens" ||
    !range ||
    !valid(range.min) ||
    !valid(range.max) ||
    Number(range.min) > Number(range.max)
  )
    return label("未提供", "Not provided");
  const format = (value) => {
    if (!compact)
      return "$" + value.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
    const amount = Number(value);
    if (amount < 0.0001 && /[1-9]/.test(value)) return "<$0.0001";
    return (
      "$" +
      new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 4,
        maximumSignificantDigits: 6,
        roundingPriority: "lessPrecision",
        useGrouping: false,
      }).format(amount)
    );
  };
  return range.min === range.max
    ? format(range.min)
    : format(range.min) + " - " + format(range.max);
}

export function tokens(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? new Intl.NumberFormat("en-US").format(value)
    : label("未提供", "Not provided");
}

export async function fetchModels() {
  try {
    const response = await fetch("/api/pricing", {
      credentials: "omit",
      signal: AbortSignal.timeout(15000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return { ok: false };
    const { catalog } = await import("/site/new-api.mjs");
    const data = catalog(await response.json());
    if (!Array.isArray(data?.items)) return { ok: false };
    return {
      ok: true,
      items: data.items.filter(
        (item) => item && typeof item.id === "string" && item.id.trim(),
      ),
    };
  } catch {
    return { ok: false };
  }
}

let copyTimer;
export async function copyText(value) {
  const status = document.getElementById("copy-status");
  try {
    await navigator.clipboard.writeText(value);
    status.textContent = label("已复制", "Copied");
  } catch {
    status.textContent = label(
      "复制失败，请手动复制",
      "Copy failed. Please copy manually",
    );
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    status.textContent = "";
  }, 3000);
}

export function modelLink(model, text = model.id) {
  const link = element("a", text);
  link.href = "/model-catalog/?model=" + encodeURIComponent(model.id);
  return link;
}
