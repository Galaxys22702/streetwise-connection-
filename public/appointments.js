const form = document.querySelector("#request");
const fields = form.elements;
const button = form.querySelector("button");
const feedback = document.querySelector("#feedback");
const receipt = document.querySelector("#receipt");
const endpoint = "/api/appointments";
let requestId;

async function load() {
  if (!globalThis.crypto?.randomUUID || !globalThis.AbortSignal?.timeout) return;
  const response = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) return;
  const data = await response.json();
  if (!data.enabled) return;
  fields.day.min = data.min;
  fields.day.max = data.max;
  for (const slot of data.slots) {
    const hour = Number(slot.split(":")[0]);
    fields.slot.add(new Option((hour % 12 || 12) + (hour >= 12 ? " PM" : " AM"), slot));
  }
  form.hidden = false;
}

form.addEventListener("input", () => { requestId = null; feedback.textContent = ""; });
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (button.disabled || form.hidden) return;
  requestId ||= crypto.randomUUID();
  const payload = {
    id: requestId, email: fields.email.value.trim(), day: fields.day.value,
    service: fields.service.value, slot: fields.slot.value, consent: fields.consent.checked
  };
  const summary = fields.service.selectedOptions[0].text + " · " + payload.day + " · " +
    fields.slot.selectedOptions[0].text + " Las Vegas time";
  for (const field of fields) field.disabled = true;
  feedback.textContent = "Sending…";
  try {
    const response = await fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(15000)
    });
    if (response.status === 429) {
      feedback.textContent = "Too many attempts. Please wait 15 minutes or use the message option below.";
      return;
    }
    if (response.status === 400) {
      feedback.textContent = "Check your email, date and time. Reload for current dates if needed.";
      return;
    }
    const result = await response.json();
    if (!response.ok || !result.received || result.id !== payload.id) throw new Error();
    document.querySelector("#summary").textContent = summary + " · Reference " + result.id;
    form.reset();
    form.hidden = true;
    receipt.hidden = false;
    receipt.focus();
  } catch {
    feedback.textContent = "We couldn’t verify receipt. Retry with the same details or use the message option below.";
  } finally {
    for (const field of fields) field.disabled = false;
  }
});
load().catch(() => { /* The original message link works without the API. */ });
