import {
  label,
  element,
  price,
  tokens,
  providerName,
  copyText,
  modelLink,
} from "./catalog-data.js?v=newapi1";

const detail = document.getElementById("catalog-detail");
const capabilityNames = {
  vision: ["视觉输入", "Vision"],
  function_calling: ["工具调用", "Tool calls"],
  parallel_function_calling: ["并行工具调用", "Parallel tool calls"],
  structured_output: ["结构化输出", "Structured output"],
  response_schema: ["响应结构", "Response schema"],
  reasoning: ["推理", "Reasoning"],
  streaming: ["流式输出", "Streaming"],
  prompt_caching: ["提示词缓存", "Prompt caching"],
  audio_input: ["音频输入", "Audio input"],
  audio_output: ["音频输出", "Audio output"],
  web_search: ["联网搜索", "Web search"],
};
let currentModel;
let languageIndex = 0;
let currentCode = "";

function codeExample(model, index) {
  const name = JSON.stringify(model.id);
  if (index === 1)
    return (
      'import OpenAI from "openai";\n\nconst client = new OpenAI({\n  baseURL: "https://cocaapi.com/v1",\n  apiKey: process.env.COCAAPI_KEY,\n});\n\nconst response = await client.chat.completions.create({\n  model: ' +
      name +
      ',\n  messages: [{ role: "user", content: "Hi" }],\n});\nconsole.log(response.choices[0].message.content);'
    );
  if (index === 2) {
    const payload = JSON.stringify(
      { model: model.id, messages: [{ role: "user", content: "Hi" }] },
      null,
      2,
    ).replaceAll("'", "'\\''");
    return (
      'curl https://cocaapi.com/v1/chat/completions \\\n  -H "Authorization: Bearer $COCAAPI_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'' +
      payload +
      "'"
    );
  }
  return (
    'import os\nfrom openai import OpenAI\n\nclient = OpenAI(\n    base_url="https://cocaapi.com/v1",\n    api_key=os.environ["COCAAPI_KEY"],\n)\n\nresponse = client.chat.completions.create(\n    model=' +
    name +
    ',\n    messages=[{"role": "user", "content": "Hi"}],\n)\nprint(response.choices[0].message.content)'
  );
}

function renderCode() {
  if (!currentModel) return;
  const available = currentModel.mode === "chat";
  detail.querySelector("#detail-code-tabs").hidden = !available;
  detail.querySelector("#detail-copy-code").hidden = !available;
  if (!available) {
    currentCode = "";
    detail.querySelector("#detail-code-lines").textContent = label(
      "此模型类型的接入示例尚未提供，请查看接口文档。",
      "An example for this model type is not available. Please refer to the API documentation.",
    );
    return;
  }
  currentCode = codeExample(currentModel, languageIndex);
  const lines = detail.querySelector("#detail-code-lines");
  lines.replaceChildren(
    ...currentCode.split("\n").map((text, index) => {
      const row = element("div", undefined, "public-code-line");
      row.append(
        element("span", String(index + 1), "public-line-number"),
        element("span", text || " "),
      );
      return row;
    }),
  );
  detail.querySelectorAll("[data-detail-code]").forEach((button, index) => {
    button.setAttribute("aria-selected", String(index === languageIndex));
    button.tabIndex = index === languageIndex ? 0 : -1;
  });
  lines.setAttribute("aria-labelledby", "detail-code-tab-" + languageIndex);
}

function selectSection(name, updateUrl = true) {
  const selected = ["overview", "api", "channels", "usage"].includes(name)
    ? name
    : "overview";
  detail.querySelectorAll("[data-detail-tab]").forEach((button) => {
    const active = button.dataset.detailTab === selected;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  detail.querySelectorAll("[data-detail-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.detailPanel !== selected;
  });
  if (updateUrl) {
    const url = new URL(location.href);
    if (selected === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", selected);
    history.replaceState(null, "", url);
  }
}

function bindTabKeys(buttons, select) {
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => select(index));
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
      select(next);
      buttons[next].focus();
    });
  });
}

const tabs = [...detail.querySelectorAll("[data-detail-tab]")];
tabs.forEach((button) => {
  const name = button.dataset.detailTab;
  button.id = "detail-tab-" + name;
  button.setAttribute("aria-controls", "detail-panel-" + name);
  detail
    .querySelector("#detail-panel-" + name)
    .setAttribute("aria-labelledby", button.id);
});
bindTabKeys(tabs, (index) => selectSection(tabs[index].dataset.detailTab));
const codeTabs = [...detail.querySelectorAll("[data-detail-code]")];
codeTabs.forEach((button, index) => {
  button.setAttribute("role", "tab");
  button.id = "detail-code-tab-" + index;
  button.setAttribute("aria-controls", "detail-code-lines");
});
detail.querySelector("#detail-code-lines").setAttribute("role", "tabpanel");
detail.querySelector("#detail-code-tabs").setAttribute("role", "tablist");
bindTabKeys(codeTabs, (index) => {
  languageIndex = index;
  renderCode();
});
detail
  .querySelector("#detail-copy-code")
  .addEventListener("click", () => copyText(currentCode));
detail
  .querySelector("button[data-copy-model]")
  ?.addEventListener("click", () => currentModel && copyText(currentModel.id));

export function renderDetail(model, models) {
  currentModel = model;
  const provider = providerName(model.provider);
  const fields = {
    provider,
    provider_mark: provider.slice(0, 1),
    display_name: model.display_name || model.id,
    id: model.id,
    mode: model.mode || label("未提供", "Not provided"),
    context_window: tokens(model.context_window),
    max_output_tokens: tokens(model.max_output_tokens),
    input: price(model.pricing, "input"),
    output: price(model.pricing, "output"),
    cache_read: price(model.pricing, "cache_read"),
    description:
      typeof model.description === "string" && model.description.trim()
        ? model.description
        : label(
            "查看该模型的公开能力、价格和接入示例。可用权限以控制台为准。",
            "Explore published capabilities, pricing and API examples. Access depends on your console permissions.",
          ),
  };
  detail.querySelectorAll("[data-model-field]").forEach((node) => {
    node.textContent =
      fields[node.dataset.modelField] || label("未提供", "Not provided");
  });
  document.title = fields.display_name + " · CocaAPI";
  const capabilities = Array.isArray(model.capabilities)
    ? model.capabilities.filter((value) => typeof value === "string")
    : [];
  const capContainer = detail.querySelector("#detail-capabilities");
  capContainer.replaceChildren(
    ...capabilities.map((key) => {
      const card = element("div", undefined, "public-capability");
      card.append(
        element("span", "✓", "public-capability-mark"),
        element(
          "span",
          capabilityNames[key] ? label(...capabilityNames[key]) : key,
        ),
        element("span", label("已公开支持", "Published"), "public-muted"),
      );
      return card;
    }),
  );
  if (!capabilities.length)
    capContainer.append(
      element(
        "p",
        label("尚未公开能力信息", "Capabilities have not been published"),
        "public-muted",
      ),
    );
  const row = element("tr");
  row.append(
    ...[
      label("公开价格", "Published rates"),
      fields.input,
      fields.cache_read,
      fields.output,
      price(model.pricing, "cache_creation"),
    ].map((value) => element("td", value)),
  );
  detail.querySelector("#detail-pricing").replaceChildren(row);
  const related = detail.querySelector("#detail-related");
  if (related)
    related.replaceChildren(
      ...models
        .filter((other) => other.id !== model.id)
        .sort(
          (a, b) =>
            Number(b.provider === model.provider) -
            Number(a.provider === model.provider),
        )
        .slice(0, 3)
        .map((other) => {
          const a = modelLink(other);
          a.className = "public-related";
          return a;
        }),
    );
  const notes = {
    off_peak: label(
      "包含峰谷价格，按请求时段结算",
      "Includes peak and off-peak rates; charges depend on request time",
    ),
    tiered: label("包含上下文阶梯价格", "Includes context-based pricing tiers"),
    multiple_deployments: label(
      "不同服务线路价格可能不同",
      "Rates can differ between serving deployments",
    ),
  };
  let note = detail.querySelector(".detail-price-note");
  if (!note) {
    note = element("p", "", "detail-price-note public-muted");
    detail.querySelector("#detail-pricing").closest("table").after(note);
  }
  note.textContent = (
    Array.isArray(model.pricing?.notes) ? model.pricing.notes : []
  )
    .map((key) => notes[key])
    .filter(Boolean)
    .join(label("；", "; "));
  renderCode();
  selectSection(new URL(location.href).searchParams.get("tab"), false);
}
