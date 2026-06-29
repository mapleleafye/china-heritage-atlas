const state = {
  query: "",
  category: "全部",
  region: "全部",
  province: "全部"
};

const $ = (selector) => document.querySelector(selector);

const normalize = (value) => value.trim().toLowerCase();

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
          ${province.visibleSpots.map(([name, category, note]) => `
            <section class="spot">
              <div>
                <h4>${name}</h4>
                <span>${category}</span>
              </div>
              <p>${note}</p>
            </section>
          `).join("")}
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
