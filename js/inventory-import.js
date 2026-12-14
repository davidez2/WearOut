// מסך טעינת מלאי מקובץ CSV (מנהל)

// === טעינת מלאי מקובץ CSV (מנהל בלבד) ===
const IMPORT_FIELDS = [
  { key: "site_id", label: "מספר אתר", required: true, numeric: true, aliases: ["מספראתר", "מסאתר", "אתר", "מחסן"] },
  { key: "item_id", label: "מק״ט", required: true, numeric: true, aliases: ["מקט", "קודפריט"] },
  { key: "total_amount", label: "כמות במלאי", required: true, numeric: true, aliases: ["כמות", "כמותבמלאי", "סהככמות", "יתרה"] },
  { key: "item_name", label: "שם פריט", aliases: ["שםפריט", "תאורפריט", "תיאורפריט", "תאור", "תיאור"] },
  { key: "barcode", label: "ברקוד / טבוע", aliases: ["ברקוד", "טבוע", "מספרטבוע", "מסטבוע", "סריאלי"] },
  { key: "site_name", label: "שם אתר", aliases: ["שםאתר", "שםמחסן", "תאוראתר", "תיאוראתר"] },
  { key: "temp_amount", label: "כמות זמנית", numeric: true, aliases: ["כמותזמנית"] },
  { key: "fixed_amount", label: "כמות קבועה", numeric: true, aliases: ["כמותקבועה"] },
  { key: "price", label: "מחיר", numeric: true, aliases: ["מחיר", "מחיריחידה"] },
  { key: "value", label: "שווי", numeric: true, aliases: ["שווי", "ערך"] }
];

const BACKUP_COLUMNS = ["id", "item_id", "item_name", "barcode", "site_id", "site_name", "temp_amount", "fixed_amount", "total_amount", "price", "value"];

let csvHeader = [];

let csvRows = [];

let importRows = [];

let importBusy = false;

function openImportView() {
  if (!isAdmin()) return;
  document.getElementById("homeBanner").classList.add("hidden");
  if (!importBusy) resetImport();
  showView("importView");
}

function resetImport() {
  csvHeader = [];
  csvRows = [];
  importRows = [];
  document.getElementById("csvFile").value = "";
  document.getElementById("importSetup").classList.add("hidden");
  document.querySelector('input[name="importMode"][value="sites"]').checked = true;
  setMsg("importMsg", "");
  setMsg("importResult", "");
}

// קבצי Excel בעברית נשמרים לרוב ב-Windows-1255 ולא ב-UTF-8
function decodeCsv(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder("utf-16le").decode(buffer);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch (e) {
    return new TextDecoder("windows-1255").decode(buffer);
  }
}

function parseCsv(text) {
  const firstLine = text.split(/\r?\n/, 1)[0];
  const delim = [",", ";", "\t"].reduce((best, d) =>
    firstLine.split(d).length > firstLine.split(best).length ? d : best, ",");
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && field === "") {
      quoted = true;
    } else if (c === delim) {
      row.push(field); field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row);
      row = []; field = "";
    } else {
      field += c;
    }
  }
  if (quoted) throw new Error("יש בקובץ מרכאות שלא נסגרו.");
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const normalizeHeader = h => String(h).toLowerCase().replace(/["'״׳.\s_\-]/g, "");

document.getElementById("csvFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  document.getElementById("importSetup").classList.add("hidden");
  setMsg("importMsg", "");
  setMsg("importResult", "");
  if (!file) return;
  try {
    const rows = parseCsv(decodeCsv(await file.arrayBuffer()).replace(/^﻿/, ""));
    csvHeader = (rows.shift() || []).map(h => h.trim());
    // שומרים את מספר השורה המקורי להודעות שגיאה
    csvRows = rows.map((cells, i) => ({ cells, line: i + 2 })).filter(r => r.cells.some(c => c.trim() !== ""));
    if (!csvRows.length) throw new Error("הקובץ ריק או שאין בו שורות נתונים.");
    renderMapping();
    document.getElementById("importSetup").classList.remove("hidden");
    validateImport();
  } catch (err) {
    setMsg("importMsg", err.message, true);
  }
});

function renderMapping() {
  const grid = document.getElementById("mappingGrid");
  const normalized = csvHeader.map(normalizeHeader);
  grid.innerHTML = "";
  IMPORT_FIELDS.forEach(f => {
    const box = document.createElement("div");
    const label = document.createElement("label");
    label.textContent = f.label + (f.required ? " *" : "");
    const select = document.createElement("select");
    select.id = "map_" + f.key;
    select.add(new Option("— לא קיים בקובץ —", ""));
    csvHeader.forEach((h, i) => select.add(new Option(h || "עמודה " + (i + 1), String(i))));
    const names = [f.key, ...f.aliases].map(normalizeHeader);
    const match = names.map(n => normalized.indexOf(n)).find(i => i >= 0);
    if (match !== undefined) select.value = String(match);
    select.addEventListener("change", validateImport);
    label.htmlFor = select.id;
    box.append(label, select);
    grid.appendChild(box);
  });
}

function cleanValue(field, raw) {
  let v = String(raw ?? "").trim();
  if (v === "") return { value: null };
  // Excel הופך מספרים ארוכים לכתיב מדעי ומאבד ספרות
  if ((field.numeric || field.key === "barcode") && /^\d+(\.\d+)?e\+\d+$/i.test(v)) {
    return { error: "מספר בכתיב מדעי (" + v + "). עצב את העמודה כטקסט ושמור שוב" };
  }
  if (field.numeric) {
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, "");
    v = v.replace(/₪/g, "").trim();
    if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(v)) return { error: "ערך לא מספרי: " + raw };
  }
  return { value: v };
}

function validateImport() {
  const mapped = IMPORT_FIELDS
    .map(f => ({ ...f, col: document.getElementById("map_" + f.key).value }))
    .filter(f => f.col !== "");
  const missing = IMPORT_FIELDS.filter(f => f.required && !mapped.some(m => m.key === f.key));
  const errors = [];
  importRows = [];

  if (missing.length) {
    errors.push("חסרה התאמה לעמודות חובה: " + missing.map(f => f.label).join(", "));
  } else {
    csvRows.forEach(({ cells, line }) => {
      const row = {};
      mapped.forEach(f => {
        const res = cleanValue(f, cells[Number(f.col)]);
        if (res.error) errors.push("שורה " + line + ", " + f.label + ": " + res.error);
        else if (res.value === null && f.required) errors.push("שורה " + line + ": חסר " + f.label);
        row[f.key] = res.value ?? null;
      });
      importRows.push(row);
    });
  }

  const emptied = IMPORT_FIELDS.filter(f => !f.required && !["temp_amount", "site_name"].includes(f.key) && !mapped.some(m => m.key === f.key));
  document.getElementById("mappingNote").textContent =
    (emptied.length ? "עמודות שלא הותאמו יישארו ריקות בשורות שנטענות: " + emptied.map(f => f.label).join(", ") + ". " : "") +
    "כמות זמנית ושם אתר שלא הותאמו נשמרים מהמלאי הקיים.";

  document.getElementById("importSummary").textContent =
    csvRows.length + " שורות בקובץ, " + (missing.length ? 0 : new Set(importRows.map(r => Number(r.site_id))).size) + " אתרים.";
  const errBox = document.getElementById("importErrors");
  errBox.innerHTML = errors.slice(0, 8).map(escapeHtml).join("<br>") +
    (errors.length > 8 ? "<br>ועוד " + (errors.length - 8) + " שגיאות." : "");

  document.getElementById("previewTable").innerHTML =
    "<thead><tr>" + mapped.map(f => "<th>" + escapeHtml(f.label) + "</th>").join("") + "</tr></thead><tbody>" +
    csvRows.slice(0, 5).map(r => "<tr>" + mapped.map(f => "<td>" + escapeHtml(r.cells[Number(f.col)] ?? "") + "</td>").join("") + "</tr>").join("") +
    "</tbody>";

  document.getElementById("importBtn").disabled = importBusy || errors.length > 0;
  setMsg("importResult", "");
}

async function runImport() {
  if (!isAdmin() || importBusy || !importRows.length) return;
  const mode = document.querySelector('input[name="importMode"]:checked').value;
  const rows = importRows;
  const sites = new Set(rows.map(r => Number(r.site_id))).size;
  const question = mode === "all"
    ? "כל המלאי הקיים יימחק ויוחלף ב-" + rows.length + " שורות מהקובץ (" + sites + " אתרים). להמשיך?"
    : "המלאי של " + sites + " אתרים יוחלף ב-" + rows.length + " שורות מהקובץ. להמשיך?";
  if (!confirm(question)) return;

  importBusy = true;
  const btn = document.getElementById("importBtn");
  const fileInput = document.getElementById("csvFile");
  btn.disabled = true;
  fileInput.disabled = true;
  const batchId = crypto.randomUUID();

  const failure = async (res) => {
    const text = await res.text();
    try { return JSON.parse(text).message || text; } catch (e) { return text; }
  };

  let outcomeUnknown = false;
  try {
    for (let i = 0; i < rows.length; i += 1000) {
      setMsg("importResult", "מעלה שורות... " + Math.min(i + 1000, rows.length) + " / " + rows.length);
      const res = await fetch(SUPABASE_URL + "/rest/v1/inventory_import", {
        method: "POST",
        headers: { ...authHeaders(), "Prefer": "return=minimal" },
        body: JSON.stringify(rows.slice(i, i + 1000).map((data, j) => ({ batch_id: batchId, row_num: i + j + 1, data })))
      });
      if (!res.ok) throw new Error(await failure(res));
    }

    setMsg("importResult", "מעדכן את המלאי...");
    outcomeUnknown = true; // אם התקשורת תיפול כאן, לא ידוע אם העדכון בוצע
    const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/admin_apply_inventory", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ p_batch: batchId, p_mode: mode, p_expected: rows.length })
    });
    if (!res.ok) { outcomeUnknown = false; throw new Error(await failure(res)); }
    const result = await res.json();
    setMsg("importResult", "הטעינה הושלמה: " + result.inserted + " שורות נטענו, " + result.deleted + " שורות קודמות הוחלפו, " + result.sites + " אתרים.");
    importRows = [];
  } catch (err) {
    setMsg("importResult", (outcomeUnknown
      ? "התקשורת נותקה בזמן העדכון. בדוק את המלאי לפני טעינה חוזרת: "
      : "הטעינה נכשלה, המלאי לא עודכן: ") + err.message, true);
    if (session) {
      fetch(SUPABASE_URL + "/rest/v1/inventory_import?batch_id=eq." + batchId, { method: "DELETE", headers: authHeaders() }).catch(() => {});
    }
    btn.disabled = false;
  } finally {
    importBusy = false;
    fileInput.disabled = false;
  }
}

async function downloadInventoryBackup() {
  if (!isAdmin()) return;
  const btn = document.getElementById("backupBtn");
  btn.disabled = true;
  setMsg("importMsg", "מכין גיבוי...");
  try {
    const all = [];
    // Supabase מגביל את מספר השורות בכל קריאה, לכן קוראים בדפים עד שמתקבל דף ריק
    while (true) {
      const res = await fetch(SUPABASE_URL + "/rest/v1/inventory?select=*&order=id&limit=1000&offset=" + all.length, { headers: authHeaders() });
      if (res.status === 401) { logout(); return; }
      if (!res.ok) throw new Error(await res.text());
      const page = await res.json();
      if (!page.length) break;
      all.push(...page);
    }
    const lines = [BACKUP_COLUMNS.join(",")].concat(all.map(r => BACKUP_COLUMNS.map(c => csvEscape(r[c])).join(",")));
    const url = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "inventory_backup_" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMsg("importMsg", "הגיבוי הורד: " + all.length + " שורות.");
  } catch (err) {
    setMsg("importMsg", "הגיבוי נכשל: " + err.message, true);
  } finally {
    btn.disabled = false;
  }
}
