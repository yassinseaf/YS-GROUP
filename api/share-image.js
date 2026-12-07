module.exports = async function handler(req, res) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const origin = `${protocol}://${host}`;
  try {
    const response = await fetch(`${origin}/logo/share-card2.png`);
    if (!response.ok) {
      res.status(502).send("Preview image unavailable");
      return;
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Content-Length", String(bytes.length));
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
    res.status(200).send(bytes);
  } catch (error) {
    console.error("Share image proxy failed", error);
    res.status(502).send("Preview image unavailable");
  }
};
