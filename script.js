const jobsContainer = document.getElementById("jobsContainer");
const searchInput = document.getElementById("searchInput");
const heroSearchInput = document.getElementById("heroSearchInput");
const locationFilter = document.getElementById("locationFilter");
const typeFilter = document.getElementById("typeFilter");
const searchBtn = document.getElementById("searchBtn");
const heroSearchBtn = document.getElementById("heroSearchBtn");
const loadMoreBtn = document.getElementById("loadMoreBtn");

const openBookmarksBtn = document.getElementById("openBookmarksBtn");
const bookmarksPanel = document.getElementById("bookmarksPanel");
const closeBookmarksBtn = document.getElementById("closeBookmarksBtn");
const bookmarksList = document.getElementById("bookmarksList");
const panelOverlay = document.getElementById("panelOverlay");
const clearBookmarksBtn = document.getElementById("clearBookmarksBtn");
const bookmarkCountEl = document.getElementById("bookmarkCount");

let allJobs = [];
let filteredJobs = [];
let displayedJobs = [];
let currentIndex = 0;
const pageSize = 10;

const STORAGE_KEY = "jobit_bookmarks";
let bookmarks = loadBookmarks();
function jobKey(job) {
  const raw = `${job.title}::${job.company_name}::${job.location}`;
  return encodeURIComponent(raw);
}

function loadBookmarks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error("Failed to load bookmarks", e);
    return {};
  }
}
function saveBookmarks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
    updateBookmarkCount();
  } catch (e) {
    console.error("Failed to save bookmarks", e);
  }
}
function updateBookmarkCount() {
  const count = Object.keys(bookmarks).length;
  bookmarkCountEl.textContent = count;
}

function openBookmarks() {
  bookmarksPanel.classList.remove("hidden");
  panelOverlay.classList.remove("hidden");
  renderBookmarksList();
}
function closeBookmarks() {
  bookmarksPanel.classList.add("hidden");
  panelOverlay.classList.add("hidden");
}
openBookmarksBtn.addEventListener("click", openBookmarks);
closeBookmarksBtn.addEventListener("click", closeBookmarks);
panelOverlay.addEventListener("click", closeBookmarks);
clearBookmarksBtn.addEventListener("click", () => {
  if (!confirm("Clear all saved jobs?")) return;
  bookmarks = {};
  saveBookmarks();
  renderBookmarksList();
});

async function fetchJobs() {
  jobsContainer.innerHTML = `<div class="loader" aria-hidden="true"></div>`;
  try {
    const res = await fetch("https://www.arbeitnow.com/api/job-board-api");
    const data = await res.json();
    allJobs = Array.isArray(data.data) ? data.data : [];
    filteredJobs = allJobs.slice();
    // populate location filter with unique locations
    populateLocationFilter();
    resetAndRender();
  } catch (err) {
    console.error(err);
    jobsContainer.innerHTML = `<p style="text-align:center;color:#6b7280">Failed to load jobs. Try again later.</p>`;
  }
}

function populateLocationFilter() {
  const locSet = new Set();
  allJobs.forEach((j) => {
    if (j.location) {
      const parts = j.location.split(",").map((s) => s.trim());
      parts.forEach((p) => {
        if (p) locSet.add(p);
      });
      locSet.add(j.location);
    }
  });
  const locations = Array.from(locSet).sort((a, b) => a.localeCompare(b));
  locationFilter.innerHTML = `<option value="">All Locations</option>`;
  locations.forEach((loc) => {
    const opt = document.createElement("option");
    opt.value = loc;
    opt.textContent = loc;
    locationFilter.appendChild(opt);
  });
}

function resetAndRender() {
  currentIndex = 0;
  displayedJobs = [];
  jobsContainer.innerHTML = "";
  loadMoreJobs();
}

function loadMoreJobs() {
  const next = filteredJobs.slice(currentIndex, currentIndex + pageSize);
  if (next.length === 0) {
    loadMoreBtn.style.display = "none";
    if (displayedJobs.length === 0) {
      jobsContainer.innerHTML = `<p style="text-align:center;color:#6b7280">No jobs found.</p>`;
    }
    return;
  }

  next.forEach((job) => {
    displayedJobs.push(job);
    const card = buildJobCard(job);
    jobsContainer.appendChild(card);
  });
  currentIndex += next.length;
  // show/hide load more
  if (currentIndex >= filteredJobs.length) loadMoreBtn.style.display = "none";
  else loadMoreBtn.style.display = "inline-block";
}

function buildJobCard(job) {
  const card = document.createElement("article");
  card.className = "job-card";

  const topRow = document.createElement("div");
  topRow.className = "card-top";

  const titleEl = document.createElement("h3");
  titleEl.textContent = job.title || "Untitled Role";

  const bkBtn = document.createElement("button");
  bkBtn.className = "bookmark-btn";
  bkBtn.title = "Save job";
  const icon = document.createElement("i");
  const key = jobKey(job);
  if (bookmarks[key]) {
    icon.className = "ri-bookmark-fill bookmark-filled";
  } else {
    icon.className = "ri-bookmark-line";
  }
  bkBtn.appendChild(icon);

  bkBtn.addEventListener("click", () => {
    const k = jobKey(job);
    if (bookmarks[k]) {
      delete bookmarks[k];
      icon.className = "ri-bookmark-line";
    } else {
      bookmarks[k] = job;
      icon.className = "ri-bookmark-fill bookmark-filled";
    }
    saveBookmarks();
    renderBookmarksList();
  });

  topRow.appendChild(titleEl);
  topRow.appendChild(bkBtn);

  const metaRow = document.createElement("div");
  metaRow.className = "meta-row";

  const company = document.createElement("div");
  company.className = "meta-chip";
  company.textContent = job.company_name || "Company";

  const locationMeta = document.createElement("div");
  locationMeta.className = "meta-chip";
  locationMeta.textContent = job.location || "Remote";

  const typeMeta = document.createElement("div");
  typeMeta.className = "meta-chip";
  typeMeta.textContent = job.remote ? "Remote" : "On-site";

  metaRow.appendChild(company);
  metaRow.appendChild(locationMeta);
  metaRow.appendChild(typeMeta);

  const desc = document.createElement("p");
  desc.textContent = job.description
    ? job.description.replace(/<\/?[^>]+(>|$)/g, "").slice(0, 140) +
      (job.description.length > 140 ? "..." : "")
    : "";

  // apply btn
  const apply = document.createElement("a");
  apply.className = "apply-btn";
  apply.textContent = "Apply Now";
  apply.href = job.url || "#";
  apply.target = "_blank";
  apply.rel = "noopener";

  // assemble
  card.appendChild(topRow);
  card.appendChild(metaRow);
  if (desc.textContent) card.appendChild(desc);
  card.appendChild(apply);

  // View More Button
  const viewMoreBtn = document.createElement("button");
  viewMoreBtn.className = "view-more-btn";
  viewMoreBtn.textContent = "View More";

  viewMoreBtn.addEventListener("click", () => {
    document.getElementById("modalJobTitle").textContent =
      job.title || "Untitled Role";
    document.getElementById("modalJobCompany").textContent =
      job.company_name || "";
    document.getElementById("modalJobLocation").textContent =
      job.location || "";
    document.getElementById("modalJobType").textContent = job.remote
      ? "Remote"
      : "On-site";
    document.getElementById("modalJobDesc").textContent = job.description
      ? job.description.replace(/<\/?[^>]+(>|$)/g, "")
      : "";
    document.getElementById("modalApplyBtn").href = job.url || "#";
    document.getElementById("jobDetailModal").style.display = "block";
  });

  card.appendChild(viewMoreBtn);

  return card;
}

function filterJobs() {
  const keyword = (searchInput.value || heroSearchInput.value || "")
    .trim()
    .toLowerCase();
  const locationValue = (locationFilter.value || "").toLowerCase();
  const typeValue = (typeFilter.value || "").toLowerCase();

  filteredJobs = allJobs.filter((job) => {
    const title = (job.title || "").toLowerCase();
    const company = (job.company_name || "").toLowerCase();
    const loc = (job.location || "").toLowerCase();

    const keywordMatch = keyword
      ? title.includes(keyword) ||
        company.includes(keyword) ||
        (job.description && job.description.toLowerCase().includes(keyword))
      : true;
    const locationMatch = locationValue ? loc.includes(locationValue) : true;
    const typeMatch = typeValue
      ? typeValue === "remote"
        ? !!job.remote
        : !job.remote
      : true;

    return keywordMatch && locationMatch && typeMatch;
  });

  jobsContainer.innerHTML = "";
  displayedJobs = [];
  currentIndex = 0;
  loadMoreJobs();
}

searchBtn.addEventListener("click", filterJobs);
heroSearchBtn.addEventListener("click", () => {
  searchInput.value = heroSearchInput.value;
  filterJobs();
});
searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") filterJobs();
});
heroSearchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    searchInput.value = heroSearchInput.value;
    filterJobs();
  }
});
locationFilter.addEventListener("change", filterJobs);
typeFilter.addEventListener("change", filterJobs);

loadMoreBtn.addEventListener("click", () => {
  loadMoreBtn.disabled = true;
  loadMoreBtn.textContent = "Loading...";
  setTimeout(() => {
    loadMoreJobs();
    loadMoreBtn.disabled = false;
    loadMoreBtn.textContent = "Load more";
  }, 350);
});

function renderBookmarksList() {
  bookmarksList.innerHTML = "";
  const keys = Object.keys(bookmarks);
  if (keys.length === 0) {
    bookmarksList.innerHTML = `<p style="color:#64748b;font-size:.95rem;text-align:center;margin-top:1rem">No saved jobs yet. Click the bookmark icon on a job to save it.</p>`;
    updateBookmarkCount();
    return;
  }

  keys.forEach((k) => {
    const job = bookmarks[k];
    const item = document.createElement("div");
    item.className = "bookmark-item";

    const left = document.createElement("div");
    left.style.flex = "1";
    left.style.minWidth = "0";

    const title = document.createElement("div");
    title.style.fontWeight = "700";
    title.style.color = "var(--primary)";
    title.style.fontSize = ".95rem";
    title.textContent = job.title || "Role";

    const meta = document.createElement("div");
    meta.style.color = "#475569";
    meta.style.fontSize = ".86rem";
    meta.style.marginTop = ".28rem";
    meta.textContent = `${job.company_name || ""} • ${job.location || ""}`;

    left.appendChild(title);
    left.appendChild(meta);

    const right = document.createElement("div");
    right.style.display = "flex";
    right.style.flexDirection = "column";
    right.style.gap = ".4rem";
    right.style.alignItems = "flex-end";

    const apply = document.createElement("a");
    apply.href = job.url || "#";
    apply.target = "_blank";
    apply.rel = "noopener";
    apply.className = "apply-btn";
    apply.style.padding = ".4rem .6rem";
    apply.textContent = "Apply";

    const removeBtn = document.createElement("button");
    removeBtn.className = "clear-btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      if (confirm("Remove this saved job?")) {
        delete bookmarks[k];
        saveBookmarks();
        renderBookmarksList();

        jobsContainer.innerHTML = "";
        // re-create shown cards
        displayedJobs.forEach((j) =>
          jobsContainer.appendChild(buildJobCard(j))
        );
      }
    });

    right.appendChild(apply);
    right.appendChild(removeBtn);

    item.appendChild(left);
    item.appendChild(right);

    bookmarksList.appendChild(item);
  });
  updateBookmarkCount();
}

const jobModal = document.getElementById("jobDetailModal");
const closeJobModal = document.getElementById("closeJobModal");

closeJobModal.addEventListener("click", () => {
  jobModal.style.display = "none";
});

window.addEventListener("click", (e) => {
  if (e.target == jobModal) {
    jobModal.style.display = "none";
  }
});

updateBookmarkCount();
fetchJobs();
