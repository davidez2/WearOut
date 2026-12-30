// מסך יומן פעילות (מנהל בלבד, קריאה בלבד)

const AUDIT_LABELS = {
  user_created: "משתמש נוצר",
  role_changed: "שינוי תפקיד",
  site_assigned: "שיוך אתר",
  site_removed: "הסרת אתר",
  request_created: "בקשה נוצרה",
  items_decided: "החלטה על פריטים",
  requests_deleted: "בקשות נמחקו",
  inventory_inserted: "מלאי נטען",
  inventory_deleted: "שורות מלאי נמחקו"
};

let auditRows = [];

function openAuditView() {
  if (!isAdmin()) return;
  document.getElementById("homeBanner").classList.add("hidden");
  showView("auditView");
  loadAudit();
}

async function loadAudit() {
  setMsg("auditMsg", "טוען...");
  document.getElementById("auditMsg").style.color = "var(--muted)";
  const res = await fetch(SUPABASE_URL + "/rest/v1/audit_log?select=*&order=id.desc&limit=500", { headers: authHeaders() });
  if (res.status === 401) { logout(); return; }
  if (!res.ok) { setMsg("auditMsg", "שגיאה בטעינה (ודא שהורצה התוכנית supabase_hardening.sql): " + await res.text(), true); return; }
  auditRows = await res.json();
  setMsg("auditMsg", "");
  renderAudit();
}

function formatAuditDetails(d) {
  if (d === null || d === undefined) return "";
  return typeof d === "string" ? d : JSON.stringify(d);
}

function renderAudit() {
  const q = document.getElementById("auditFilter").value.trim().toLowerCase();
  const tbody = document.getElementById("tbodyAudit");
  tbody.innerHTML = "";
  const rows = auditRows.filter(r => !q ||
    ((r.actor_email || "") + " " + (AUDIT_LABELS[r.action] || r.action) + " " + (r.target || "") + " " + formatAuditDetails(r.details)).toLowerCase().includes(q));
  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-msg">אין רשומות</td></tr>';
    return;
  }
  rows.forEach(r => {
    const d = new Date(r.created_at);
    const when = formatDateDDMMYYYY(d) + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td style='white-space:nowrap'>" + escapeHtml(when) + "</td>" +
      "<td>" + escapeHtml(r.actor_email || "מערכת") + "</td>" +
      "<td>" + escapeHtml(AUDIT_LABELS[r.action] || r.action) + "</td>" +
      "<td>" + escapeHtml(r.target || "") + "</td>" +
      "<td dir='ltr' style='text-align:left; font-size:0.8rem'>" + escapeHtml(formatAuditDetails(r.details)) + "</td>";
    tbody.appendChild(tr);
  });
}
