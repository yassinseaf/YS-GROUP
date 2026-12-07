const PROJECT_ID = "ys-group-9947f";
const API_KEY = "AIzaSyCGhtsJsV0HPsPwO983wyaw5eXgRkveYG4";

function value(field) {
  if (!field || typeof field !== "object") return undefined;
  if ("stringValue" in field) return field.stringValue;
  if ("integerValue" in field) return Number(field.integerValue);
  if ("booleanValue" in field) return field.booleanValue;
  if ("mapValue" in field) {
    const result = {};
    for (const [key, child] of Object.entries(field.mapValue.fields || {})) result[key] = value(child);
    return result;
  }
  if ("arrayValue" in field) return (field.arrayValue.values || []).map(value);
  return undefined;
}

async function getSettings() {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/siteSettings/current?key=${API_KEY}`;
  const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!response.ok) return {};
  const document = await response.json();
  const settings = {};
  for (const [key, field] of Object.entries(document.fields || {})) settings[key] = value(field);
  return settings;
}

function escapeHtml(input) {
  return String(input || "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function absoluteUrl(input, origin, fallback) {
  const candidate = typeof input === "string" && input.trim() ? input.trim() : fallback;
  try { return new URL(candidate, origin).href; } catch (_) { return new URL(fallback, origin).href; }
}

module.exports = { getSettings, escapeHtml, absoluteUrl };
