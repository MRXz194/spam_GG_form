// app.js — Frontend logic for BBN AutoFill Dashboard

// ─── State ────────────────────────────────────────────────────────────────────
let profiles = [];
let isRunning = false;
let eventSource = null;
let stats = { total: 0, success: 0, fail: 0 };
let profileCounts = {};

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  connectSSE();
  loadProfiles();
  loadLogs();
  loadOpenAnswers();
  refreshStatus();
});

// ─── Tab Navigation ───────────────────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const tabId = btn.dataset.tab;
      document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${tabId}`).classList.add("active");
      if (tabId === "logs") loadLogs();
      if (tabId === "openq") loadOpenAnswers();
    });
  });
}

// ─── SSE Connection ───────────────────────────────────────────────────────────
function connectSSE() {
  if (eventSource) eventSource.close();
  eventSource = new EventSource("/api/events");

  eventSource.addEventListener("progress", (e) => {
    const data = JSON.parse(e.data);
    handleProgress(data);
  });

  eventSource.addEventListener("done", (e) => {
    const data = JSON.parse(e.data);
    handleDone(data);
  });

  eventSource.addEventListener("error", (e) => {
    const data = e.data ? JSON.parse(e.data) : {};
    appendLiveLog(`⚠️ Lỗi: ${data.message || "Connection error"}`, "fail");
    setRunning(false);
  });

  eventSource.addEventListener("status", (e) => {
    const data = JSON.parse(e.data);
    setRunning(data.running);
  });

  eventSource.onerror = () => {
    setTimeout(connectSSE, 3000);
  };
}

// ─── Profile Loading ──────────────────────────────────────────────────────────
async function loadProfiles() {
  try {
    const res = await fetch("/api/profiles");
    profiles = await res.json();
    renderProfiles();
    renderWeightSliders();
    renderProfileBars();
  } catch (e) {
    console.error("Failed to load profiles", e);
  }
}

function renderProfiles() {
  const grid = document.getElementById("profilesGrid");
  grid.innerHTML = profiles.map(p => {
    const likertRows = Object.entries(p.likert).map(([group, range]) => {
      const [min, max] = range;
      const mid = (min + max) / 2;
      const colorClass = mid >= 4 ? "hi" : mid <= 2 ? "lo" : "mid";
      const fillPct = ((mid - 1) / 4 * 100).toFixed(0);
      const color = mid >= 4 ? "var(--green)" : mid <= 2 ? "var(--red)" : "var(--yellow)";
      return `
        <div class="likert-row">
          <span class="likert-group">${group}</span>
          <div class="likert-range">
            <span class="likert-dot ${colorClass}">${min}</span>
            <div class="likert-mini-bar"><div class="likert-mini-fill" style="width:${fillPct}%;background:${color}"></div></div>
            <span class="likert-dot ${colorClass}">${max}</span>
          </div>
        </div>`;
    }).join("");

    return `
      <div class="profile-card" id="pcard-${p.id}">
        <div class="profile-card-header">
          <span class="profile-emoji">${p.emoji}</span>
          <div>
            <div class="profile-name">${p.name}</div>
            <div class="profile-desc">${p.description}</div>
          </div>
          <span class="profile-weight-badge" style="color:${p.color};border-color:${p.color}20">${p.weight}%</span>
        </div>
        <div class="likert-grid">${likertRows}</div>
        <button class="profile-edit-btn" onclick="openProfileEdit('${p.id}')">✏️ Chỉnh sửa Profile</button>
      </div>`;
  }).join("");
}

function renderWeightSliders() {
  const container = document.getElementById("weightSliders");
  container.innerHTML = profiles.map(p => `
    <div class="weight-row">
      <span class="weight-profile-label">${p.emoji} ${p.name.split(" ").slice(0, 3).join(" ")}</span>
      <input type="number" class="weight-input" id="w-${p.id}" value="${p.weight}" min="0" max="100"
        oninput="updateWeightTotal()" />
      <span class="weight-pct">%</span>
    </div>
  `).join("");
  updateWeightTotal();
}

function updateWeightTotal() {
  let total = 0;
  profiles.forEach(p => {
    const el = document.getElementById(`w-${p.id}`);
    if (el) total += Number(el.value) || 0;
  });
  const el = document.getElementById("weightTotal");
  el.querySelector("span").textContent = total;
  el.classList.toggle("over", total !== 100);
  el.querySelector("span").style.color = total === 100 ? "var(--green)" : "var(--red)";
}

function renderProfileBars() {
  const container = document.getElementById("profileBars");
  container.innerHTML = profiles.map(p => {
    const count = profileCounts[p.id] || 0;
    const pct = stats.total > 0 ? (count / stats.total * 100).toFixed(1) : 0;
    return `
      <div class="profile-bar-item">
        <div class="pbar-label"><span class="pbar-emoji">${p.emoji}</span>${p.name}</div>
        <div class="pbar-track"><div class="pbar-fill" style="width:${pct}%;background:${p.color}" id="pbar-${p.id}"></div></div>
        <div class="pbar-count" id="pbcount-${p.id}">${count} (${pct}%)</div>
      </div>`;
  }).join("");
}

// ─── Profile Edit Modal ───────────────────────────────────────────────────────
function openProfileEdit(profileId) {
  const p = profiles.find(x => x.id === profileId);
  if (!p) return;

  const modal = document.getElementById("previewModal");
  const content = document.getElementById("previewContent");

  content.innerHTML = `
    <h4 style="margin-bottom:1rem;font-size:1rem;">${p.emoji} ${p.name}</h4>
    <div class="form-group">
      <label class="form-label">Tỷ lệ phân bố (%)</label>
      <input type="number" class="form-input" id="editWeight-${p.id}" value="${p.weight}" min="0" max="100" />
    </div>
    <hr style="border:none;border-top:1px solid var(--border);margin:1rem 0">
    <div class="form-label" style="margin-bottom:0.75rem">Khoảng điểm Likert (min – max)</div>
    ${Object.entries(p.likert).map(([group, range]) => `
      <div class="edit-likert-group">
        <div class="edit-likert-label">${group}</div>
        <div class="edit-likert-inputs">
          <input type="number" id="edit-${p.id}-${group}-min" value="${range[0]}" min="1" max="5" />
          <span class="edit-likert-sep">–</span>
          <input type="number" id="edit-${p.id}-${group}-max" value="${range[1]}" min="1" max="5" />
        </div>
      </div>
    `).join("")}
    <div class="btn-row" style="margin-top:1.5rem">
      <button class="btn btn-primary" onclick="saveProfileEdit('${p.id}')">💾 Lưu thay đổi</button>
      <button class="btn btn-ghost" onclick="closePreview()">Hủy</button>
    </div>
  `;

  modal.classList.add("open");
}

async function saveProfileEdit(profileId) {
  const p = profiles.find(x => x.id === profileId);
  if (!p) return;

  p.weight = Number(document.getElementById(`editWeight-${profileId}`)?.value || p.weight);

  for (const group of Object.keys(p.likert)) {
    const minEl = document.getElementById(`edit-${profileId}-${group}-min`);
    const maxEl = document.getElementById(`edit-${profileId}-${group}-max`);
    if (minEl && maxEl) {
      const min = clamp(Number(minEl.value), 1, 5);
      const max = clamp(Number(maxEl.value), min, 5);
      p.likert[group] = [min, max];
    }
  }

  try {
    await fetch("/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profiles }),
    });
    closePreview();
    renderProfiles();
    renderWeightSliders();
    renderProfileBars();
    toast("✅ Đã lưu profile!");
  } catch {
    toast("❌ Lỗi khi lưu", true);
  }
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// ─── Batch Control ────────────────────────────────────────────────────────────
function updateNoiseTotal() {
  const ids = ["noise-00", "noise-05", "noise-10", "noise-15", "noise-20"];
  let total = 0;
  ids.forEach(id => {
    total += Number(document.getElementById(id)?.value || 0);
  });
  const el = document.getElementById("noiseTotal");
  if (el) {
    el.querySelector("span").textContent = total;
    el.classList.toggle("over", total !== 100);
    el.querySelector("span").style.color = total === 100 ? "var(--green)" : "var(--red)";
  }
}

function toggleNoiseMode() {
  const isAdvanced = document.getElementById("useAdvancedNoise").checked;
  document.getElementById("simpleNoiseMode").classList.toggle("hidden", isAdvanced);
  document.getElementById("advancedNoiseMode").classList.toggle("hidden", !isAdvanced);
}

function updateNoiseLabel(val) {
  const labels = { "0": "0 — Chính xác", "0.5": "0.5 — Ít nhiễu", "1": "1 — Tự nhiên", "1.5": "1.5 — Khá nhiễu", "2": "2 — Nhiễu cao" };
  document.getElementById("noiseLabel").textContent = labels[val] || val;
}

function setDelayRange(min, max) {
  document.getElementById("cfgDelayMin").value = min;
  document.getElementById("cfgDelayMax").value = max;
}

async function startBatch() {
  const count  = Number(document.getElementById("cfgCount").value) || 50;
  const delayMin = Number(document.getElementById("cfgDelayMin").value) || 1000;
  const delayMax = Number(document.getElementById("cfgDelayMax").value) || 3000;

  // Get noise distribution weights
  let noiseWeights = {};
  const isAdvanced = document.getElementById("useAdvancedNoise").checked;

  if (isAdvanced) {
    noiseWeights = {
      "0.0": Number(document.getElementById("noise-00").value) || 0,
      "0.5": Number(document.getElementById("noise-05").value) || 0,
      "1.0": Number(document.getElementById("noise-10").value) || 0,
      "1.5": Number(document.getElementById("noise-15").value) || 0,
      "2.0": Number(document.getElementById("noise-20").value) || 0
    };
    const totalNoiseW = Object.values(noiseWeights).reduce((a, b) => a + b, 0);
    if (totalNoiseW !== 100) {
      toast("⚠️ Tổng tỷ lệ nhiễu phải bằng 100%!", true);
      return;
    }
  } else {
    // Simple mode: 100% weight for the selected slider value
    const val = document.getElementById("cfgNoise").value;
    noiseWeights = { [val]: 100 };
  }

  const profileWeights = {};
  let totalW = 0;
  profiles.forEach(p => {
    const v = Number(document.getElementById(`w-${p.id}`)?.value || 0);
    profileWeights[p.id] = v;
    totalW += v;
  });

  if (totalW !== 100) {
    toast("⚠️ Tổng tỷ lệ profile phải bằng 100%!", true);
    return;
  }

  document.getElementById("progTotal").textContent = count;
  document.getElementById("progCurrent").textContent = 0;
  updateProgress(0, count);

  const liveLog = document.getElementById("liveLog");
  liveLog.innerHTML = "";

  try {
    const res = await fetch("/api/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        totalCount: count, 
        delayMin, 
        delayMax, 
        noiseWeights,
        profileWeights 
      }),
    });
    if (res.ok) {
      setRunning(true);
      appendLiveLog(`▶ Bắt đầu batch ${count} responses...`, "info");
    } else {
      const err = await res.json();
      toast(err.error || "Lỗi start", true);
    }
  } catch (e) {
    toast("❌ Không thể kết nối server", true);
  }
}

async function stopBatch() {
  await fetch("/api/stop", { method: "POST" });
  setRunning(false);
  appendLiveLog("⏹ Đã dừng batch.", "info");
}

function setRunning(running) {
  isRunning = running;
  document.getElementById("btnStart").disabled = running;
  document.getElementById("btnStop").disabled = !running;
  const dot = document.getElementById("statusDot");
  const txt = document.getElementById("statusText");
  dot.className = "status-dot" + (running ? " running" : "");
  txt.textContent = running ? "Đang chạy" : "Đang chờ";
  document.getElementById("liveBadge").style.display = running ? "" : "none";
}

// ─── Progress Handling ────────────────────────────────────────────────────────
function handleProgress({ current, total, result, successCount, failCount }) {
  // Update progress bar
  updateProgress(current, total);
  document.getElementById("progCurrent").textContent = current;
  document.getElementById("progTotal").textContent = total;

  // Update stats
  stats.total = current;
  stats.success = successCount;
  stats.fail = failCount;
  updateStatCards();

  // Profile counts
  if (!profileCounts[result.profileId]) profileCounts[result.profileId] = 0;
  if (result.success) profileCounts[result.profileId]++;
  updateProfileBars();

  // Live log
  const icon = result.success ? "✅" : "❌";
  const cls = result.success ? "ok" : "fail";
  appendLiveLog(`${icon} [${current}/${total}] ${result.profileName} — ${result.success ? "OK" : result.error || "Fail"}`, cls);

  // Activity feed
  addActivityItem(result);
}

function handleDone({ successCount, failCount, total }) {
  setRunning(false);
  stats = { total, success: successCount, fail: failCount };
  updateStatCards();
  appendLiveLog(`🎉 Hoàn thành! ${successCount}/${total} thành công.`, "info");
  loadLogs();
}

function updateProgress(current, total) {
  const pct = total > 0 ? Math.round(current / total * 100) : 0;
  document.getElementById("progressBar").style.width = pct + "%";
  document.getElementById("progressPct").textContent = pct + "%";
}

function updateStatCards() {
  document.getElementById("statTotal").textContent = stats.total;
  document.getElementById("statSuccess").textContent = stats.success;
  document.getElementById("statFail").textContent = stats.fail;
  const rate = stats.total > 0 ? Math.round(stats.success / stats.total * 100) : 0;
  document.getElementById("statRate").textContent = rate + "%";
}

function updateProfileBars() {
  profiles.forEach(p => {
    const count = profileCounts[p.id] || 0;
    const pct = stats.success > 0 ? (count / stats.success * 100).toFixed(1) : 0;
    const bar = document.getElementById(`pbar-${p.id}`);
    const cnt = document.getElementById(`pbcount-${p.id}`);
    if (bar) bar.style.width = pct + "%";
    if (cnt) cnt.textContent = `${count} (${pct}%)`;
  });
}

function addActivityItem(result) {
  const feed = document.getElementById("activityFeed");
  const empty = feed.querySelector(".activity-empty");
  if (empty) empty.remove();

  const item = document.createElement("div");
  item.className = "activity-item";
  const time = new Date().toLocaleTimeString("vi-VN");
  item.innerHTML = `
    <span class="act-status">${result.success ? "✅" : "❌"}</span>
    <span class="act-profile">${result.profileName}</span>
    <span class="act-time">${time}</span>`;
  feed.insertBefore(item, feed.firstChild);

  // Keep max 20 items
  while (feed.children.length > 20) feed.removeChild(feed.lastChild);
}

function appendLiveLog(msg, cls = "") {
  const log = document.getElementById("liveLog");
  const placeholder = log.querySelector(".log-placeholder");
  if (placeholder) placeholder.remove();
  const line = document.createElement("div");
  line.className = `log-line ${cls}`;
  line.textContent = `[${new Date().toLocaleTimeString("vi-VN")}] ${msg}`;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

function clearLiveLog() {
  document.getElementById("liveLog").innerHTML = '<div class="log-placeholder">Log sẽ xuất hiện khi batch chạy...</div>';
}

// ─── Preview ──────────────────────────────────────────────────────────────────
async function previewResponse() {
  const firstProfile = profiles[0];
  if (!firstProfile) return;

  const noise = Number(document.getElementById("cfgNoise").value);

  try {
    const res = await fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId: firstProfile.id, noiseLevel: noise }),
    });
    const data = await res.json();

    const content = document.getElementById("previewContent");
    content.innerHTML = `<div style="color:var(--accent);font-weight:700;margin-bottom:0.75rem">Profile: ${data.profile}</div>` +
      Object.entries(data.data).map(([k, v]) => {
        const val = Array.isArray(v) ? v.join(", ") : v;
        return `<div class="log-line"><span class="preview-key">${k}</span>: <span class="preview-value">${val}</span></div>`;
      }).join("");

    document.getElementById("previewModal").classList.add("open");
  } catch (e) {
    toast("Lỗi preview", true);
  }
}

function closePreview() {
  document.getElementById("previewModal").classList.remove("open");
}

// ─── Open Answers ─────────────────────────────────────────────────────────────
async function loadOpenAnswers() {
  try {
    const res = await fetch("/api/open-answers");
    const data = await res.json();
    const q1El = document.getElementById("openQ1Text");
    const q2El = document.getElementById("openQ2Text");
    if (q1El) { q1El.value = data.q1.join("\n"); updateQCount(q1El, "q1Count"); }
    if (q2El) { q2El.value = data.q2.join("\n"); updateQCount(q2El, "q2Count"); }
  } catch {}
}

async function saveOpenAnswers() {
  const q1 = document.getElementById("openQ1Text").value.split("\n").map(l => l.trim()).filter(Boolean);
  const q2 = document.getElementById("openQ2Text").value.split("\n").map(l => l.trim()).filter(Boolean);
  try {
    await fetch("/api/open-answers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q1, q2 }),
    });
    toast(`✅ Đã lưu ${q1.length} câu C1, ${q2.length} câu C2`);
  } catch {
    toast("❌ Lỗi khi lưu", true);
  }
}

document.addEventListener("input", (e) => {
  if (e.target.id === "openQ1Text") updateQCount(e.target, "q1Count");
  if (e.target.id === "openQ2Text") updateQCount(e.target, "q2Count");
});

function updateQCount(textarea, countId) {
  const count = textarea.value.split("\n").filter(l => l.trim()).length;
  const el = document.getElementById(countId);
  if (el) el.textContent = `${count} câu trả lời`;
}

// ─── Logs ─────────────────────────────────────────────────────────────────────
async function loadLogs() {
  try {
    const res = await fetch("/api/logs");
    const logs = await res.json();
    renderLogTable(logs);
    // Update stats from logs
    if (logs.length > 0 && !isRunning) {
      stats.total  = logs.length;
      stats.success = logs.filter(l => l.success).length;
      stats.fail    = logs.filter(l => !l.success).length;
      updateStatCards();
      // Recalculate profile counts
      profileCounts = {};
      logs.filter(l => l.success).forEach(l => {
        profileCounts[l.profileId] = (profileCounts[l.profileId] || 0) + 1;
      });
      updateProfileBars();
    }
  } catch {}
}

function renderLogTable(logs) {
  const tbody = document.getElementById("logBody");
  if (!logs.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Chưa có log</td></tr>';
    return;
  }
  tbody.innerHTML = [...logs].reverse().slice(0, 200).map((l, i) => `
    <tr>
      <td>${logs.length - i}</td>
      <td>${new Date(l.timestamp).toLocaleString("vi-VN")}</td>
      <td>${l.profileName || l.profileId}</td>
      <td><span class="${l.success ? "tag-ok" : "tag-fail"}">${l.success ? "✅ OK" : "❌ Fail"}</span></td>
      <td style="color:var(--text-muted);font-size:0.78rem">${l.error || "—"}</td>
    </tr>
  `).join("");
}

function exportLogs() {
  fetch("/api/logs").then(r => r.json()).then(logs => {
    const header = "Index,Timestamp,ProfileId,ProfileName,Success,Error";
    const rows = logs.map((l, i) =>
      `${i+1},"${l.timestamp}","${l.profileId}","${l.profileName}",${l.success},"${l.error || ""}"`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bbn_submissions_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  });
}

async function clearLogs() {
  if (!confirm("Xóa toàn bộ log?")) return;
  await fetch("/api/logs", { method: "DELETE" });
  stats = { total: 0, success: 0, fail: 0 };
  profileCounts = {};
  updateStatCards();
  renderProfileBars();
  loadLogs();
  toast("🗑 Đã xóa log");
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function setCount(n) { document.getElementById("cfgCount").value = n; }
function setDelayRange(min, max) { 
  document.getElementById("cfgDelayMin").value = min;
  document.getElementById("cfgDelayMax").value = max;
}

async function refreshStatus() {
  try {
    const res = await fetch("/api/status");
    const data = await res.json();
    setRunning(data.running);
  } catch {}
}

// Toast notification
function toast(msg, isError = false) {
  const t = document.createElement("div");
  t.style.cssText = `
    position:fixed;bottom:2rem;right:2rem;z-index:9999;
    background:${isError ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)"};
    border:1px solid ${isError ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)"};
    color:${isError ? "var(--red)" : "var(--green)"};
    padding:0.75rem 1.25rem;border-radius:10px;font-size:0.88rem;font-weight:600;
    backdrop-filter:blur(10px);animation:fadeUp 0.2s ease;
    font-family:var(--font);`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
