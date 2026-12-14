// התחברות, הרשמה, תפקידים וכותרות בקשות

let authMode = "login";

let session = null;

let userRole = null;

function switchAuthMode(mode) {
  authMode = mode;
  document.getElementById("tabLogin").classList.toggle("active", mode === "login");
  document.getElementById("tabSignup").classList.toggle("active", mode === "signup");
  document.getElementById("signupNameGroup").classList.toggle("hidden", mode === "login");
  document.getElementById("authSubmitBtn").textContent = mode === "login" ? "התחבר למערכת" : "הירשם וכנס";
  document.getElementById("authMsg").textContent = "";
}

async function handleAuth() {
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const fullName = document.getElementById("authFullName").value.trim();
  const msgEl = document.getElementById("authMsg");
  const btn = document.getElementById("authSubmitBtn");

  if (!email || !password) {
    msgEl.style.color = "var(--danger)";
    msgEl.textContent = "נא להזין אימייל וסיסמה.";
    return;
  }
  if (authMode === "signup" && !fullName) {
    msgEl.style.color = "var(--danger)";
    msgEl.textContent = "נא להזין שם מלא להרשמה.";
    return;
  }

  btn.disabled = true;
  msgEl.style.color = "var(--text)";
  msgEl.textContent = "מתחבר...";

  const endpoint = authMode === "login"
    ? "/auth/v1/token?grant_type=password"
    : "/auth/v1/signup";

  const body = authMode === "login"
    ? { email, password }
    : { email, password, data: { full_name: fullName } };

  try {
    const res = await fetch(SUPABASE_URL + endpoint, {
      method: "POST",
      headers: { "apikey": SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error_description || data.msg || "שגיאה בהתחברות");
    }

    if (!data.access_token) {
      msgEl.style.color = "var(--success)";
      msgEl.textContent = "ההרשמה הצליחה! בדוק את המייל לאישור החשבון ולאחר מכן התחבר.";
      btn.disabled = false;
      return;
    }

    session = { access_token: data.access_token, user: data.user };
    localStorage.setItem("sb_session", JSON.stringify(session));
    await initLoggedInUser();
  } catch (err) {
    msgEl.style.color = "var(--danger)";
    msgEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

function isAdmin() { return userRole === "admin"; }

const ROLE_LABELS = { admin: "מנהל", user: "משתמש רגיל", it_approver: "מאשר מחשוב", ac_approver: "מאשר מיזוג" };
const APPROVER_CATEGORIES = { it_approver: ["it"], ac_approver: ["ac"] };

// קטגוריות שהמשתמש רשאי לאשר: מנהל - הכל, מאשר מחשוב/מיזוג - הקטגוריה שלו בלבד
function approvalCategories() { return isAdmin() ? ["ac", "it"] : (APPROVER_CATEGORIES[userRole] || []); }
function canApprove() { return approvalCategories().length > 0; }

async function initLoggedInUser() {
  const msgEl = document.getElementById("authMsg");
  try {
    const res = await fetch(SUPABASE_URL + "/rest/v1/app_users?select=role&user_id=eq." + encodeURIComponent(session.user.id), { headers: authHeaders() });
    if (res.status === 401) { logout(); return; }
    const rows = res.ok ? await res.json() : [];
    if (!rows.length) throw new Error("no role");
    userRole = rows[0].role;
  } catch (e) {
    logout();
    msgEl.style.color = "var(--danger)";
    msgEl.textContent = "לא ניתן לטעון את הרשאות המשתמש. פנה למנהל המערכת.";
    return;
  }

  const name = session.user?.user_metadata?.full_name || session.user?.email || "משתמש";
  document.getElementById("userDisplay").textContent = name + (userRole && userRole !== "user" ? " (" + (ROLE_LABELS[userRole] || userRole) + ")" : "");
  document.getElementById("usersMenuCard").classList.toggle("hidden", !isAdmin());
  document.getElementById("importMenuCard").classList.toggle("hidden", !isAdmin());
  document.getElementById("approvalMenuCard").classList.toggle("hidden", !canApprove());
  document.getElementById("clearRequestsBtn").classList.toggle("hidden", !isAdmin());
  msgEl.textContent = "";
  showView("homeView");
}

function logout() {
  session = null;
  userRole = null;
  mySites = [];
  allUsers = [];
  approvalSubs = [];
  document.getElementById("approvalList").innerHTML = "";
  flattenedRows = [];
  loadedSubmissionIds = [];
  localStorage.removeItem("sb_session");
  document.getElementById("homeBanner").classList.add("hidden");
  document.getElementById("authPassword").value = "";
  document.getElementById("authMsg").textContent = "";
  showView("authView");
}

function authHeaders() {
  return {
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": "Bearer " + session.access_token,
    "Content-Type": "application/json"
  };
}

window.addEventListener("load", () => {
  const saved = localStorage.getItem("sb_session");
  if (saved) {
    try {
      session = JSON.parse(saved);
      if (session?.access_token) initLoggedInUser();
    } catch (e) {}
  }
});
