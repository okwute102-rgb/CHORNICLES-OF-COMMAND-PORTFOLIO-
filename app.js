const PAGE_SIZE = 23;

const CATEGORIES = [
  "All",
  "Field Commands",
  "Operations",
  "Ceremonies",
  "Official Portraits",
  "Strategic Briefings"
];

const FALLBACK_DATA = [
  {
    id: 1,
    year: 2012,
    title: "2012 - Field Readiness Briefing",
    description: "Early field leadership and tactical orientation with unit personnel.",
    location: "Forward Training Sector",
    category: "Field Commands",
    image: "https://images.unsplash.com/photo-1579912437766-7896df6d3a3c?auto=format&fit=crop&w=900&q=80"
  },
  {
    id: 2,
    year: 2015,
    title: "2015 - Formal Inspection Parade",
    description: "Ceremonial dress inspection and review of honor guard formations.",
    location: "Central Parade Ground",
    category: "Ceremonies",
    image: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=900&q=80"
  },
  {
    id: 3,
    year: 2026,
    title: "2026 - Battalion Command Handover",
    description: "Official transition of command and address to the battalion.",
    location: "Battalion Headquarters",
    category: "Ceremonies",
    image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80"
  }
];

let archiveData = [];
let filteredItems = [];
let currentLightboxIndex = 0;

const state = {
  category: "All",
  era: "all",
  search: "",
  maxYear: 2026,
  page: 1
};

const gridEl = document.getElementById("archiveGrid");
const countEl = document.getElementById("archiveCount");
const eraSummaryEl = document.getElementById("eraSummary");
const searchInput = document.getElementById("searchInput");
const prevPageBtn = document.getElementById("prevPageBtn");
const nextPageBtn = document.getElementById("nextPageBtn");
const pageInfoEl = document.getElementById("pageInfo");
const lightboxModal = document.getElementById("lightboxModal");

function matchesEra(year, era) {
  if (era === "all") return true;
  const [start, end] = era.split("-").map(Number);
  return year >= start && year <= end;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function applyFilters() {
  const q = state.search.trim().toLowerCase();
  filteredItems = archiveData.filter((item) => {
    const catOk = state.category === "All" || item.category === state.category;
    const eraOk = matchesEra(Number(item.year), state.era);
    const yearOk = Number(item.year) <= state.maxYear;
    const searchOk =
      !q ||
      String(item.title || "").toLowerCase().includes(q) ||
      String(item.description || "").toLowerCase().includes(q) ||
      String(item.location || "").toLowerCase().includes(q) ||
      String(item.category || "").toLowerCase().includes(q) ||
      String(item.year).includes(q);
    return catOk && eraOk && yearOk && searchOk;
  });
}

function syncControls() {
  document.querySelectorAll("#navFilters .nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === state.category);
  });
  document.querySelectorAll("#timelineEras .timeline-step").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.era === state.era);
  });
  eraSummaryEl.textContent =
    state.era === "all"
      ? `All eras • Up to ${state.maxYear}`
      : `Era ${state.era} • Up to ${state.maxYear}`;
}

function buildIndexCard() {
  const card = document.createElement("aside");
  card.className = "index-card";

  const buttonsHtml = CATEGORIES.map((cat) => {
    const count =
      cat === "All"
        ? archiveData.length
        : archiveData.filter((dataItem) => dataItem.category === cat).length;
    return `
      <button class="index-btn ${state.category === cat ? "active" : ""}" data-cat="${escapeHtml(cat)}" type="button">
        <span>${escapeHtml(cat === "All" ? "All Portfolio" : cat)}</span>
        <span>${count}</span>
      </button>
    `;
  }).join("");

  card.innerHTML = `
    <div>
      <h3>Command Portfolio Index</h3>
      <div class="index-list">${buttonsHtml}</div>
    </div>
    <div class="year-range-wrap">
      <div class="year-range-label">
        <span>2010</span>
        <span>Up to <strong>${state.maxYear}</strong></span>
      </div>
      <input type="range" id="yearSlider" min="2010" max="2026" value="${state.maxYear}" />
    </div>
  `;

  card.querySelectorAll(".index-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.dataset.cat;
      state.page = 1;
      render();
    });
  });

  card.querySelector("#yearSlider").addEventListener("input", (event) => {
    state.maxYear = Number(event.target.value);
    state.page = 1;
    render();
  });

  return card;
}

function render() {
  syncControls();
  applyFilters();

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;

  const start = (state.page - 1) * PAGE_SIZE;
  const pageItems = filteredItems.slice(start, start + PAGE_SIZE);

  gridEl.innerHTML = "";

  if (pageItems.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "<p>No photographs match these filters.</p>";
    gridEl.appendChild(empty);
    gridEl.appendChild(buildIndexCard());
  } else {
    pageItems.forEach((item, idx) => {
      const globalIndex = start + idx;
      const card = document.createElement("article");
      card.className = "photo-card";
      card.innerHTML = `
        <div class="photo-wrap">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" />
          <span class="year-badge">${escapeHtml(item.year)}</span>
          <span class="zoom-hint" aria-hidden="true">&#128269;</span>
        </div>
        <div class="card-body">
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.description || "")}</p>
          <div class="card-meta">${escapeHtml(item.location || "Archive")} &bull; ${escapeHtml(item.category)}</div>
        </div>
      `;
      card.addEventListener("click", () => openLightbox(globalIndex));
      gridEl.appendChild(card);

      if (idx === 2) {
        gridEl.appendChild(buildIndexCard());
      }
    });

    if (pageItems.length < 3) {
      gridEl.appendChild(buildIndexCard());
    }
  }

  pageInfoEl.textContent = `Page ${state.page} of ${totalPages}`;
  prevPageBtn.disabled = state.page <= 1;
  nextPageBtn.disabled = state.page >= totalPages;
  countEl.textContent = `Showing ${pageItems.length} of ${filteredItems.length} filtered (${archiveData.length} total)`;
}

function openLightbox(index) {
  currentLightboxIndex = index;
  updateLightbox();
  lightboxModal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function updateLightbox() {
  const item = filteredItems[currentLightboxIndex];
  if (!item) return;
  const img = document.getElementById("lightboxImg");
  img.src = item.image;
  img.alt = item.title;
  document.getElementById("lightboxTitle").textContent = item.title;
  document.getElementById("lightboxDesc").textContent = item.description || "";
  document.getElementById("lightboxLocation").textContent =
    `${item.year} • ${item.location || "Archive"}`;
  document.getElementById("lightboxCategory").textContent = item.category;
}

function closeLightbox() {
  lightboxModal.classList.remove("open");
  document.body.style.overflow = "";
}

document.getElementById("closeLightboxBtn").addEventListener("click", closeLightbox);
document.getElementById("prevPhotoBtn").addEventListener("click", () => {
  if (!filteredItems.length) return;
  currentLightboxIndex =
    (currentLightboxIndex - 1 + filteredItems.length) % filteredItems.length;
  updateLightbox();
});
document.getElementById("nextPhotoBtn").addEventListener("click", () => {
  if (!filteredItems.length) return;
  currentLightboxIndex = (currentLightboxIndex + 1) % filteredItems.length;
  updateLightbox();
});
lightboxModal.addEventListener("click", (event) => {
  if (event.target === lightboxModal) closeLightbox();
});
document.addEventListener("keydown", (event) => {
  if (!lightboxModal.classList.contains("open")) return;
  if (event.key === "Escape") closeLightbox();
  if (event.key === "ArrowLeft") document.getElementById("prevPhotoBtn").click();
  if (event.key === "ArrowRight") document.getElementById("nextPhotoBtn").click();
});

document.querySelectorAll("#navFilters .nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.category = btn.dataset.category;
    state.page = 1;
    render();
  });
});

document.querySelectorAll("#timelineEras .timeline-step").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.era = btn.dataset.era;
    state.page = 1;
    render();
  });
});

searchInput.addEventListener("input", (event) => {
  state.search = event.target.value;
  state.page = 1;
  render();
});

prevPageBtn.addEventListener("click", () => {
  if (state.page > 1) {
    state.page -= 1;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

nextPageBtn.addEventListener("click", () => {
  const totalPages = Math.ceil(filteredItems.length / PAGE_SIZE);
  if (state.page < totalPages) {
    state.page += 1;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

document.getElementById("resetFiltersBtn").addEventListener("click", () => {
  state.category = "All";
  state.era = "all";
  state.search = "";
  state.maxYear = 2026;
  state.page = 1;
  searchInput.value = "";
  render();
});

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(archiveData, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "photos.json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
});

async function init() {
  try {
    const res = await fetch("photos.json?v=316ed51", { cache: "no-store" });
    if (!res.ok) throw new Error("No photos.json");
    const data = await res.json();
    archiveData = Array.isArray(data) ? data : FALLBACK_DATA;
  } catch {
    archiveData = FALLBACK_DATA;
  }
  render();
}

init();
