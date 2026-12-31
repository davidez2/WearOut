// מסך הצגת בקשות וייצוא CSV

let flattenedRows = [];

let loadedSubmissionIds = [];

// === חלק הצגת בקשות (3 רשימות), ניקוי וייצוא CSV ===
function openRequestsView() {
  document.getElementById("homeBanner").classList.add("hidden");
  showView("requestsView");
  loadSubmissions();
}

async function loadSubmissions() {
  const msgEl = document.getElementById("reqStatusMsg");
  const clearBtn = document.getElementById("clearRequestsBtn");

  ["tbodyAc", "tbodyIt", "tbodyGeneral"].forEach(id => {
    document.getElementById(id).innerHTML = '<tr><td colspan="11" class="empty-msg">טוען בקשות מהשרת...</td></tr>';
  });
  ["exportAcBtn", "exportItBtn", "exportGenBtn"].forEach(id => {
    document.getElementById(id).disabled = true;
  });
  clearBtn.disabled = true;
  msgEl.textContent = "";

  const url = SUPABASE_URL + "/rest/v1/submissions?select=*&order=created_at.desc&limit=1000";
  const res = await fetch(url, { headers: authHeaders() });
  if (res.status === 401) { logout(); return; }

  if (!res.ok) {
    const errText = await res.text();
    ["tbodyAc", "tbodyIt", "tbodyGeneral"].forEach(id => {
      document.getElementById(id).innerHTML = '<tr><td colspan="11" class="empty-msg" style="color:red;">שגיאה בטעינה: ' + escapeHtml(errText) + '</td></tr>';
    });
    return;
  }

  const submissions = await res.json();
  flattenedRows = [];
  loadedSubmissionIds = [];

  (Array.isArray(submissions) ? submissions : []).forEach(sub => {
    if (sub.id !== undefined && sub.id !== null) {
      loadedSubmissionIds.push(sub.id);
    }

    let items = sub.selected_items;
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch (e) { items = []; }
    }
    if (!Array.isArray(items)) items = [];

    const dateStr = formatDateDDMMYYYY(sub.created_at);

    items.forEach(item => {
      const hasBarcode = isValidBarcode(item.barcode);
      const cleanBarcode = hasBarcode ? String(item.barcode).trim() : "";
      const amount = hasBarcode ? 1 : (Number(item.requested_qty) || 1);
      const mkt = item.item_id || "";

      flattenedRows.push({
        category: getItemCategory(mkt),
        subId: sub.id,
        siteName: sub.site_name || "",
        submitter: sub.submitter || sub.user_email || "",
        subNotes: sub.notes || "",
        mkt: mkt,
        tavua: cleanBarcode,
        machsan: sub.site_id || item.site_id || "",
        kamut: amount,
        taarich: dateStr,
        sug: "תעודה חדשה",
        status: "טיוטה",
        mis_teuda: "",
        sug_peula: "גריעת מלאי",
        approval: item.approval_status || "none",
        reject_reason: item.reject_reason || "",
        hearot: [item.wear_reason ? "סיבת בלאי: " + item.wear_reason : "", item.ac_location ? "מיקום: " + item.ac_location : "", sub.notes || ""].filter(Boolean).join(" | ")
      });
    });
  });

  clearBtn.disabled = !Array.isArray(submissions) || submissions.length === 0;

  if (Array.isArray(submissions) && submissions.length === 0) {
    msgEl.style.color = "var(--muted)";
    msgEl.textContent = "אין כרגע בקשות בלאי במערכת.";
  } else {
    msgEl.style.color = "var(--muted)";
    msgEl.textContent = "סה״כ נטענו " + flattenedRows.length + " שורות פריטים מתוך " + submissions.length + " בקשות.";
  }

  renderAllRequestTables();
}

// פריטי מחשוב/מיזוג מיוצאים רק לאחר אישור מנהל (בקשות ישנות ללא סטטוס נחשבות מאושרות)
const isExportable = r => r.approval === "none" || r.approval === "approved";

function getCategoryRows(category) {
  const q = document.getElementById("reqFilterInput").value.trim().toLowerCase();
  return flattenedRows.filter(r => {
    if (r.category !== category) return false;
    if (!q) return true;
    return (
      String(r.mkt).toLowerCase().includes(q) ||
      String(r.tavua).toLowerCase().includes(q) ||
      String(r.machsan).toLowerCase().includes(q) ||
      String(r.taarich).toLowerCase().includes(q) ||
      String(r.hearot).toLowerCase().includes(q) ||
      String(r.subId).toLowerCase().includes(q) ||
      String(r.siteName).toLowerCase().includes(q) ||
      String(r.submitter).toLowerCase().includes(q)
    );
  });
}

function renderSingleTable(tbodyId, badgeId, btnId, rows) {
  const tbody = document.getElementById(tbodyId);
  const badge = document.getElementById(badgeId);
  const btn = document.getElementById(btnId);

  badge.textContent = "(" + rows.length + " פריטים)";
  btn.disabled = !rows.some(isExportable);
  tbody.innerHTML = "";

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="11" class="empty-msg">אין פריטים ברשימה זו</td></tr>';
    return;
  }

  // שורת כותרת לכל בקשה, והפריטים שלה מתחתיה (הרשימה כבר ממוינת לפי בקשה)
  const perRequest = {};
  rows.forEach(r => { perRequest[r.subId] = (perRequest[r.subId] || 0) + 1; });
  let lastSub = null;

  rows.forEach(r => {
    if (r.subId !== lastSub) {
      lastSub = r.subId;
      const head = document.createElement("tr");
      head.className = "group-row";
      head.innerHTML = '<td colspan="11"><strong>בקשה מס׳ ' + escapeHtml(r.subId) + "</strong>" +
        " | אתר " + escapeHtml(r.machsan) + (r.siteName ? " - " + escapeHtml(r.siteName) : "") +
        " | הוגשה ע״י " + escapeHtml(r.submitter || "-") + " בתאריך " + escapeHtml(r.taarich) +
        " | " + perRequest[r.subId] + " פריטים" +
        (r.subNotes ? " | הערות: " + escapeHtml(r.subNotes) : "") + "</td>";
      tbody.appendChild(head);
    }
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td>" + escapeHtml(r.mkt) + "</td>" +
      "<td>" + (r.tavua ? '<span class="badge">' + escapeHtml(r.tavua) + '</span>' : "-") + "</td>" +
      "<td>" + escapeHtml(r.machsan) + "</td>" +
      "<td><strong>" + r.kamut + "</strong></td>" +
      "<td>" + escapeHtml(r.taarich) + "</td>" +
      "<td>" + escapeHtml(r.sug) + "</td>" +
      "<td>" + escapeHtml(r.status) + "</td>" +
      "<td>" + escapeHtml(r.mis_teuda) + "</td>" +
      "<td>" + escapeHtml(r.sug_peula) + "</td>" +
      "<td>" + escapeHtml(r.hearot) + "</td>" +
      "<td>" + approvalPill(r.approval) + (r.reject_reason ? "<div style='font-size:0.8rem;color:var(--muted)'>" + escapeHtml(r.reject_reason) + "</div>" : "") + "</td>";
    tbody.appendChild(tr);
  });
}

function renderAllRequestTables() {
  renderSingleTable("tbodyAc", "acCountBadge", "exportAcBtn", getCategoryRows("ac"));
  renderSingleTable("tbodyIt", "itCountBadge", "exportItBtn", getCategoryRows("it"));
  renderSingleTable("tbodyGeneral", "genCountBadge", "exportGenBtn", getCategoryRows("general"));
}

function exportCategoryCsv(category) {
  const rows = getCategoryRows(category).filter(isExportable);
  if (rows.length === 0) return;

  const filePrefixMap = {
    ac: "wearout_mizug",
    it: "wearout_michshuv",
    general: "wearout_general"
  };

  const headers = [
    "מקט",
    "טבוע",
    "מחסן",
    "כמות",
    "תאריך",
    "סוג",
    "סטאטוס",
    "מס תעודה",
    "סוג פעולה",
    "הערות"
  ];
  const lines = [headers.join(",")];

  rows.forEach(r => {
    lines.push([
      csvEscape(r.mkt),
      csvEscape(r.tavua),
      csvEscape(r.machsan),
      csvEscape(r.kamut),
      csvEscape(r.taarich),
      csvEscape(r.sug),
      csvEscape(r.status),
      csvEscape(r.mis_teuda),
      csvEscape(r.sug_peula),
      csvEscape(r.hearot)
    ].join(","));
  });

  const csvContent = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = (filePrefixMap[category] || "wearout") + "_" + today + ".csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function clearAllSubmissions() {
  if (!isAdmin()) return;
  if (!confirm("האם אתה בטוח שברצונך למחוק ולנקות את כל בקשות הבלאי מהרשימה? פעולה זו אינה הפיכה.")) {
    return;
  }

  const clearBtn = document.getElementById("clearRequestsBtn");
  const msgEl = document.getElementById("reqStatusMsg");
  clearBtn.disabled = true;
  msgEl.style.color = "var(--text)";
  msgEl.textContent = "מנקה בקשות...";

  // מחיקה לפי רשימת ה-IDs שנטענו (או לפי created_at לא ריק אם אין עמודת id)
  let deleteUrl = SUPABASE_URL + "/rest/v1/submissions?created_at=not.is.null";
  if (loadedSubmissionIds.length > 0) {
    deleteUrl = SUPABASE_URL + "/rest/v1/submissions?id=in.(" + loadedSubmissionIds.join(",") + ")";
  }

  const res = await fetch(deleteUrl, {
    method: "DELETE",
    headers: { ...authHeaders(), "Prefer": "return=minimal" }
  });

  if (!res.ok) {
    const errText = await res.text();
    msgEl.style.color = "var(--danger)";
    msgEl.textContent = "שגיאה בניקוי הבקשות (ודא שקיימת הרשאת DELETE ב-Supabase): " + errText;
    clearBtn.disabled = false;
    return;
  }

  flattenedRows = [];
  loadedSubmissionIds = [];
  renderAllRequestTables();
  msgEl.style.color = "var(--success)";
  msgEl.textContent = "כל בקשות הבלאי נוקו בהצלחה.";
}
