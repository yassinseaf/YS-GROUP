const { getSettings, escapeHtml, absoluteUrl } = require("../lib/firestore-rest");

module.exports = async function handler(req, res) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const origin = `${protocol}://${host}`;
  const isProducts = req.query && req.query.page === "products";
  let settings = {};
  try { settings = await getSettings(); } catch (error) { console.error("Share metadata lookup failed", error); }

  const defaultTitle = isProducts ? "المنتجات | YS GROUP" : "YS GROUP | خزن وماكينات عدّ النقود";
  const title = settings.shareTitle || settings.pageTitle || defaultTitle;
  const description = settings.shareDescription || settings.metaDescription || "اكتشف منتجات YS GROUP من الخزن وماكينات عدّ النقود، وتواصل معنا للاستفسار.";
  const image = absoluteUrl(settings.shareImageUrl, origin, "/logo/share-card.png");
  const favicon = absoluteUrl(settings.faviconUrl, origin, "/logo/default-favicon.png");
  const canonical = `${origin}${isProducts ? "/products.html" : "/"}`;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><link rel="icon" href="${escapeHtml(favicon)}"><link rel="canonical" href="${escapeHtml(canonical)}"><meta property="og:type" content="website"><meta property="og:site_name" content="${escapeHtml(settings.siteName || "YS GROUP")}"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${escapeHtml(canonical)}"><meta property="og:image" content="${escapeHtml(image)}"><meta property="og:image:secure_url" content="${escapeHtml(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${escapeHtml(image)}"></head><body><p>${escapeHtml(title)}</p><a href="${escapeHtml(canonical)}">YS GROUP</a></body></html>`;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=0");
  res.status(200).send(html);
};
