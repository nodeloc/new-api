function rate(value) {
  return Number.isFinite(value) && value >= 0;
}

function pricing(model, ratio) {
  const groups = model.enable_groups ?? [];
  const available = groups.includes("default") || groups.includes("*");
  const token = model.quota_type === 0 && !model.billing_expr && !model.billing_plugin_variants?.length;
  const base = available && token && rate(model.model_ratio) && rate(ratio)
    ? model.model_ratio * 2 * ratio : null;
  function range(multiplier) {
    if (base === null || !rate(multiplier)) return null;
    const amount = (base * multiplier).toLocaleString("en-US", {
      useGrouping: false, maximumFractionDigits: 16,
    });
    return { min: amount, max: amount };
  }
  return {
    currency: "USD", unit: "million_tokens",
    input: range(1), output: range(model.completion_ratio),
    cache_read: range(model.cache_ratio), cache_creation: range(model.create_cache_ratio),
    status: base === null ? "unavailable" : "available", notes: [],
  };
}

export function catalog(payload) {
  if (!payload?.success || !Array.isArray(payload.data)) throw new Error("catalog_unavailable");
  const vendors = new Map((payload.vendors ?? []).map(({ id, name }) => [id, name]));
  return {
    pricing_basis: "default_group",
    items: payload.data.filter(row => typeof row?.model_name === "string" && row.model_name.trim()).map(row => ({
      id: row.model_name, display_name: row.model_name, description: row.description ?? null,
      provider: vendors.get(row.vendor_id) ?? null, mode: row.mode ?? null,
      context_window: row.context_window ?? null, max_output_tokens: row.max_output_tokens ?? null,
      capabilities: [], pricing: pricing(row, payload.group_ratio?.default),
    })),
  };
}
