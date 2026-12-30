// יצירת טופס בלאי PDF

// === טופס בלאי PDF (הורדה למחשב) ===
const FORM_LOGO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4QLsRXhpZgAATU0AKgAAAAgABAE7AAIAAAAQAAABSodpAAQAAAABAAABWpydAAEAAAASAAAC0uocAAcAAAEMAAAAPgAAAAAc6gAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA16HXoteoINeb15XXlNecAAAFkAMAAgAAABQAAAKokAQAAgAAABQAAAK8kpEAAgAAAAM0MwAAkpIAAgAAAAM0MwAA6hwABwAAAQwAAAGcAAAAABzqAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAyMDI0OjAyOjEzIDE1OjU3OjM4ADIwMjQ6MDI6MTMgMTU6NTc6MzgAAADhBeIF6AUgANsF1QXUBdwFAAD/4QQiaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wLwA8P3hwYWNrZXQgYmVnaW49J++7vycgaWQ9J1c1TTBNcENlaGlIenJlU3pOVGN6a2M5ZCc/Pg0KPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyI+PHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj48cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0idXVpZDpmYWY1YmRkNS1iYTNkLTExZGEtYWQzMS1kMzNkNzUxODJmMWIiIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIvPjxyZGY6RGVzY3JpcHRpb24gcmRmOmFib3V0PSJ1dWlkOmZhZjViZGQ1LWJhM2QtMTFkYS1hZDMxLWQzM2Q3NTE4MmYxYiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIj48eG1wOkNyZWF0ZURhdGU+MjAyNC0wMi0xM1QxNTo1NzozOC40MzI8L3htcDpDcmVhdGVEYXRlPjwvcmRmOkRlc2NyaXB0aW9uPjxyZGY6RGVzY3JpcHRpb24gcmRmOmFib3V0PSJ1dWlkOmZhZjViZGQ1LWJhM2QtMTFkYS1hZDMxLWQzM2Q3NTE4MmYxYiIgeG1sbnM6ZGM9Imh0dHA6Ly9wdXJsLm9yZy9kYy9lbGVtZW50cy8xLjEvIj48ZGM6Y3JlYXRvcj48cmRmOlNlcSB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPjxyZGY6bGk+16HXoteoINeb15XXlNecPC9yZGY6bGk+PC9yZGY6U2VxPg0KCQkJPC9kYzpjcmVhdG9yPjwvcmRmOkRlc2NyaXB0aW9uPjwvcmRmOlJERj48L3g6eG1wbWV0YT4NCiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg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";

const FORM_ROWS_PER_PAGE = 25;

function buildFormPages(site, items, submitterName, dateStr, email) {
  const chunks = [];
  for (let i = 0; i < items.length; i += FORM_ROWS_PER_PAGE) chunks.push(items.slice(i, i + FORM_ROWS_PER_PAGE));
  const e = escapeHtml;
  const root = document.createElement("div");
  root.dir = "rtl";

  chunks.forEach((chunk, idx) => {
    const rows = [];
    for (let r = 0; r < FORM_ROWS_PER_PAGE; r++) {
      const it = chunk[r];
      if (!it) { rows.push("<tr>" + "<td></td>".repeat(9) + "</tr>"); continue; }
      const barcode = isValidBarcode(it.barcode) ? String(it.barcode).trim() : "";
      rows.push("<tr><td>" + e(it.item_id) + "</td><td>" + e(it.item_name || "") + "</td><td>" + e(barcode) +
        "</td><td>" + e(site.site_id) + "</td><td>" + e(it.requested_qty) + "</td><td>" + e(it.ac_location || "") +
        "</td><td>" + e(dateStr) + "</td><td>" + e(it.wear_reason) + "</td><td class='ltr'>" + e(email) + "</td></tr>");
    }
    const page = document.createElement("div");
    page.className = "form-page";
    page.innerHTML = `
      <div class="fp-head">
        <img src="${FORM_LOGO}" />
        <div class="fp-title">טופס בקשה להוצאת פריט לבלאי - עיריית באר שבע</div>
        <div class="fp-notes">
          <div>*<u>מחשוב</u>: <u>יסודי</u>-להעביר לאישור בני קשת.</div>
          <div><u>תיכון</u>-להחתים איש מחשוב.</div>
          <div>*<u>מיזוג</u>: להעביר לאישור משה פישר.</div>
          <div>*ללא אישור ועדת בלאי אסור לגרוט ציוד.</div>
        </div>
      </div>
      <div class="fp-fields">
        <span>אחראי אתר: <u>${e(submitterName)}</u></span>
        <span>חתימה: ______________</span>
        <span>טלפון: ______________</span>
      </div>
      <table class="fp-table">
        <thead><tr>
          <th style="width:10%">מק"ט</th><th style="width:16%">תאור פריט</th><th style="width:10%">מס' טבוע</th>
          <th style="width:7%">מס' אתר</th><th style="width:6%">כמות</th><th style="width:12%">מיקום המזגן</th>
          <th style="width:10%">תאריך</th><th style="width:15%">מהות הבלאי</th><th style="width:14%">EMAIL</th>
        </tr></thead>
        <tbody>${rows.join("")}</tbody>
      </table>
      ${chunks.length > 1 ? `<div class="fp-pageno">עמוד ${idx + 1} מתוך ${chunks.length}</div>` : ""}
      <div class="fp-foot">
        <div class="row"><span>מספר טופס (למילוי האינוונטר) _________</span><span>החלטת הועדה: ________________</span></div>
        <div>יו"ר ועדת בלאי: עמית ריינגולד &nbsp; חתימה: _______ &nbsp; תאריך: ___________</div>
        <div>מח' אינוונטר: סער כוהל &nbsp; חתימה: _______ &nbsp; תאריך: ___________</div>
      </div>`;
    root.appendChild(page);
  });
  return root;
}

async function generateWearoutPdfBlob(site, items, submitterName) {
  if (!window.jspdf || !window.htmlToImage) throw new Error("ספריות ה-PDF לא נטענו");
  const container = buildFormPages(site, items, submitterName, formatDateDDMMYYYY(new Date()), session.user?.email || "");
  container.id = "pdfRenderRoot";
  const host = document.createElement("div");
  host.id = "pdfRenderHost";
  host.appendChild(container);
  document.body.appendChild(host);
  try {
    // הדפדפן עצמו מצייר את כל עמוד, כך שהעברית והכיווניות מדויקות
    const doc = new window.jspdf.jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
    const pages = container.querySelectorAll(".form-page");
    for (let i = 0; i < pages.length; i++) {
      const img = await window.htmlToImage.toJpeg(pages[i], {
        quality: 0.95, pixelRatio: 2, backgroundColor: "#ffffff", width: 794, height: 1123
      });
      if (i > 0) doc.addPage();
      doc.addImage(img, "JPEG", 0, 0, 595.28, 841.89);
    }
    return doc.output("blob");
  } finally {
    host.remove();
  }
}

// טופס PDF נפרד לכל קבוצת פריטים (מיזוג / מחשוב / רגיל)
async function downloadWearoutPdf(site, items, submitterName) {
  const groups = {};
  items.forEach(item => {
    const cat = getItemCategory(item.item_id);
    (groups[cat] = groups[cat] || []).push(item);
  });

  const date = new Date().toISOString().slice(0, 10);
  const cats = Object.keys(groups);
  for (let i = 0; i < cats.length; i++) {
    const cat = cats[i];
    const blob = await generateWearoutPdfBlob(site, groups[cat], submitterName);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wearout_" + site.site_id + "_" + cat + "_" + date + ".pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    // הפסקה קצרה בין הורדות, כדי שהדפדפן לא יחסום הורדות מרובות
    if (i < cats.length - 1) await new Promise(r => setTimeout(r, 600));
  }
  return cats.length;
}
