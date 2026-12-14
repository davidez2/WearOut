// מסך אישור בקשות מיזוג ומחשוב

// === אישור בקשות מיזוג ומחשוב (מנהל בלבד) ===
let approvalSubs = [];

function openApprovalView() {
  if (!canApprove()) return;
  document.getElementById("homeBanner").classList.add("hidden");
  showView("approvalView");
  loadApprovals();
}

async function loadApprovals() {
  document.getElementById("approvalList").innerHTML = "";
  setMsg("approvalMsg", "טוען...");
  document.getElementById("approvalMsg").style.color = "var(--muted)";
  const res = await fetch(SUPABASE_URL + "/rest/v1/submissions?select=*&order=created_at.desc&limit=1000", { headers: authHeaders() });
  if (res.status === 401) { logout(); return; }
  if (!res.ok) { setMsg("approvalMsg", "שגיאה בטעינה: " + await res.text(), true); return; }
  approvalSubs = (await res.json())
    .map(sub => ({ ...sub, items: parseItems(sub.selected_items) }))
    .filter(sub => sub.items.some(i => i.approval_status));
  setMsg("approvalMsg", "");
  renderApprovals();
}

function renderApprovals() {
  const list = document.getElementById("approvalList");
  const showAll = document.getElementById("approvalShowAll").checked;
  list.innerHTML = "";
  let shown = 0;

  approvalSubs.forEach(sub => {
    const rows = sub.items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.approval_status
          && approvalCategories().includes(getItemCategory(item.item_id))
          && (showAll || item.approval_status === "pending"));
    if (!rows.length) return;
    shown++;

    const pendingIdx = rows.filter(r => r.item.approval_status === "pending").map(r => r.idx);
    const card = document.createElement("div");
    card.className = "card sub-card";

    const head = document.createElement("div");
    head.className = "section-header";
    const h = document.createElement("h2");
    h.textContent = (sub.site_name || "") + " (אתר " + sub.site_id + ")";
    head.appendChild(h);
    if (pendingIdx.length) {
      const all = document.createElement("button");
      all.className = "btn btn-success";
      all.textContent = "אשר את כל הממתינים (" + pendingIdx.length + ")";
      all.addEventListener("click", () => decideItems(sub.id, pendingIdx, "approved", ""));
      head.appendChild(all);
    }
    card.appendChild(head);

    const meta = document.createElement("div");
    meta.className = "sub-meta";
    meta.textContent = "הוגש ע״י " + (sub.submitter || sub.user_email || "-") + " בתאריך " + formatDateDDMMYYYY(sub.created_at) +
      (sub.notes ? " | הערות: " + sub.notes : "");
    card.appendChild(meta);

    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    const table = document.createElement("table");
    table.innerHTML = "<thead><tr><th>מקט</th><th>פריט</th><th>סוג</th><th>כמות</th><th>טבוע</th><th>מיקום</th><th>סיבת בלאי</th><th>החלטה</th></tr></thead>";
    const tbody = document.createElement("tbody");

    rows.forEach(({ item, idx }) => {
      const tr = document.createElement("tr");
      const qty = isValidBarcode(item.barcode) ? 1 : (Number(item.requested_qty) || 1);
      tr.innerHTML =
        "<td>" + escapeHtml(item.item_id) + "</td><td>" + escapeHtml(item.item_name || "") + "</td>" +
        "<td>" + CATEGORY_LABELS[getItemCategory(item.item_id)] + "</td><td>" + qty + "</td>" +
        "<td>" + (isValidBarcode(item.barcode) ? escapeHtml(item.barcode) : "-") + "</td>" +
        "<td>" + escapeHtml(item.ac_location || "-") + "</td><td>" + escapeHtml(item.wear_reason || "") + "</td>";
      const td = document.createElement("td");
      td.style.whiteSpace = "nowrap";
      if (item.approval_status === "pending") {
        const ok = document.createElement("button");
        ok.className = "btn btn-success btn-sm";
        ok.textContent = "אשר";
        ok.addEventListener("click", () => decideItems(sub.id, [idx], "approved", ""));
        const no = document.createElement("button");
        no.className = "btn btn-danger btn-sm";
        no.textContent = "סרב";
        no.addEventListener("click", () => {
          const reason = prompt("סיבת הסירוב (חובה):");
          if (reason === null) return;
          if (!reason.trim()) { alert("יש להזין סיבת סירוב."); return; }
          decideItems(sub.id, [idx], "rejected", reason.trim());
        });
        td.append(ok, no);
      } else {
        td.innerHTML = approvalPill(item.approval_status) +
          "<div style='font-size:0.8rem;color:var(--muted)'>" + escapeHtml(item.decided_by || "") +
          (item.reject_reason ? " - " + escapeHtml(item.reject_reason) : "") + "</div>";
      }
      tr.appendChild(td);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    wrap.appendChild(table);
    card.appendChild(wrap);
    list.appendChild(card);
  });

  if (!shown) {
    list.innerHTML = '<div class="card empty-msg">' + (showAll ? "אין בקשות מיזוג או מחשוב." : "אין פריטים הממתינים לאישור.") + "</div>";
  }
}

async function decideItems(subId, indexes, decision, reason) {
  setMsg("approvalMsg", "שומר...");
  document.getElementById("approvalMsg").style.color = "var(--muted)";

  // ההחלטה, שחרור הכמות ב-temp_amount והרשאות נאכפים בשרת (פונקציה ב-Supabase)
  const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/decide_submission_items", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      p_submission: subId,
      p_decisions: indexes.map(index => ({ index, decision, reason }))
    })
  });
  if (res.status === 401) { logout(); return; }
  if (!res.ok) {
    let msg = "";
    try { msg = (await res.json()).message; } catch (e) {}
    setMsg("approvalMsg", "השמירה נכשלה (ודא שהורצה התוכנית supabase_approvers.sql): " + (msg || res.status), true);
    return;
  }

  const result = await res.json();
  await loadApprovals();
  if (!result.changed) {
    setMsg("approvalMsg", "הפריט כבר טופל. הרשימה רועננה.", true);
  } else {
    setMsg("approvalMsg", decision === "approved" ? "הפריטים אושרו." : "הפריט נדחה והכמות שוחררה במלאי.");
  }
}
