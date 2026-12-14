// מסך ניהול משתמשים (מנהל)

let allUsers = [];

let editUserId = null;

let adminSearchTimeout = null;

// === ניהול משתמשים (מנהל בלבד) ===
const adminSiteSearch = document.getElementById("adminSiteSearch");

const adminAutocompleteList = document.getElementById("adminAutocompleteList");

function openUsersView() {
  if (!isAdmin()) return;
  document.getElementById("homeBanner").classList.add("hidden");
  document.getElementById("userFilterInput").value = "";
  closeUserSites();
  showView("usersView");
  loadUsers();
}

async function loadUsers() {
  document.getElementById("tbodyUsers").innerHTML = '<tr><td colspan="5" class="empty-msg">טוען משתמשים...</td></tr>';
  setMsg("usersMsg", "");
  const url = SUPABASE_URL + "/rest/v1/app_users?select=user_id,email,full_name,role,user_sites(site_id,site_name)&order=email";
  const res = await fetch(url, { headers: authHeaders() });
  if (res.status === 401) { logout(); return; }
  allUsers = res.ok ? await res.json() : [];
  renderUsersTable();
  if (!res.ok) setMsg("usersMsg", "שגיאה בטעינת המשתמשים.", true);
}

function renderUsersTable() {
  const tbody = document.getElementById("tbodyUsers");
  const q = document.getElementById("userFilterInput").value.trim().toLowerCase();
  const users = allUsers.filter(u => ((u.full_name || "") + " " + (u.email || "")).toLowerCase().includes(q));
  tbody.innerHTML = "";
  if (users.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-msg">אין משתמשים להצגה</td></tr>';
    return;
  }

  users.forEach(u => {
    const tr = document.createElement("tr");
    const cell = (content) => {
      const td = document.createElement("td");
      td.append(content);
      tr.appendChild(td);
    };

    const select = document.createElement("select");
    Object.entries(ROLE_LABELS).forEach(([value, text]) => select.add(new Option(text, value)));
    select.value = u.role;
    // מנהל לא יכול לשנות את התפקיד של עצמו
    select.disabled = u.user_id === session.user.id;
    select.addEventListener("change", () => changeRole(u, select));

    cell(u.full_name || "-");
    cell(u.email || "-");
    cell(select);
    cell(u.role === "admin" ? "כל האתרים" : u.user_sites.length + " אתרים");

    if (u.role === "admin") {
      cell("");
    } else {
      const btn = document.createElement("button");
      btn.className = "btn btn-add";
      btn.textContent = "ניהול אתרים";
      btn.addEventListener("click", () => openUserSites(u.user_id));
      cell(btn);
    }
    tbody.appendChild(tr);
  });
}

async function changeRole(user, select) {
  const newRole = select.value;
  const label = ROLE_LABELS[newRole];
  if (!confirm("לשנות את התפקיד של " + (user.full_name || user.email) + " ל" + label + "?")) {
    select.value = user.role;
    return;
  }
  select.disabled = true;
  const res = await fetch(SUPABASE_URL + "/rest/v1/app_users?user_id=eq." + encodeURIComponent(user.user_id), {
    method: "PATCH",
    headers: { ...authHeaders(), "Prefer": "return=representation" },
    body: JSON.stringify({ role: newRole })
  });
  if (res.status === 401) { logout(); return; }
  const data = await res.json();
  if (!res.ok || !data.length) {
    select.value = user.role;
    select.disabled = false;
    setMsg("usersMsg", "עדכון התפקיד נכשל: " + (data.message || "אין הרשאה"), true);
    return;
  }
  user.role = newRole;
  if (editUserId === user.user_id) closeUserSites();
  renderUsersTable();
  setMsg("usersMsg", "התפקיד עודכן.");
}

function openUserSites(userId) {
  editUserId = userId;
  const u = allUsers.find(x => x.user_id === userId);
  document.getElementById("editUserName").textContent = u.full_name || u.email;
  adminSiteSearch.value = "";
  adminAutocompleteList.style.display = "none";
  setMsg("userSitesMsg", "");
  renderUserSites();
  const card = document.getElementById("userSitesCard");
  card.classList.remove("hidden");
  card.scrollIntoView({ behavior: "smooth" });
}

function closeUserSites() {
  editUserId = null;
  clearTimeout(adminSearchTimeout);
  document.getElementById("userSitesCard").classList.add("hidden");
}

function renderUserSites() {
  const box = document.getElementById("userSitesChips");
  const u = allUsers.find(x => x.user_id === editUserId);
  box.innerHTML = "";
  if (!u) return;
  if (u.user_sites.length === 0) {
    box.textContent = "לא שויכו אתרים. המשתמש לא רואה כרגע אף אתר.";
    return;
  }
  u.user_sites.forEach(site => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.append(site.site_id + " - " + (site.site_name || "ללא שם"));
    const x = document.createElement("button");
    x.type = "button";
    x.textContent = "×";
    x.title = "הסר אתר";
    x.addEventListener("click", () => removeUserSite(u, site.site_id));
    chip.appendChild(x);
    box.appendChild(chip);
  });
}

async function addUserSite(site) {
  const u = allUsers.find(x => x.user_id === editUserId);
  if (!u) return;
  adminAutocompleteList.style.display = "none";
  adminSiteSearch.value = "";
  const row = { site_id: String(site.site_id), site_name: site.site_name || "" };
  if (u.user_sites.some(s => s.site_id === row.site_id)) {
    setMsg("userSitesMsg", "האתר כבר משויך למשתמש.", true);
    return;
  }
  const res = await fetch(SUPABASE_URL + "/rest/v1/user_sites", {
    method: "POST",
    headers: { ...authHeaders(), "Prefer": "return=minimal" },
    body: JSON.stringify({ user_id: u.user_id, ...row })
  });
  if (res.status === 401) { logout(); return; }
  if (!res.ok) { setMsg("userSitesMsg", "הוספת האתר נכשלה: " + await res.text(), true); return; }
  u.user_sites.push(row);
  renderUserSites();
  renderUsersTable();
  setMsg("userSitesMsg", "האתר נוסף.");
}

async function removeUserSite(u, siteId) {
  const url = SUPABASE_URL + "/rest/v1/user_sites?user_id=eq." + encodeURIComponent(u.user_id) + "&site_id=eq." + encodeURIComponent(siteId);
  const res = await fetch(url, { method: "DELETE", headers: { ...authHeaders(), "Prefer": "return=minimal" } });
  if (res.status === 401) { logout(); return; }
  if (!res.ok) { setMsg("userSitesMsg", "הסרת האתר נכשלה: " + await res.text(), true); return; }
  u.user_sites = u.user_sites.filter(s => s.site_id !== siteId);
  renderUserSites();
  renderUsersTable();
  setMsg("userSitesMsg", "האתר הוסר.");
}

adminSiteSearch.addEventListener("input", () => {
  const query = adminSiteSearch.value.trim();
  clearTimeout(adminSearchTimeout);
  if (!query) { adminAutocompleteList.style.display = "none"; return; }
  adminSearchTimeout = setTimeout(async () => {
    const data = await searchAllSites(query);
    if (data) renderSiteOptions(adminAutocompleteList, data, addUserSite, "לא נמצאו אתרים");
  }, 250);
});
