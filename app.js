const STORAGE_KEY = "sanad_aid_mvp2_queue_v1";
const DB = [
  { name: "أحمد منصور", status: "similarity_92", note: "تنبيه تشابه اسم 92% مع سجل سابق — يتطلب تحققاً بشرياً." },
  { name: "سارة الخطيب", status: "duplicate", note: "تم الصرف خلال آخر 30 يوماً — يُنصح بالإيقاف." },
  { name: "محمود حسن", status: "eligible", note: "لم يُصرف خلال 30 يوماً — مؤهل لحصة واحدة." }
];

let isOnline = true;
let currentCandidate = null;
let queue = loadQueue();

function loadQueue() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
function saveQueue() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  renderLogs();
}

const queryInput = document.getElementById("queryInput");
const resultCard = document.getElementById("resultCard");
const riskTag = document.getElementById("riskTag");
const resultText = document.getElementById("resultText");
const confirmBtn = document.getElementById("confirmBtn");
const stopBtn = document.getElementById("stopBtn");
const toggleNet = document.getElementById("toggleNet");
const syncBadge = document.getElementById("syncBadge");
const syncBtn = document.getElementById("syncBtn");

function evaluateCandidate(raw) {
  const q = (raw || "").trim();
  const match = DB.find(d => q.includes(d.name) || d.name.includes(q) && q.length > 1);
  if (match) return match;
  return {
    name: q || "مستفيد جديد",
    status: "eligible",
    note: "فحص محلي مكتمل — لا يوجد سجل صرف خلال 30 يوماً."
  };
}

document.getElementById("checkBtn").addEventListener("click", () => {
  const c = evaluateCandidate(queryInput.value);
  currentCandidate = c;
  resultCard.classList.remove("hidden");
  resultText.textContent = `الاسم: ${c.name} — ${c.note}`;

  if (c.status === "similarity_92") {
    riskTag.className = "badge badge-warn";
    riskTag.textContent = "تشابه أسماء 92%";
    confirmBtn.disabled = false;
  } else if (c.status === "duplicate") {
    riskTag.className = "badge badge-bad";
    riskTag.textContent = "صرف مكرر";
    confirmBtn.disabled = true;
  } else {
    riskTag.className = "badge badge-ok";
    riskTag.textContent = "مؤهل للصرف";
    confirmBtn.disabled = false;
  }
});

document.querySelectorAll(".chip").forEach(btn => {
  btn.addEventListener("click", () => {
    queryInput.value = btn.dataset.q;
    document.getElementById("checkBtn").click();
  });
});

confirmBtn.addEventListener("click", () => {
  if (!currentCandidate) return;
  queue.unshift({
    id: Date.now(),
    name: currentCandidate.name,
    quota: "1x حليب أطفال",
    state: isOnline ? "synced" : "pending_sync",
    at: new Date().toLocaleTimeString("ar-EG")
  });
  saveQueue();
  resultCard.classList.add("hidden");
  queryInput.value = "";
});

stopBtn.addEventListener("click", () => {
  currentCandidate = null;
  resultCard.classList.add("hidden");
  queryInput.focus();
});

toggleNet.addEventListener("click", () => {
  isOnline = !isOnline;
  toggleNet.textContent = isOnline ? "وضع الشبكة: متصل" : "وضع الشبكة: غير متصل (Offline)";
  syncBadge.className = isOnline ? "badge badge-ok" : "badge badge-warn";
  syncBadge.textContent = isOnline ? "Offline Ready (متصل)" : "Offline Mode";
});

syncBtn.addEventListener("click", () => {
  if (!isOnline) {
    alert("لا يوجد اتصال بالإنترنت — السجلات محفوظة محلياً بانتظار المزامنة.");
    return;
  }
  queue = queue.map(item => ({ ...item, state: "synced" }));
  saveQueue();
});

function renderLogs() {
  const list = document.getElementById("logList");
  const pending = queue.filter(i => i.state === "pending_sync").length;
  document.getElementById("pendingCount").textContent = `بانتظار المزامنة: ${pending}`;
  list.innerHTML = queue.length
    ? queue.map(i => `<li><strong>${i.name}</strong> — ${i.quota} — <em>${i.state === "synced" ? "تمت المزامنة" : "بانتظار المزامنة"}</em> (${i.at})</li>`).join("")
    : "<li class='muted'>لا توجد عمليات مسجلة بعد.</li>";
}

renderLogs();
