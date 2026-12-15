(function () {
  "use strict";

  const overview = document.getElementById("catalog-overview");
  const detail = document.getElementById("catalog-detail");
  const list = document.getElementById("catalog-list");
  const state = document.getElementById("catalog-state");
  const count = document.getElementById("catalog-result-count");
  const search = document.getElementById("catalog-search");
  const provider = document.getElementById("catalog-provider");
  const sort = document.getElementById("catalog-sort");
  let models = [];
  let phase = "loading";

  const capabilityLabels = Object.freeze({
    function_calling: "工具调用",
    parallel_function_calling: "并行工具调用",
    vision: "视觉输入",
    reasoning: "推理",
    response_schema: "结构化输出",
    structured_output: "结构化输出",
    streaming: "流式输出",
    prompt_caching: "提示词缓存",
    web_search: "联网搜索",
    audio_input: "音频输入",
    audio_output: "音频输出",
  });
  const pricingNotes = Object.freeze({
    multiple_deployments:
      "不同部署或备用线路的价格不同，最终费用按实际服务线路结算",
    off_peak: "价格包含峰谷时段区间，最终费用按请求时段结算",
    tiered: "价格包含上下文阶梯，最终费用按实际输入长度结算",
  });
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function link(text, href, className) {
    const node = element("a", className, text);
    node.href = href;
    return node;
  }
  function amount(value) {
    const parts = value.split(".");
    const fraction = (parts[1] || "").replace(/0+$/, "");
    return "$" + parts[0] + (fraction ? "." + fraction : "");
  }
  function price(range) {
    if (!range) return "未提供";
    return range.min === range.max
      ? amount(range.min)
      : amount(range.min) + " - " + amount(range.max);
  }
  function tokens(value) {
    return value === null
      ? "未提供"
      : new Intl.NumberFormat("en-US").format(value);
  }
  function metric(label, value) {
    const item = element("div", "model-metric");
    item.append(element("dt", "", label), element("dd", "", value));
    return item;
  }
  function flags(model) {
    const row = element("div", "model-flags");
    model.capabilities.forEach(function (capability) {
      row.append(
        element(
          "span",
          "model-flag",
          capabilityLabels[capability] || capability,
        ),
      );
    });
    if (model.pricing.status === "variable")
      row.append(element("span", "model-flag", "区间价格"));
    if (model.pricing.status === "unavailable")
      row.append(element("span", "model-flag", "价格信息待完善"));
    return row;
  }
  function card(model) {
    const item = element("article", "model-card");
    const heading = element("div", "model-card-header");
    const title = element("div");
    const name = element("h2");
    const anchor = link(
      model.display_name,
      "/model-catalog/?model=" + encodeURIComponent(model.id),
    );
    anchor.dataset.catalogModel = model.id;
    name.append(anchor);
    title.append(name, element("p", "model-id", model.id));
    heading.append(title);
    if (model.provider)
      heading.append(element("span", "model-provider", model.provider));
    item.append(heading);
    if (model.description)
      item.append(element("p", "model-description", model.description));
    const metrics = element("dl", "model-metrics");
    metrics.append(
      metric("上下文 Token", tokens(model.context_window)),
      metric("输入 / 百万 Token", price(model.pricing.input)),
      metric("输出 / 百万 Token", price(model.pricing.output)),
    );
    item.append(metrics, flags(model));
    return item;
  }
  function showState(message, retry) {
    state.replaceChildren(element("p", "", message));
    state.hidden = false;
    if (!retry) return;
    const button = element(
      "button",
      "button button-small button-outline",
      "重新加载",
    );
    button.type = "button";
    button.addEventListener("click", load);
    state.append(button);
  }
  function numericPrice(model, field) {
    return model.pricing[field] ? Number(model.pricing[field].min) : Infinity;
  }
  function compareModels(first, second) {
    const difference =
      sort.value === "input_asc"
        ? numericPrice(first, "input") - numericPrice(second, "input")
        : sort.value === "output_asc"
          ? numericPrice(first, "output") - numericPrice(second, "output")
          : sort.value === "context_desc"
            ? (second.context_window || 0) - (first.context_window || 0)
            : 0;
    return (
      (Number.isNaN(difference) ? 0 : difference) ||
      first.display_name.localeCompare(second.display_name, "zh-CN")
    );
  }
  function renderList() {
    if (phase !== "ready") return;
    const query = search.value.trim().toLocaleLowerCase();
    const filtered = models
      .filter(function (model) {
        const text = [
          model.id,
          model.display_name,
          model.description || "",
          model.provider || "",
        ]
          .join(" ")
          .toLocaleLowerCase();
        return (
          (!provider.value || provider.value === model.provider) &&
          (!query || text.includes(query))
        );
      })
      .sort(compareModels);
    count.textContent = filtered.length + " 个模型";
    list.replaceChildren(...filtered.map(card));
    state.hidden = filtered.length > 0;
    if (filtered.length === 0)
      showState(
        models.length === 0 ? "暂无公开模型" : "没有符合条件的模型，请调整筛选",
      );
  }
  function renderDetail(model, focus) {
    const back = link("返回全部模型", "/model-catalog/", "catalog-back");
    back.dataset.catalogBack = "true";
    const heading = element("div", "detail-heading");
    const title = element("h1", "", model.display_name);
    title.tabIndex = -1;
    heading.append(title, element("p", "model-id", model.id));
    if (model.provider)
      heading.append(element("span", "model-provider", model.provider));
    if (model.description)
      heading.append(element("p", "model-description", model.description));
    heading.append(flags(model));
    const grid = element("div", "detail-grid");
    const body = element("div");
    const prices = element("section", "detail-section");
    prices.append(element("h2", "", "调用价格"));
    const table = element("dl", "detail-prices");
    table.append(
      metric("输入", price(model.pricing.input)),
      metric("输出", price(model.pricing.output)),
      metric("缓存读取", price(model.pricing.cache_read)),
      metric("缓存写入", price(model.pricing.cache_creation)),
    );
    prices.append(
      table,
      element(
        "p",
        "detail-note",
        "单位：USD / 百万 Token，按普通用户组价格展示。登录后以账号所属用户组价格为准",
      ),
    );
    model.pricing.notes.forEach(function (note) {
      if (pricingNotes[note])
        prices.append(element("p", "detail-note", pricingNotes[note]));
    });
    if (model.pricing.status === "unavailable")
      prices.append(
        element("p", "detail-note", "部分价格尚未提供，请在调用前于控制台确认"),
      );
    const integration = element("section", "detail-section");
    integration.append(
      element("h2", "", "API 接入"),
      element(
        "p",
        "detail-note",
        "将模型 ID 填入请求的 model 字段，API Key 请保存在服务端环境变量中",
      ),
    );
    const code = element("pre", "detail-code");
    if (!model.mode || model.mode === "chat") {
      code.append(
        element(
          "code",
          "",
          'curl https://cocaapi.com/v1/chat/completions \\\n  -H "Authorization: Bearer $COCAAPI_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d @- <<\'JSON\'\n' +
            JSON.stringify(
              {
                model: model.id,
                messages: [{ role: "user", content: "你好" }],
                max_tokens: 128,
              },
              null,
              2,
            ) +
            "\nJSON",
        ),
      );
      integration.append(code);
    }
    body.append(prices, integration);
    const specs = element("aside", "detail-specs");
    specs.append(element("h2", "", "模型规格"));
    const specList = element("dl", "model-metrics");
    specList.append(
      metric("上下文 Token", tokens(model.context_window)),
      metric("最大输出 Token", tokens(model.max_output_tokens)),
      metric("接口类型", model.mode || "未提供"),
    );
    specs.append(specList);
    const actions = element("div", "detail-actions");
    actions.append(
      link("在控制台使用", "/playground", "button button-primary"),
      link("查看接入文档", "/docs/", "button button-outline"),
    );
    specs.append(actions);
    grid.append(body, specs);
    detail.replaceChildren(back, heading, grid);
    document.title = model.display_name + " · 价格与详情 | CocaAPI";
    if (focus) title.focus({ preventScroll: true });
  }
  function render(focus) {
    const id = new URL(location.href).searchParams.get("model");
    overview.hidden = Boolean(id) && phase === "ready";
    detail.hidden = !overview.hidden;
    if (phase !== "ready") return;
    if (!id) {
      document.title = "Models · 模型与价格 | CocaAPI";
      renderList();
      return;
    }
    const model = models.find(function (item) {
      return item.id === id;
    });
    if (model) {
      renderDetail(model, focus);
      return;
    }
    document.title = "模型未公开 | CocaAPI";
    detail.replaceChildren(
      element("h1", "", "该模型未公开或已下架"),
      link("返回模型目录", "/model-catalog/", "catalog-back"),
    );
  }
  async function load() {
    phase = "loading";
    overview.hidden = false;
    detail.hidden = true;
    list.replaceChildren();
    count.textContent = "正在加载模型";
    showState("正在获取模型与价格");
    try {
      const response = await fetch("/api/pricing", {
        credentials: "omit",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("catalog_unavailable");
      const { catalog } = await import("/site/new-api.mjs");
      const data = catalog(await response.json());
      if (!Array.isArray(data.items)) throw new Error("catalog_unavailable");
      models = data.items;
      phase = "ready";
      const options = [
        ...new Set(
          models
            .map(function (model) {
              return model.provider;
            })
            .filter(Boolean),
        ),
      ].sort();
      provider.replaceChildren(
        new Option("全部提供方", ""),
        ...options.map(function (name) {
          return new Option(name, name);
        }),
      );
      render(false);
    } catch {
      phase = "error";
      count.textContent = "模型暂时无法加载";
      showState("无法获取模型目录，请稍后重试", true);
    }
  }
  [search, provider, sort].forEach(function (control) {
    control.addEventListener(
      control === search ? "input" : "change",
      renderList,
    );
  });
  document.addEventListener("click", function (event) {
    if (
      !(event.target instanceof Element) ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor = event.target.closest(
      "a[data-catalog-model], a[data-catalog-back]",
    );
    if (!anchor) return;
    event.preventDefault();
    history.pushState(null, "", anchor.href);
    render(true);
    window.scrollTo({ top: 0 });
  });
  window.addEventListener("popstate", function () {
    render(false);
  });
  load();
})();
