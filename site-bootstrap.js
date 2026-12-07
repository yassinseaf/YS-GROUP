(async function () {
  "use strict";

  const isAdminPage = document.body.classList.contains("admin-body");
  const loader = document.getElementById("ys-loader");
  let showLoader = Boolean(loader);
  try {
    if (sessionStorage.getItem("ys-group-intro-seen") === "1") showLoader = false;
    else if (showLoader) sessionStorage.setItem("ys-group-intro-seen", "1");
  } catch (_) {}
  if (loader && !showLoader) loader.remove();
  const defaults = window.YSGroupSiteData ? window.YSGroupSiteData.defaults : null;
  window.YSGroupPublicData = defaults;
  window.YSGroupCloud = null;
  window.YSGroupCloudStatus = { available: false, publicDataError: null };

  async function loadScript(source) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = source;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`تعذّر تحميل الملف ${source}.`));
      document.body.append(script);
    });
  }

  try {
    const firebase = await import("./firebase-client.js");
    const repository = await import("./firebase-repository.js");
    window.YSGroupCloud = { ...firebase, ...repository };
    window.YSGroupCloudStatus.available = true;

    try {
      window.YSGroupPublicData = await repository.loadPublicSiteData();
      repository.watchPublicSiteData((data) => {
        window.YSGroupPublicData = data;
        window.dispatchEvent(new CustomEvent("ysgroup:data-updated", { detail: data }));
      });
    } catch (error) {
      window.YSGroupCloudStatus.publicDataError = error;
      console.error("Could not load public YS GROUP data from Firestore.", error);
    }
  } catch (error) {
    window.YSGroupCloudStatus.publicDataError = error;
    console.error("Firebase could not be initialized.", error);
  }

  try {
    await loadScript("./app.js");
    if (isAdminPage) await loadScript("./admin.js");
  } catch (error) {
    console.error("The YS GROUP application could not be started.", error);
  }
  if (loader && showLoader) {
    window.setTimeout(() => loader.classList.add("is-hidden"), 1100);
    window.setTimeout(() => loader.remove(), 1350);
  }
})();
