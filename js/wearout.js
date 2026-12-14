// מסך יצירת בקשת בלאי

let currentSite = null;

let siteItems = [];

let selectedItems = new Map();

let searchTimeout = null;

let mySites = [];

function getAvailableStock(item) {
  const val = Number(item.total_amount);
  if (isNaN(val) || val < 0) return 0;
  return Math.floor(val);
}

// כל קטגוריה (רגיל / מיזוג / מחשוב) היא בקשה נפרדת
function itemGroup(item) { return getItemCategory(item.item_id); }
const GROUP_NAMES = { general: "פריטים רגילים", ac: "פריטי מיזוג", it: "פריטי מחשוב" };

function isCategoryConflict(item) {
  if (selectedItems.size === 0) return false;
  return itemGroup(selectedItems.values().next().value) !== itemGroup(item);
}

function openWearoutView() {
  document.getElementById("homeBanner").classList.add("hidden");
  currentSite = null;
  siteItems = [];
  selectedItems.clear();
  document.getElementById("siteSearch").value = "";
  document.getElementById("selectedSiteBadge").style.display = "none";
  document.getElementById("itemFilter").value = "";
  document.getElementById("itemFilter").disabled = true;
  document.getElementById("availableCount").textContent = "0 פריטים";
  document.getElementById("availableList").innerHTML = '<div class="empty-msg">בחר אתר למעלה כדי להציג את הפריטים שלו</div>';
  document.getElementById("notes").value = "";
  document.getElementById("statusMsg").textContent = "";
  renderSelectedItems();
  autocompleteList.style.display = "none";
  showView("wearoutView");
  if (!isAdmin()) loadMySites();
}

// === חלק יצירת בקשת בלאי ===
const siteSearchInput = document.getElementById("siteSearch");

const autocompleteList = document.getElementById("autocompleteList");

const selectedSiteBadge = document.getElementById("selectedSiteBadge");

const availableList = document.getElementById("availableList");

const selectedZone = document.getElementById("selectedZone");

const itemFilterInput = document.getElementById("itemFilter");

// משתמש רגיל: רק האתרים ששויכו אליו
async function loadMySites() {
  const url = SUPABASE_URL + "/rest/v1/user_sites?select=site_id,site_name&order=site_id&user_id=eq." + encodeURIComponent(session.user.id);
  const res = await fetch(url, { headers: authHeaders() });
  if (res.status === 401) { logout(); return; }
  mySites = res.ok ? await res.json() : [];
  const statusMsg = document.getElementById("statusMsg");
  if (!res.ok || mySites.length === 0) {
    statusMsg.style.color = "var(--danger)";
    statusMsg.textContent = res.ok ? "לא שויכו אליך אתרים. פנה למנהל המערכת." : "שגיאה בטעינת רשימת האתרים.";
  }
}

function showMySites() {
  const q = currentSite ? "" : siteSearchInput.value.trim().toLowerCase();
  const matches = mySites.filter(s =>
    String(s.site_id).toLowerCase().includes(q) || String(s.site_name).toLowerCase().includes(q));
  renderSiteOptions(autocompleteList, matches, selectSite, "לא נמצאו אתרים");
}

siteSearchInput.addEventListener("focus", () => { if (!isAdmin()) showMySites(); });

siteSearchInput.addEventListener("input", () => {
  const query = siteSearchInput.value.trim();
  clearTimeout(searchTimeout);
  if (!isAdmin()) {
    const q = query.toLowerCase();
    renderSiteOptions(autocompleteList, mySites.filter(s =>
      String(s.site_id).toLowerCase().includes(q) || String(s.site_name).toLowerCase().includes(q)),
      selectSite, "לא נמצאו אתרים");
    return;
  }
  if (!query) { autocompleteList.style.display = "none"; return; }

  searchTimeout = setTimeout(async () => {
    const data = await searchAllSites(query);
    if (data) renderSiteOptions(autocompleteList, data, selectSite, "לא נמצאו אתרים");
  }, 250);
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrapper")) {
    autocompleteList.style.display = "none";
    document.getElementById("adminAutocompleteList").style.display = "none";
  }
});

async function selectSite(site) {
  currentSite = site;
  autocompleteList.style.display = "none";
  siteSearchInput.value = site.site_id + " - " + (site.site_name || "");
  selectedSiteBadge.style.display = "block";
  selectedSiteBadge.textContent = "אתר נבחר: " + (site.site_name || "") + " (מספר אתר: " + site.site_id + ")";

  selectedItems.clear();
  renderSelectedItems();
  availableList.innerHTML = '<div class="empty-msg">טוען פריטים...</div>';
  itemFilterInput.disabled = true;
  itemFilterInput.value = "";

  const url = SUPABASE_URL + "/rest/v1/inventory?site_id=eq." + encodeURIComponent(site.site_id) + "&limit=2000";
  const res = await fetch(url, { headers: authHeaders() });
  if (res.status === 401) { logout(); return; }
  const data = await res.json();

  siteItems = (Array.isArray(data) ? data : []).map((item, idx) => ({
    ...item, _uid: item.site_id + "_" + item.item_id + "_" + idx
  }));

  itemFilterInput.disabled = false;
  renderAvailableItems();
}

itemFilterInput.addEventListener("input", renderAvailableItems);

function renderAvailableItems() {
  const filter = itemFilterInput.value.trim().toLowerCase();
  const filtered = siteItems.filter(item => {
    if (selectedItems.has(item._uid)) return false;
    if (!filter) return true;
    return (
      String(item.item_id || "").toLowerCase().includes(filter) ||
      String(item.barcode || "").toLowerCase().includes(filter) ||
      String(item.item_name || "").toLowerCase().includes(filter)
    );
  });

  document.getElementById("availableCount").textContent = filtered.length + " פריטים";
  availableList.innerHTML = "";
  if (filtered.length === 0) {
    availableList.innerHTML = '<div class="empty-msg">אין פריטים להצגה</div>';
    return;
  }

  filtered.forEach(item => {
    const stock = getAvailableStock(item);
    const noStock = stock <= 0;
    const conflict = !noStock && isCategoryConflict(item);
    const isOutOfStock = noStock || conflict;

    const card = document.createElement("div");
    card.className = "item-card" + (isOutOfStock ? " out-of-stock" : "");
    card.draggable = !isOutOfStock;

    const titleDiv = document.createElement("div");
    titleDiv.className = "item-title";
    titleDiv.textContent = item.item_name || "ללא שם פריט";

    const metaDiv = document.createElement("div");
    metaDiv.className = "item-meta";
    metaDiv.innerHTML =
      "<span><strong>מק״ט:</strong> " + escapeHtml(item.item_id || "-") + "</span>" +
      "<span><strong>ברקוד:</strong> " + (isValidBarcode(item.barcode) ? escapeHtml(item.barcode) : "-") + "</span>" +
      "<span><strong>במלאי:</strong> " + stock + "</span>";

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "item-actions";

    const hintSpan = document.createElement("span");
    hintSpan.style.fontSize = "0.8rem";
    hintSpan.style.color = isOutOfStock ? "var(--danger)" : "#64748b";
    hintSpan.textContent = noStock ? "אין מלאי זמין באתר"
      : conflict ? "לא ניתן לשלב " + GROUP_NAMES[itemGroup(item)] + " בבקשה עם " + GROUP_NAMES[itemGroup(selectedItems.values().next().value)]
      : "גרור או לחץ";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-add";
    addBtn.textContent = "+ הוסף";
    addBtn.disabled = isOutOfStock;
    if (!isOutOfStock) {
      addBtn.addEventListener("click", () => addItem(item._uid));
      card.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", item._uid));
    }

    actionsDiv.appendChild(hintSpan);
    actionsDiv.appendChild(addBtn);

    card.appendChild(titleDiv);
    card.appendChild(metaDiv);
    card.appendChild(actionsDiv);
    availableList.appendChild(card);
  });
}

selectedZone.addEventListener("dragover", (e) => { e.preventDefault(); selectedZone.classList.add("drag-over"); });

selectedZone.addEventListener("dragleave", () => selectedZone.classList.remove("drag-over"));

selectedZone.addEventListener("drop", (e) => {
  e.preventDefault();
  selectedZone.classList.remove("drag-over");
  const uid = e.dataTransfer.getData("text/plain");
  if (uid) addItem(uid);
});

function addItem(uid) {
  const item = siteItems.find(i => i._uid === uid);
  if (!item || selectedItems.has(uid)) return;
  const stock = getAvailableStock(item);
  if (stock <= 0 || isCategoryConflict(item)) return;

  selectedItems.set(uid, { ...item, requested_qty: 1 });
  renderAvailableItems();
  renderSelectedItems();
}

function removeItem(uid) {
  selectedItems.delete(uid);
  renderAvailableItems();
  renderSelectedItems();
}

function needsLocation(item) { return getItemCategory(item.item_id) === "ac"; }

function hasAllReasons() {
  return Array.from(selectedItems.values()).every(i =>
    String(i.wear_reason || "").trim() !== "" &&
    (!needsLocation(i) || String(i.ac_location || "").trim() !== ""));
}

function updateSubmitState() {
  document.getElementById("submitBtn").disabled = selectedItems.size === 0 || !hasAllReasons();
}

function renderSelectedItems() {
  document.getElementById("selectedCount").textContent = selectedItems.size + " נבחרו";
  updateSubmitState();
  const hasSpecial = Array.from(selectedItems.values()).some(i => itemGroup(i) !== "general");
  document.getElementById("approvalNote").textContent = hasSpecial
    ? "פריטי מחשוב ומיזוג בבקשה זו יועברו לאישור מנהל." : "";
  selectedZone.innerHTML = "";

  if (selectedItems.size === 0) {
    selectedZone.innerHTML = '<div class="empty-msg">גרור פריטים לכאן (או לחץ "+ הוסף")</div>';
    return;
  }

  selectedItems.forEach((item, uid) => {
    const card = document.createElement("div");
    card.className = "item-card in-selected";
    const hasBarcode = isValidBarcode(item.barcode);
    const stock = getAvailableStock(item);
    const maxQty = hasBarcode ? 1 : stock;

    if (item.requested_qty > maxQty) {
      item.requested_qty = maxQty;
    }

    const titleDiv = document.createElement("div");
    titleDiv.className = "item-title";
    titleDiv.textContent = item.item_name || "ללא שם פריט";

    const metaDiv = document.createElement("div");
    metaDiv.className = "item-meta";
    metaDiv.innerHTML =
      "<span><strong>מק״ט:</strong> " + escapeHtml(item.item_id || "-") + "</span>" +
      "<span><strong>ברקוד:</strong> " + (hasBarcode ? escapeHtml(item.barcode) : "-") + "</span>" +
      "<span><strong>מקסימום זמין:</strong> " + maxQty + "</span>";

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "item-actions";

    const qtyBox = document.createElement("div");
    qtyBox.className = "qty-box";

    const qtyLabel = document.createElement("label");
    qtyLabel.textContent = hasBarcode ? "כמות (סריאלי):" : "כמות (עד " + maxQty + "):";

    const qtyInput = document.createElement("input");
    qtyInput.type = "number";
    qtyInput.min = "1";
    qtyInput.max = String(maxQty);
    qtyInput.value = hasBarcode ? "1" : String(item.requested_qty);

    if (hasBarcode || maxQty <= 1) {
      qtyInput.disabled = true;
      item.requested_qty = 1;
    } else {
      qtyInput.addEventListener("input", (e) => {
        const raw = e.target.value;
        if (raw === "") return;
        let val = parseInt(raw, 10);
        if (isNaN(val) || val < 1) {
          val = 1;
          e.target.value = "1";
        } else if (val > maxQty) {
          val = maxQty;
          e.target.value = String(maxQty);
        }
        item.requested_qty = val;
      });
      qtyInput.addEventListener("blur", (e) => {
        let val = parseInt(e.target.value, 10);
        if (isNaN(val) || val < 1) val = 1;
        if (val > maxQty) val = maxQty;
        e.target.value = String(val);
        item.requested_qty = val;
      });
    }

    qtyBox.appendChild(qtyLabel);
    qtyBox.appendChild(qtyInput);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn btn-remove";
    removeBtn.textContent = "הסר";
    removeBtn.addEventListener("click", () => removeItem(uid));

    actionsDiv.appendChild(qtyBox);
    actionsDiv.appendChild(removeBtn);

    card.appendChild(titleDiv);
    card.appendChild(metaDiv);
    card.appendChild(actionsDiv);

    const reasonBox = document.createElement("div");
    reasonBox.className = "reason-box";
    const reasonLabel = document.createElement("label");
    reasonLabel.textContent = "סיבת בלאי (חובה) *";
    const reasonInput = document.createElement("input");
    reasonInput.type = "text";
    reasonInput.required = true;
    reasonInput.placeholder = "לדוגמה: תקלה שאינה ניתנת לתיקון";
    reasonInput.value = item.wear_reason || "";
    reasonInput.classList.toggle("invalid", reasonInput.value.trim() === "");
    reasonInput.addEventListener("input", () => {
      item.wear_reason = reasonInput.value;
      reasonInput.classList.toggle("invalid", reasonInput.value.trim() === "");
      updateSubmitState();
    });
    reasonBox.append(reasonLabel, reasonInput);
    card.appendChild(reasonBox);

    if (needsLocation(item)) {
      const locBox = document.createElement("div");
      locBox.className = "reason-box";
      const locLabel = document.createElement("label");
      locLabel.textContent = "מיקום המזגן (חובה) *";
      const locInput = document.createElement("input");
      locInput.type = "text";
      locInput.required = true;
      locInput.placeholder = "לדוגמה: כיתה ב2, קומה 1";
      locInput.value = item.ac_location || "";
      locInput.classList.toggle("invalid", locInput.value.trim() === "");
      locInput.addEventListener("input", () => {
        item.ac_location = locInput.value;
        locInput.classList.toggle("invalid", locInput.value.trim() === "");
        updateSubmitState();
      });
      locBox.append(locLabel, locInput);
      card.appendChild(locBox);
    }
    selectedZone.appendChild(card);
  });
}

document.getElementById("submitBtn").addEventListener("click", async () => {
  const btn = document.getElementById("submitBtn");
  const statusMsg = document.getElementById("statusMsg");
  if (!hasAllReasons()) {
    statusMsg.style.color = "var(--danger)";
    statusMsg.textContent = "יש להזין סיבת בלאי לכל פריט, ומיקום לכל מזגן.";
    return;
  }
  btn.disabled = true;
  statusMsg.style.color = "var(--text)";
  statusMsg.textContent = "שומר בקשה ומעדכן כמות זמנית במלאי...";

  const submitterName = session.user?.user_metadata?.full_name || session.user?.email || "";
  const itemsList = Array.from(selectedItems.values()).map(({ _uid, ...rest }) => {
    const hasBarcode = isValidBarcode(rest.barcode);
    const maxQty = getAvailableStock(rest);
    const safeQty = hasBarcode ? 1 : Math.min(Math.max(1, Number(rest.requested_qty) || 1), maxQty);
    return {
      ...rest,
      wear_reason: String(rest.wear_reason).trim(),
      ac_location: needsLocation(rest) ? String(rest.ac_location).trim() : undefined,
      approval_status: getItemCategory(rest.item_id) === "general" ? undefined : "pending",
      requested_qty: safeQty
    };
  });

  const res = await fetch(SUPABASE_URL + "/rest/v1/submissions", {
    method: "POST",
    headers: { ...authHeaders(), "Prefer": "return=minimal" },
    body: JSON.stringify([{
      site_id: String(currentSite.site_id),
      site_name: currentSite.site_name || "",
      submitter: submitterName,
      user_email: session.user?.email || "",
      notes: document.getElementById("notes").value.trim(),
      selected_items: itemsList
    }])
  });

  if (!res.ok) {
    const errText = await res.text();
    statusMsg.style.color = "var(--danger)";
    statusMsg.textContent = "שגיאה בשמירת הבקשה: " + errText;
    btn.disabled = false;
    return;
  }

  const needsApproval = itemsList.some(i => i.approval_status);
  let tempUpdateErrors = [];
  for (const item of itemsList) {
    const currentTemp = Number(item.temp_amount) || 0;
    const newTemp = currentTemp + item.requested_qty;

    // עדכון השורה המדויקת לפי id
    const patchUrl = SUPABASE_URL + "/rest/v1/inventory?id=eq." + encodeURIComponent(item.id);

    const patchRes = await fetch(patchUrl, {
      method: "PATCH",
      headers: { ...authHeaders(), "Prefer": "return=representation" },
      body: JSON.stringify({ temp_amount: newTemp })
    });

    if (!patchRes.ok) {
      const patchErr = await patchRes.text();
      tempUpdateErrors.push(item.item_id + ": " + patchErr);
    } else if ((await patchRes.json()).length === 0) {
      tempUpdateErrors.push(item.item_id + ": לא עודכנה אף שורה");
    }
  }

  // יצירת טופס PDF והורדתו למחשב
  statusMsg.textContent = "יוצר טופס PDF...";
  let pdfError = null;
  let pdfCount = 0;
  try {
    pdfCount = await downloadWearoutPdf(currentSite, itemsList, submitterName);
  } catch (err) {
    pdfError = err.message || String(err);
  }

  selectedItems.clear();
  const banner = document.getElementById("homeBanner");
  banner.classList.remove("hidden");
  const problems = [];
  if (tempUpdateErrors.length > 0) problems.push("חלק מעדכוני temp_amount נכשלו (בדוק הרשאת UPDATE ב-Supabase)");
  if (pdfError) problems.push("יצירת טופס ה-PDF נכשלה: " + pdfError);
  if (problems.length > 0) {
    banner.style.background = "#fef9c3";
    banner.style.borderColor = "#fde047";
    banner.style.color = "#854d0e";
    banner.textContent = "בקשת הבלאי נשמרה, אך " + problems.join(". ") + ".";
  } else {
    banner.style.background = "#dcfce7";
    banner.style.borderColor = "#86efac";
    banner.style.color = "#166534";
    banner.textContent = "בקשת הבלאי נוצרה בהצלחה, " + (pdfCount > 1 ? pdfCount + " טפסי PDF (אחד לכל קבוצה) הורדו" : "טופס ה-PDF הורד") + " למחשב ועמודת temp_amount עודכנה במלאי!" + (needsApproval ? " פריטי המחשוב/המיזוג הועברו לאישור מנהל." : "");
  }
  showView("homeView");
});
