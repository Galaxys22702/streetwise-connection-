const find = id => document.getElementById(id);
const unlock = find("unlock");
const notice = find("notice");
const jobs = find("jobs");
const controls = find("controls");
const names = { setup: "Quick phone setup", transfer: "Transfer + setup", security: "Security setup", esim: "eSIM installation help" };
let key = "";
let offset = 0;
let timer;
let active;

function lock(message = "Queue locked.") {
  active?.abort();
  clearTimeout(timer);
  key = "";
  offset = 0;
  unlock.reset();
  jobs.replaceChildren();
  unlock.hidden = false;
  controls.hidden = true;
  notice.textContent = message;
}

async function request(change) {
  active?.abort();
  const controller = active = new AbortController();
  clearTimeout(timer);
  timer = setTimeout(() => lock(), 5 * 60000);
  notice.textContent = change ? "Saving…" : "Loading…";
  jobs.replaceChildren();
  for (const button of controls.querySelectorAll("button:not(#lock)")) button.disabled = true;
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("/api/appointments/queue?offset=" + offset, {
      method: change ? "PATCH" : "GET", signal: controller.signal, cache: "no-store",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: change ? JSON.stringify(change) : undefined
    });
    const data = await response.json();
    if (controller.signal.aborted) return;
    if (response.status === 401) return lock("Access denied. Check your owner key and queue configuration.");
    if (response.status === 409) {
      notice.textContent = data.error === "slot_reserved"
        ? "That time is already confirmed. Refresh and arrange a different time."
        : "The job changed. Refresh before trying again.";
      return;
    }
    if (!response.ok) throw new Error();
    if (change) {
      offset = 0;
      return request();
    }
    for (const job of data.jobs) render(job);
    unlock.hidden = true;
    controls.hidden = false;
    find("previous").disabled = offset === 0;
    find("next").disabled = !data.more;
    notice.textContent = data.jobs.length ? "Page " + (offset / 25 + 1) + " · Active requests first" : "No requests on this page.";
  } catch {
    if (active === controller && key) lock("Connection interrupted. Reopen the queue to verify its status.");
  } finally {
    clearTimeout(timeout);
    if (active === controller) find("refresh").disabled = false;
  }
}

function render(job) {
  const card = document.createElement("article");
  card.className = "job";
  function add(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    card.append(element);
    return element;
  }
  add("strong", job.day + " · " + job.slot + " · " + job.status.toUpperCase());
  add("h2", names[job.service]);
  add("p", job.email);
  add("small", "Reference " + job.id);
  const actions = add("div", "");
  actions.className = "actions";
  function action(label, to) {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => {
      if (window.confirm(label + " for " + job.day + " at " + job.slot + "? This does not send an email.")) {
        request({ id: job.id, from: job.status, to });
      }
    };
    actions.append(button);
  }
  if (job.status === "requested") action("Confirm appointment", "confirmed");
  if (job.status === "confirmed") action("Mark complete", "completed");
  if (["requested", "confirmed"].includes(job.status)) action("Cancel request", "cancelled");
  jobs.append(card);
}

unlock.onsubmit = event => {
  event.preventDefault();
  key = find("access").value;
  unlock.reset();
  request();
};
find("lock").onclick = () => lock();
find("refresh").onclick = () => request();
find("next").onclick = () => { offset += 25; request(); };
find("previous").onclick = () => { offset = Math.max(0, offset - 25); request(); };
window.addEventListener("pagehide", () => lock());
