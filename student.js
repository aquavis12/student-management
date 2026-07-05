// Student detail page — renders profile + Highcharts grade & attendance history

let __chart = null;
let __currentStudent = null;

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function initDetail() {
  const root = document.getElementById("detail-root");
  if (!root) return; // not on detail page

  const id = getParam("id");
  const s = students.find(x => x.id === id);

  if (!s) {
    root.innerHTML = `
      <div class="panel" style="text-align:center; padding:50px;">
        <h2>Student not found</h2>
        <p style="color:var(--muted); margin:12px 0 20px;">No student matches ID "${id || ""}".</p>
        <a href="index.html" class="btn btn-primary">Back to Dashboard</a>
      </div>`;
    return;
  }

  __currentStudent = s;
  const best = Math.max(...s.history);
  const worst = Math.min(...s.history);
  const trend = s.history[s.history.length - 1] - s.history[0];
  const trendTxt = trend > 0 ? `▲ +${trend}` : trend < 0 ? `▼ ${trend}` : "→ 0";
  const trendColor = trend > 0 ? "var(--good)" : trend < 0 ? "var(--bad)" : "var(--muted)";

  root.innerHTML = `
    <div class="detail-header">
      <div class="avatar">${s.name.split(" ").map(w => w[0]).slice(0,2).join("").toUpperCase()}</div>
      <div>
        <h1>${s.name}</h1>
        <p class="detail-sub">${s.id} · ${s.course}</p>
      </div>
      <div class="detail-header-actions">
        <button class="btn btn-primary" onclick="openForm('${s.id}')">✏️ Edit</button>
      </div>
    </div>

    <section class="stats" style="grid-template-columns: repeat(4,1fr);">
      <div class="stat-card"><div class="stat-num"><span class="grade ${gradeClass(s.grade)}">${s.grade}% · ${letterGrade(s.grade)}</span></div><div class="stat-label">Current Grade</div></div>
      <div class="stat-card"><div class="stat-num">${s.attendance}%</div><div class="stat-label">Attendance</div></div>
      <div class="stat-card"><div class="stat-num">${best}% / ${worst}%</div><div class="stat-label">Best / Worst Grade</div></div>
      <div class="stat-card"><div class="stat-num" style="color:${trendColor}">${trendTxt}</div><div class="stat-label">Grade Trend</div></div>
    </section>

    <div class="panel">
      <div class="panel-head">
        <h2>Performance History</h2>
        <div class="chart-toggle" id="chart-toggle">
          <button class="chip chip-active" data-view="both">Both</button>
          <button class="chip" data-view="grade">Grade</button>
          <button class="chip" data-view="attendance">Attendance</button>
        </div>
      </div>
      <div id="grade-chart" style="height: 380px;"></div>
    </div>
  `;

  ensureModal();

  // chart view toggle
  document.querySelectorAll("#chart-toggle .chip").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#chart-toggle .chip").forEach(b => b.classList.remove("chip-active"));
      btn.classList.add("chip-active");
      renderChart(btn.dataset.view);
    });
  });

  renderChart("both");
}

// Inject the add/edit modal into the detail page so Edit works here too
function ensureModal() {
  if (document.getElementById("student-modal")) return;
  const div = document.createElement("div");
  div.id = "student-modal";
  div.className = "modal";
  div.innerHTML = `
    <div class="modal-body">
      <button class="modal-close" onclick="closeForm()">✕</button>
      <h2 id="form-title">Edit Student</h2>
      <form id="student-form" class="student-form">
        <input type="hidden" name="id" />
        <label>Full name<input type="text" name="name" required /></label>
        <div class="form-row">
          <label>Course
            <select name="course" required>
              <option>Computer Science</option><option>Mathematics</option>
              <option>Physics</option><option>Biology</option><option>Business</option>
            </select>
          </label>
          <label>Grade (%)<input type="number" name="grade" min="0" max="100" required /></label>
        </div>
        <label>Attendance (%)<input type="number" name="attendance" min="0" max="100" required /></label>
        <button type="submit" class="btn btn-primary" style="width:100%; margin-top:6px;">Save Student</button>
      </form>
    </div>`;
  document.body.appendChild(div);
  div.addEventListener("click", e => { if (e.target === div) closeForm(); });
  document.getElementById("student-form").addEventListener("submit", (e) => {
    handleSubmit(e);
    const updated = students.find(x => x.id === __currentStudent.id);
    if (updated) __currentStudent = updated;
    initDetail();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeForm(); });
}

function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  const g = v => cs.getPropertyValue(v).trim();
  return {
    text: g("--ink"), muted: g("--muted"), grid: g("--border"),
    brand: g("--brand"), accent: g("--accent"), surface: g("--card")
  };
}

let __view = "both";

function renderChart(view) {
  if (view) __view = view;
  const s = __currentStudent;
  if (!s || !window.Highcharts) return;
  const c = themeColors();

  const series = [];
  if (__view === "both" || __view === "grade") {
    series.push({ name: "Grade", data: s.history, color: c.brand });
  }
  if (__view === "both" || __view === "attendance") {
    series.push({ name: "Attendance", data: s.attHistory, color: c.accent });
  }

  __chart = Highcharts.chart("grade-chart", {
    chart: { type: "areaspline", backgroundColor: "transparent",
      style: { fontFamily: "-apple-system, Segoe UI, Roboto, sans-serif" } },
    title: { text: null },
    xAxis: {
      categories: TERMS,
      labels: { style: { color: c.muted } },
      lineColor: c.grid, tickColor: c.grid
    },
    yAxis: {
      title: { text: "Percentage (%)", style: { color: c.muted } },
      min: 0, max: 100,
      labels: { style: { color: c.muted } },
      gridLineColor: c.grid,
      plotLines: [{ value: 60, color: c.muted, dashStyle: "Dash", width: 1,
        label: { text: "Pass (60%)", style: { color: c.muted, fontSize: "10px" } } }]
    },
    tooltip: {
      shared: true,
      backgroundColor: c.surface, borderColor: c.grid,
      style: { color: c.text }, valueSuffix: "%"
    },
    legend: { enabled: series.length > 1, itemStyle: { color: c.text } },
    plotOptions: {
      areaspline: {
        fillOpacity: 0.15, lineWidth: 3,
        marker: { radius: 4, lineWidth: 2, lineColor: c.surface },
        dataLabels: { enabled: __view !== "both", format: "{y}%", style: { color: c.text, textOutline: "none" } }
      }
    },
    series: series,
    credits: { enabled: false },
    accessibility: { enabled: true }
  });
}

// Re-theme + re-render chart when dark mode toggles
function onThemeChange() {
  if (__chart) renderChart();
}
