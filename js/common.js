// פונקציות עזר משותפות ומעבר בין מסכים

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function isValidBarcode(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim().toLowerCase();
  return s !== "" && s !== "null" && s !== "undefined" && s !== "none" && s !== "-" && s !== "0";
}

function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return dd + "/" + mm + "/" + yyyy;
}

function getItemCategory(mkt) {
  const code = String(mkt || "").trim();
  if (code.startsWith("80303")) return "ac";
  if (code.startsWith("80601") || code.startsWith("80603")) return "it";
  return "general";
}

const CATEGORY_LABELS = { ac: "מיזוג", it: "מחשוב", general: "כללי" };

function showView(viewId) {
  ["authView", "homeView", "wearoutView", "requestsView", "usersView", "importView", "approvalView", "auditView"].forEach(id => {
    document.getElementById(id).classList.add("hidden");
  });
  document.getElementById(viewId).classList.remove("hidden");

  const topbar = document.getElementById("topbar");
  const backBtn = document.getElementById("backHomeBtn");
  if (viewId === "authView") {
    topbar.classList.add("hidden");
  } else {
    topbar.classList.remove("hidden");
    backBtn.classList.toggle("hidden", viewId === "homeView");
  }
}

function renderSiteOptions(listEl, sites, onPick, emptyText) {
  listEl.innerHTML = "";
  if (sites.length === 0) {
    const div = document.createElement("div");
    div.className = "autocomplete-item";
    div.textContent = emptyText;
    listEl.appendChild(div);
  } else {
    sites.forEach(site => {
      const div = document.createElement("div");
      div.className = "autocomplete-item";
      div.innerHTML = "<strong>" + escapeHtml(site.site_name || "ללא שם") + "</strong><span>מס׳ אתר: " + escapeHtml(site.site_id) + "</span>";
      div.onclick = () => onPick(site);
      listEl.appendChild(div);
    });
  }
  listEl.style.display = "block";
}

// חיפוש בכל האתרים (מנהל בלבד)
async function searchAllSites(query) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/admin_search_sites", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ search_term: query })
  });
  if (res.status === 401) { logout(); return null; }
  const data = res.ok ? await res.json() : [];
  return Array.isArray(data) ? data : [];
}

function approvalPill(status) {
  if (status === "pending") return '<span class="pill pill-pending">ממתין לאישור</span>';
  if (status === "approved") return '<span class="pill pill-approved">אושר</span>';
  if (status === "rejected") return '<span class="pill pill-rejected">נדחה</span>';
  return "-";
}

function csvEscape(val) {
  const str = String(val ?? "");
  if (str.includes('"') || str.includes(",") || str.includes("\n")) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function setMsg(id, text, isError) {
  const el = document.getElementById(id);
  el.style.color = isError ? "var(--danger)" : "var(--success)";
  el.textContent = text;
}

function parseItems(raw) {
  let items = raw;
  if (typeof items === "string") { try { items = JSON.parse(items); } catch (e) { items = []; } }
  return Array.isArray(items) ? items : [];
}
