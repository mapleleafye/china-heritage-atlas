const state = {
  query: "",
  category: "全部",
  region: "全部",
  province: "全部"
};

const $ = (selector) => document.querySelector(selector);

const normalize = (value) => value.trim().toLowerCase();

function escapeAttr(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function placeholderImage(name, category) {
  const palettes = {
    "山川名胜": ["#2d776b", "#d7e4d2", "山"],
    "历史古迹": ["#9b583f", "#ead8c6", "古"],
    "古城古镇": ["#8b6f3d", "#eee1c4", "城"],
    "博物馆": ["#596d88", "#dce4ed", "博"],
    "文化遗产": ["#7b4d75", "#eadbea", "遗"]
  };
  const [primary, soft, mark] = palettes[category] || ["#2d776b", "#e9e2d2", "景"];
  const shortName = name.length > 9 ? `${name.slice(0, 9)}…` : name;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="560" viewBox="0 0 960 560">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${soft}"/>
        <stop offset="100%" stop-color="#fffaf0"/>
      </linearGradient>
      <radialGradient id="sun" cx="72%" cy="22%" r="45%">
        <stop offset="0%" stop-color="${primary}" stop-opacity=".22"/>
        <stop offset="100%" stop-color="${primary}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="960" height="560" rx="42" fill="url(#bg)"/>
    <rect width="960" height="560" fill="url(#sun)"/>
    <path d="M0 432 C140 330 220 392 348 304 C478 214 598 282 714 205 C828 129 900 178 960 130 L960 560 L0 560 Z" fill="${primary}" opacity=".18"/>
    <path d="M0 464 C160 388 242 442 374 370 C514 294 608 354 744 286 C852 232 913 247 960 218 L960 560 L0 560 Z" fill="${primary}" opacity=".28"/>
    <circle cx="752" cy="126" r="78" fill="#fff8e8" opacity=".58"/>
    <text x="78" y="118" fill="${primary}" font-size="32" font-family="Songti SC, serif" font-weight="700">${category}</text>
    <text x="78" y="252" fill="#26332d" font-size="64" font-family="Songti SC, serif" font-weight="800">${shortName}</text>
    <text x="78" y="318" fill="#6d7568" font-size="28" font-family="Songti SC, serif">待补实景图 · 先用分类封面占位</text>
    <text x="784" y="468" fill="${primary}" font-size="118" font-family="Songti SC, serif" opacity=".32">${mark}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function getSpotImage(name, category) {
  const info = (typeof SPOT_IMAGES !== "undefined" && SPOT_IMAGES[name]) || {};
  if (info.url) {
    return {
      url: info.url,
      source: info.source || "Wikimedia",
      pageUrl: info.pageUrl || info.wikidata || "",
      license: info.license || "见来源页",
      isPlaceholder: false
    };
  }
  return {
    url: placeholderImage(name, category),
    source: "待补实景图",
    pageUrl: "",
    license: "代码生成分类封面",
    isPlaceholder: true
  };
}

const allSpots = ATLAS.flatMap((province) =>
  province.spots.map(([name, category, note]) => ({
    province: province.name,
    region: province.region,
    name,
    category,
    note
  }))
);

function spotMatches(province) {
  const q = normalize(state.query);
  return province.spots.filter(([name, category, note]) => {
    const provinceHit = `${province.name} ${province.region}`.toLowerCase().includes(q);
    const spotHit = `${name} ${category} ${note}`.toLowerCase().includes(q);
    const matchesQuery = !q || provinceHit || spotHit;
    const matchesCategory = state.category === "全部" || category === state.category;
    return matchesQuery && matchesCategory;
  });
}

function filteredProvinces() {
  return ATLAS.map((province) => ({
    ...province,
    visibleSpots: spotMatches(province)
  })).filter((province) => {
    const matchesRegion = state.region === "全部" || province.region === state.region;
    const matchesProvince = state.province === "全部" || province.name === state.province;
    return matchesRegion && matchesProvince && province.visibleSpots.length > 0;
  });
}

function renderFilters() {
  const categoryBox = $("#categoryFilters");
  categoryBox.innerHTML = ["全部", ...CATEGORIES]
    .map((category) => `<button class="chip ${state.category === category ? "active" : ""}" data-category="${category}">${category}</button>`)
    .join("");

  $("#regionPills").innerHTML = ["全部", ...REGIONS]
    .map((region) => `<li><button class="${state.region === region ? "active" : ""}" data-region="${region}">${region}</button></li>`)
    .join("");
}

function renderProvinceList() {
  const provinceList = $("#provinceList");
  provinceList.innerHTML = ["全部", ...ATLAS.map((item) => item.name)]
    .map((province) => {
      const count = province === "全部"
        ? allSpots.length
        : ATLAS.find((item) => item.name === province).spots.length;
      return `<button class="${state.province === province ? "active" : ""}" data-province="${province}">
        <span>${province}</span><small>${count}</small>
      </button>`;
    })
    .join("");
}

function renderCards() {
  const provinces = filteredProvinces();
  const visibleSpotCount = provinces.reduce((sum, province) => sum + province.visibleSpots.length, 0);

  $("#provinceCount").textContent = ATLAS.length;
  $("#spotCount").textContent = allSpots.length;
  $("#resultSummary").textContent = `当前显示 ${provinces.length} 个地区、${visibleSpotCount} 个景迹。`;

  $("#cards").innerHTML = provinces.length
    ? provinces.map((province) => `
      <article class="province-card">
        <div class="card-top">
          <div>
            <span class="region-label">${province.region}</span>
            <h3>${province.name}</h3>
          </div>
          <strong>${province.visibleSpots.length}</strong>
        </div>
        <p>${province.summary}</p>
        <div class="spot-list">
          ${province.visibleSpots.map(([name, category, note]) => {
            const image = getSpotImage(name, category);
            return `
            <section class="spot ${image.isPlaceholder ? "needs-photo" : "has-photo"}">
              <figure class="spot-media">
                <img src="${escapeAttr(image.url)}" alt="${escapeAttr(name)}图片" loading="lazy" />
                <figcaption>
                  ${image.pageUrl
                    ? `<a href="${escapeAttr(image.pageUrl)}" target="_blank" rel="noopener noreferrer">图片来源：${escapeAttr(image.source)}</a>`
                    : `<span>${escapeAttr(image.source)}</span>`}
                  <small>${escapeAttr(image.license)}</small>
                </figcaption>
              </figure>
              <div class="spot-heading">
                <h4>${name}</h4>
                <span>${category}</span>
              </div>
              <p>${note}</p>
            </section>`;
          }).join("")}
        </div>
      </article>
    `).join("")
    : `<div class="empty-state">
        <h3>暂时没有匹配结果</h3>
        <p>可以换一个关键词，或点击“重置筛选”回到全量索引。</p>
      </div>`;
}

function renderRegionOverview() {
  $("#regionOverview").innerHTML = REGIONS.map((region) => {
    const provinces = ATLAS.filter((item) => item.region === region);
    const spots = provinces.reduce((sum, item) => sum + item.spots.length, 0);
    return `<article>
      <h3>${region}</h3>
      <p>${provinces.map((item) => item.name).join("、")}</p>
      <strong>${provinces.length} 地区 · ${spots} 景迹</strong>
    </article>`;
  }).join("");
}

function render() {
  renderFilters();
  renderProvinceList();
  renderCards();
  renderRegionOverview();
}

function resetFilters() {
  state.query = "";
  state.category = "全部";
  state.region = "全部";
  state.province = "全部";
  $("#searchInput").value = "";
  render();
}

document.addEventListener("click", (event) => {
  const category = event.target.closest("[data-category]")?.dataset.category;
  const region = event.target.closest("[data-region]")?.dataset.region;
  const province = event.target.closest("[data-province]")?.dataset.province;

  if (category) {
    state.category = category;
    render();
  }

  if (region) {
    state.region = region;
    state.province = "全部";
    render();
  }

  if (province) {
    state.province = province;
    render();
  }
});

$("#searchButton").addEventListener("click", () => {
  state.query = $("#searchInput").value;
  render();
});

$("#searchInput").addEventListener("input", (event) => {
  state.query = event.target.value;
  render();
});

$("#resetButton").addEventListener("click", resetFilters);

render();
