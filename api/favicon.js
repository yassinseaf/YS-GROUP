const { getSettings, absoluteUrl } = require("../lib/firestore-rest");

module.exports = async function handler(req, res) {
  let settings = {};
  try { settings = await getSettings(); } catch (error) { console.error("Favicon lookup failed", error); }
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const origin = `${protocol}://${host}`;
  const target = absoluteUrl(settings.faviconUrl || settings.logoUrl, origin, "/logo/default-favicon.png");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=0");
  res.statusCode = 302;
  res.setHeader("Location", target);
  res.end();
};
