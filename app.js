// Student Manager — all state in localStorage (no backend)

const STORE_KEY = "student_manager_data";
const THEME_KEY = "student_manager_theme";

const TERMS = ["Term 1", "Term 2", "Term 3", "Term 4", "Term 5"];

const SEED = [
  { id: "S001", name: "Aisha Khan", course: "Computer Science", grade: 88, attendance: 95, history: [72, 78, 83, 86, 88], attHistory: [90, 92, 93, 94, 95] },
  { id: "S002", name: "Rahul Verma", course: "Mathematics", grade: 76, attendance: 89, history: [80, 77, 74, 75, 76], attHistory: [95, 92, 88, 90, 89] },
  { id: "S003", name: "Meera Nair", course: "Physics", grade: 92, attendance: 98, history: [85, 88, 90, 91, 92], attHistory: [96, 97, 98, 99, 98] },
  { id: "S004", name: "John Doe", course: "Business", grade: 64, attendance: 72, history: [70, 68, 62, 60, 64], attHistory: [85, 80, 74, 70, 72] },
  { id: "S005", name: "Sara Ali", course: "Biology", grade: 81, attendance: 90, history: [75, 79, 80, 82, 81], attHistory: [88, 89, 91, 90, 90] }
];

let students = [];
let searchTerm = "";
let sortKey = "id";
let sortDir = 1;

// ---- persistence ----
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    students = raw ? JSON.parse(raw) : SEED.slice();
  } catch { students = SEED.slice(); }
  students.forEach(s => {
    if (!Array.isArray(s.history)) s.history = genHistory(s.grade);
    if (!Array.isArray(s.attHistory)) s.attHistory = genHistory(s.attendance);
  });
  if (!localStorage.getItem(STORE_KEY)) save();
}
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(students));
}

// Generate a plausible history that ends at the current value
function genHistory(finalVal) {
  const h = [];
  let g = Math.max(0, Math.min(100, finalVal - 12));
  for (let i = 0; i < TERMS.length - 1; i++) {
    g += Math.round((finalVal - g) / (TERMS.length - i) + (Math.random() * 6 - 3));
    h.push(Math.max(0, Math.min(100, Math.round(g))));
  }
  h.push(finalVal);
  return h;
}

function nextId() {
  let max = 0;
  students.forEach(s => {
    const n = parseInt((s.id || "").replace(/\D/g, ""), 10);
    if (!isNaN(n) && n > max) max = n;
  });
  return "S" + String(max + 1).padStart(3, "0");
}

// ---- theme ----
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = t === "dark" ? "☀️" : "🌙";
}
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(saved);
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.addEventListener("click", () => {
    const next = (localStorage.getItem(THEME_KEY) || "light") === "light" ? "dark" : "light";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
    if (typeof onThemeChange === "function") onThemeChange(next);
  });
}

// ---- toast ----
function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window.__t);
  window.__t = setTimeout(() => t.classList.remove("show"), 1800);
}

// ---- grade helpers ----
function letterGrade(g) {
  if (g >= 90) return "A";
  if (g >= 80) return "B";
  if (g >= 70) return "C";
  if (g >= 60) return "D";
  return "F";
}
function gradeClass(g) {
  if (g >= 80) return "g-good";
  if (g >= 60) return "g-mid";
  return "g-bad";
}

// ---- CSV import / export ----
function exportCSV() {
  const header = ["id", "name", "course", "grade", "attendance"];
  const lines = [header.join(",")];
  students.forEach(s => {
    const row = [s.id, s.name, s.course, s.grade, s.attendance]
      .map(v => {
        const str = String(v);
        return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      });
    lines.push(row.join(","));
  });
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "students.csv";
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${students.length} students`);
}

function parseCSVLine(line) {
  const out = [];
  let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === ",") { out.push(cur); cur = ""; }
      else cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function importCSV(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const text = String(e.target.result).replace(/\r/g, "");
      const rows = text.split("\n").filter(r => r.trim() !== "");
      if (rows.length < 2) { showToast("CSV has no data rows"); return; }
      const header = parseCSVLine(rows[0]).map(h => h.trim().toLowerCase());
      const col = name => header.indexOf(name);
      const iId = col("id"), iName = col("name"), iCourse = col("course"),
            iGrade = col("grade"), iAtt = col("attendance");
      if (iName < 0 || iGrade < 0) { showToast("CSV needs at least name & grade columns"); return; }

      let added = 0, updated = 0;
      for (let r = 1; r < rows.length; r++) {
        const c = parseCSVLine(rows[r]);
        const name = (c[iName] || "").trim();
        if (!name) continue;
        const grade = Math.max(0, Math.min(100, Number(c[iGrade]) || 0));
        const attendance = iAtt >= 0 ? Math.max(0, Math.min(100, Number(c[iAtt]) || 0)) : 0;
        const course = iCourse >= 0 ? (c[iCourse] || "").trim() : "";
        const id = iId >= 0 && (c[iId] || "").trim() ? c[iId].trim() : nextId();

        const idx = students.findIndex(s => s.id === id);
        const rec = {
          id, name, course, grade, attendance,
          history: idx >= 0 ? students[idx].history.slice(0, -1).concat(grade) : genHistory(grade),
          attHistory: idx >= 0 ? students[idx].attHistory.slice(0, -1).concat(attendance) : genHistory(attendance)
        };
        if (idx >= 0) { students[idx] = rec; updated++; }
        else { students.push(rec); added++; }
      }
      save();
      refresh();
      showToast(`Imported: ${added} added, ${updated} updated`);
    } catch (err) {
      showToast("Import failed — check CSV format");
    }
  };
  reader.readAsText(file);
}

// ---- stats ----
function renderStats() {
  const el = document.getElementById("stats");
  if (!el) return;
  const total = students.length;
  const avg = total ? (students.reduce((s, x) => s + x.grade, 0) / total) : 0;
  const avgAtt = total ? (students.reduce((s, x) => s + x.attendance, 0) / total) : 0;
  const topper = total ? students.reduce((a, b) => (b.grade > a.grade ? b : a)) : null;
  el.innerHTML = `
    <div class="stat-card"><div class="stat-num">${total}</div><div class="stat-label">Total Students</div></div>
    <div class="stat-card"><div class="stat-num">${avg.toFixed(1)}%</div><div class="stat-label">Average Grade</div></div>
    <div class="stat-card"><div class="stat-num">${avgAtt.toFixed(1)}%</div><div class="stat-label">Avg Attendance</div></div>
    <div class="stat-card"><div class="stat-num">${topper ? topper.name.split(" ")[0] : "—"}</div><div class="stat-label">Top Performer</div></div>
  `;
}

// ---- table ----
function getRows() {
  const term = searchTerm.trim().toLowerCase();
  let rows = students.filter(s =>
    !term ||
    s.name.toLowerCase().includes(term) ||
    s.id.toLowerCase().includes(term) ||
    s.course.toLowerCase().includes(term)
  );
  rows.sort((a, b) => {
    let x = a[sortKey], y = b[sortKey];
    if (typeof x === "string") { x = x.toLowerCase(); y = y.toLowerCase(); }
    return x < y ? -sortDir : x > y ? sortDir : 0;
  });
  return rows;
}

function renderTable() {
  const body = document.getElementById("student-body");
  const empty = document.getElementById("empty-msg");
  if (!body) return;
  const rows = getRows();
  empty.style.display = rows.length ? "none" : "block";

  body.innerHTML = rows.map(s => `
    <tr>
      <td>${s.id}</td>
      <td><a class="name-link" href="student.html?id=${encodeURIComponent(s.id)}">${s.name}</a></td>
      <td>${s.course}</td>
      <td><span class="grade ${gradeClass(s.grade)}">${s.grade}% · ${letterGrade(s.grade)}</span></td>
      <td>${s.attendance}%</td>
      <td class="actions">
        <a class="icon-btn" title="View" href="student.html?id=${encodeURIComponent(s.id)}">👁️</a>
        <button class="icon-btn" title="Edit" onclick="openForm('${s.id}')">✏️</button>
        <button class="icon-btn" title="Delete" onclick="removeStudent('${s.id}')">🗑️</button>
      </td>
    </tr>
  `).join("");
}

function refresh() { renderStats(); renderTable(); }

// ---- CRUD ----
function openForm(id) {
  const modal = document.getElementById("student-modal");
  const form = document.getElementById("student-form");
  const title = document.getElementById("form-title");
  form.reset();
  if (id) {
    const s = students.find(x => x.id === id);
    if (!s) return;
    title.textContent = "Edit Student";
    form.id.value = s.id;
    form.name.value = s.name;
    form.course.value = s.course;
    form.grade.value = s.grade;
    form.attendance.value = s.attendance;
  } else {
    title.textContent = "Add Student";
    form.id.value = "";
  }
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeForm() {
  document.getElementById("student-modal").classList.remove("open");
  document.body.style.overflow = "";
}

function handleSubmit(e) {
  e.preventDefault();
  const f = e.target;
  const grade = Math.max(0, Math.min(100, Number(f.grade.value)));
  const attendance = Math.max(0, Math.min(100, Number(f.attendance.value)));
  const idx = students.findIndex(x => x.id === f.id.value);
  const data = {
    id: f.id.value || nextId(),
    name: f.name.value.trim(),
    course: f.course.value,
    grade: grade,
    attendance: attendance,
    history: idx >= 0 ? students[idx].history.slice(0, -1).concat(grade) : genHistory(grade),
    attHistory: idx >= 0 ? students[idx].attHistory.slice(0, -1).concat(attendance) : genHistory(attendance)
  };
  if (idx >= 0) { students[idx] = data; showToast("Student updated"); }
  else { students.push(data); showToast("Student added"); }
  save();
  refresh();
  closeForm();
}

function removeStudent(id) {
  const s = students.find(x => x.id === id);
  if (!s) return;
  if (!confirm(`Delete ${s.name}?`)) return;
  students = students.filter(x => x.id !== id);
  save();
  refresh();
  showToast("Student deleted");
}

// ---- init (dashboard page) ----
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  load();

  if (document.getElementById("student-body")) {
    refresh();

    const search = document.getElementById("search");
    if (search) search.addEventListener("input", e => { searchTerm = e.target.value; renderTable(); });

    document.querySelectorAll("th[data-sort]").forEach(th => {
      th.style.cursor = "pointer";
      th.addEventListener("click", () => {
        const k = th.dataset.sort;
        if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; }
        renderTable();
      });
    });

    const form = document.getElementById("student-form");
    if (form) form.addEventListener("submit", handleSubmit);

    // CSV controls
    const exportBtn = document.getElementById("export-btn");
    if (exportBtn) exportBtn.addEventListener("click", exportCSV);
    const importInput = document.getElementById("import-input");
    if (importInput) importInput.addEventListener("change", e => {
      if (e.target.files[0]) importCSV(e.target.files[0]);
      e.target.value = ""; // reset so same file can be re-imported
    });

    const modal = document.getElementById("student-modal");
    if (modal) modal.addEventListener("click", e => { if (e.target === modal) closeForm(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeForm(); });
  }

  if (typeof initDetail === "function") initDetail();
});
