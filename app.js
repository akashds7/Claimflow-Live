// ClaimFlow Live: front-end logic.
// Idea: the AI drafts, but every field shows where its answer came from and how sure it is.

const FIELDS = [
  { key: "incident_date", label: "Date of incident", type: "date" },
  { key: "incident_time", label: "Time of incident", type: "time" },
  { key: "location", label: "Where did it happen?", type: "text" },
  { key: "your_vehicle", label: "Your vehicle (make, model, plate)", type: "text" },
  { key: "what_happened", label: "What happened?", type: "textarea" },
  { key: "other_vehicle_involved", label: "Was another vehicle involved?", type: "yesno" },
  { key: "other_party_details", label: "Other driver or vehicle details", type: "text", optionalWhen: (v) => v.other_vehicle_involved === "No" },
  { key: "injuries", label: "Was anyone hurt?", type: "yesno" },
  { key: "police_report", label: "Was a police report made?", type: "yesno" },
  { key: "damage_description", label: "Damage to your vehicle", type: "textarea" },
  { key: "drivable", label: "Could the vehicle be driven afterwards?", type: "yesno" },
];

const EXAMPLE =
  "Yesterday around 6:30pm I was driving my 2019 Toyota Corolla, plate SGX1234A, along Clementi Road when a white van hit the back of my car at a red light. The driver gave his name, Mr Tan. Nobody was hurt. My rear bumper is cracked and the boot will not close properly. I drove home.";

const $ = (id) => document.getElementById(id);
const state = { mode: null, startedAt: null, fields: {}, refs: {} };

// ---------- helpers ----------
function todayISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function values() {
  const v = {};
  for (const f of FIELDS) v[f.key] = state.fields[f.key].value;
  return v;
}
function isRequired(f) {
  return !(f.optionalWhen && f.optionalWhen(values()));
}
function hasValue(x) {
  return typeof x === "string" && x.trim() !== "";
}

// Work out what to show for one field.
function statusOf(f) {
  const s = state.fields[f.key];
  if (!isRequired(f) && !hasValue(s.value)) return "na";
  if (!hasValue(s.value)) return "missing";
  if (s.touched) return "edited";
  if (s.confirmed) return "confirmed";
  if (s.source === "ai" && s.confidence === "high") return "ai_ok";
  return "ai_check";
}
const isDone = (st) => ["ai_ok", "edited", "confirmed", "na"].includes(st);

// ---------- building the form ----------
function resetFields() {
  state.fields = {};
  for (const f of FIELDS) {
    state.fields[f.key] = { value: "", aiValue: "", source: "manual", confidence: "low", evidence: null, touched: false, confirmed: false, initial: "missing" };
  }
}

function buildForm() {
  const form = $("form");
  form.textContent = "";
  state.refs = {};
  for (const f of FIELDS) {
    const wrap = document.createElement("div");
    wrap.className = "field";

    const badge = document.createElement("div");
    badge.className = "badge";
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    const btext = document.createElement("span");
    badge.append(icon, btext);

    const label = document.createElement("label");
    label.className = "lab";
    label.htmlFor = "f_" + f.key;
    label.textContent = f.label;

    let input;
    if (f.type === "textarea") {
      input = document.createElement("textarea");
      input.rows = 3;
    } else if (f.type === "yesno") {
      input = document.createElement("select");
      for (const [val, txt] of [["", "Choose..."], ["Yes", "Yes"], ["No", "No"]]) {
        const o = document.createElement("option");
        o.value = val;
        o.textContent = txt;
        input.appendChild(o);
      }
    } else {
      input = document.createElement("input");
      input.type = f.type;
    }
    input.id = "f_" + f.key;
    input.value = state.fields[f.key].value;
    input.setAttribute("aria-describedby", "w_" + f.key);
    input.addEventListener("input", () => onInput(f, input.value));
    input.addEventListener("change", () => onInput(f, input.value));

    const why = document.createElement("p");
    why.className = "why";
    why.id = "w_" + f.key;

    const acts = document.createElement("div");
    acts.className = "acts";
    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = "confirm";
    confirm.textContent = "This looks right";
    confirm.addEventListener("click", () => {
      state.fields[f.key].confirmed = true;
      refresh();
    });
    acts.appendChild(confirm);

    wrap.append(badge, label, input, why, acts);
    form.appendChild(wrap);
    state.refs[f.key] = { wrap, icon, btext, input, why, confirm, acts };
  }
}

function onInput(f, val) {
  const s = state.fields[f.key];
  s.value = val;
  s.touched = val !== s.aiValue;
  if (!s.touched) s.confirmed = false;
  refresh();
}

// ---------- updating what the person sees ----------
function refresh() {
  let todo = 0;
  let required = 0;
  for (const f of FIELDS) {
    const s = state.fields[f.key];
    const r = state.refs[f.key];
    const st = statusOf(f);
    if (isRequired(f)) required++;
    if (!isDone(st)) todo++;

    r.wrap.className = "field s-" + st;
    r.confirm.hidden = st !== "ai_check";
    r.acts.hidden = st !== "ai_check";

    let icon = "", text = "", why = "";
    if (st === "ai_ok") {
      icon = "\u2713"; text = "Filled from your description";
      why = s.evidence ? `You wrote: \u201C${s.evidence}\u201D` : "";
    } else if (st === "ai_check") {
      icon = "!"; text = "Please check";
      why = s.evidence
        ? `The AI was not fully sure. You wrote: \u201C${s.evidence}\u201D`
        : "The AI could not find clear support for this in your words.";
    } else if (st === "missing") {
      icon = "\u25CB"; text = state.mode === "ai" ? "Not mentioned. Please fill in" : "Please fill in";
      why = state.mode === "ai" ? "You did not say this, so the AI left it empty instead of guessing." : "";
    } else if (st === "edited") {
      icon = "\u270E"; text = s.aiValue ? "Edited by you" : "Filled in by you";
      why = s.aiValue ? `The AI had suggested: \u201C${s.aiValue}\u201D` : "";
    } else if (st === "confirmed") {
      icon = "\u2713"; text = "Confirmed by you";
      why = s.evidence ? `You wrote: \u201C${s.evidence}\u201D` : "";
    } else {
      icon = "\u2013"; text = "Not needed"; why = "No other vehicle was involved.";
    }
    r.icon.textContent = icon;
    r.btext.textContent = text;
    r.why.textContent = why;
    r.why.hidden = why === "";
    if (r.input.value !== s.value) r.input.value = s.value;
  }

  const done = FIELDS.filter((f) => isDone(statusOf(f))).length;
  $("barfill").style.width = Math.round((done / FIELDS.length) * 100) + "%";
  $("progtext").textContent =
    todo === 0 ? "All fields checked. You can submit." : `${todo} of ${FIELDS.length} fields need your attention`;
  $("submit").disabled = todo !== 0;
  $("submithelp").textContent = todo === 0 ? "" : "Check or fill in the marked fields to submit.";
}

// ---------- actions ----------
function showStatus(msg, isError, loading) {
  const el = $("status");
  el.textContent = "";
  el.className = "status" + (isError ? " err" : "");
  if (loading) {
    const sp = document.createElement("span");
    sp.className = "spinner";
    sp.setAttribute("aria-hidden", "true");
    el.appendChild(sp);
  }
  el.appendChild(document.createTextNode(msg));
}

function openClaim(mode) {
  state.mode = mode;
  if (!state.startedAt) state.startedAt = Date.now();
  $("claim").hidden = false;
  $("done").hidden = true;
  buildForm();
  refresh();
  $("claim").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function draft() {
  const description = $("desc").value.trim();
  if (description.length < 15) {
    showStatus("Please describe what happened in a little more detail.", true);
    $("desc").focus();
    return;
  }
  $("draft").disabled = true;
  $("manual").disabled = true;
  state.startedAt = Date.now();
  showStatus("Reading your description...", false, true);
  try {
    const res = await fetch("/.netlify/functions/draft-claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description, today: todayISO() }),
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* not JSON */ }
    if (!res.ok || !data.fields) {
      showStatus((data && data.error) || "Something went wrong. You can fill the claim in manually.", true);
      return;
    }
    resetFields();
    for (const f of FIELDS) {
      const a = data.fields[f.key] || {};
      const s = state.fields[f.key];
      s.value = a.value || "";
      s.aiValue = a.value || "";
      s.source = a.value ? "ai" : "manual";
      s.confidence = a.confidence || "low";
      s.evidence = a.evidence || null;
      s.initial = a.value ? (s.confidence === "high" ? "ai_ok" : "ai_check") : "missing";
    }
    showStatus("Draft ready. Please review each field below.");
    openClaim("ai");
  } catch (e) {
    showStatus("Could not reach the AI. You can fill the claim in manually.", true);
  } finally {
    $("draft").disabled = false;
    $("manual").disabled = false;
  }
}

function manual() {
  resetFields();
  state.startedAt = Date.now();
  showStatus("");
  openClaim("manual");
}

function metrics() {
  const m = {
    tester_id: $("tester").value.trim(),
    mode: state.mode,
    seconds_to_complete: Math.round((Date.now() - state.startedAt) / 1000),
    fields_total: FIELDS.length,
    ai_filled: 0, ai_accepted_unchanged: 0, ai_flagged: 0, ai_flagged_confirmed: 0,
    ai_edited: 0, left_empty_by_ai_then_filled: 0, filled_manually: 0,
  };
  for (const f of FIELDS) {
    const s = state.fields[f.key];
    if (state.mode === "manual") { if (hasValue(s.value)) m.filled_manually++; continue; }
    if (s.aiValue) {
      m.ai_filled++;
      if (s.initial === "ai_check") m.ai_flagged++;
      if (s.touched) m.ai_edited++;
      else if (s.initial === "ai_check" && s.confirmed) m.ai_flagged_confirmed++;
      else if (s.initial === "ai_ok") m.ai_accepted_unchanged++;
    } else if (s.touched) m.left_empty_by_ai_then_filled++;
  }
  return m;
}

let lastMetrics = null;
function submit() {
  lastMetrics = metrics();
  const labels = {
    mode: "Mode", seconds_to_complete: "Time to complete (seconds)", ai_filled: "Fields the AI filled",
    ai_accepted_unchanged: "AI fields accepted unchanged", ai_flagged: "AI fields flagged \u201CPlease check\u201D",
    ai_flagged_confirmed: "Flagged fields confirmed as right", ai_edited: "AI fields you changed",
    left_empty_by_ai_then_filled: "Fields the AI left empty that you filled", filled_manually: "Fields filled manually",
  };
  const dl = $("summary");
  dl.textContent = "";
  for (const k of Object.keys(labels)) {
    if (state.mode === "manual" && !["mode", "seconds_to_complete", "filled_manually"].includes(k)) continue;
    const dt = document.createElement("dt");
    dt.textContent = labels[k];
    const dd = document.createElement("dd");
    dd.textContent = String(lastMetrics[k]);
    dl.append(dt, dd);
  }
  $("claim").hidden = true;
  $("done").hidden = false;
  $("done").scrollIntoView({ behavior: "smooth", block: "start" });
}

function downloadCSV() {
  const keys = Object.keys(lastMetrics);
  const esc = (x) => `"${String(x).replace(/"/g, '""')}"`;
  const csv = keys.join(",") + "\n" + keys.map((k) => esc(lastMetrics[k])).join(",") + "\n";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "claimflow-session.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function again() {
  state.startedAt = null;
  state.mode = null;
  $("done").hidden = true;
  $("claim").hidden = true;
  $("desc").value = "";
  $("count").textContent = "0 / 1500";
  showStatus("");
  $("desc").focus();
}

// ---------- wiring ----------
$("desc").addEventListener("input", () => { $("count").textContent = $("desc").value.length + " / 1500"; });
$("example").addEventListener("click", () => { $("desc").value = EXAMPLE; $("count").textContent = EXAMPLE.length + " / 1500"; });
$("draft").addEventListener("click", draft);
$("manual").addEventListener("click", manual);
$("submit").addEventListener("click", submit);
$("csv").addEventListener("click", downloadCSV);
$("again").addEventListener("click", again);
resetFields();
