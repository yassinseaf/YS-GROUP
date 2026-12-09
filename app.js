(() => {
  const toast = document.querySelector("[data-toast]");
  const toastMessage = toast && toast.querySelector("[data-toast-message]");
  const toastProgress = toast && toast.querySelector("[data-toast-progress]");
  let toastTimer;

  function showToast(message) {
    if (!toast || !toastMessage || !toastProgress) return;
    toastMessage.textContent = message;
    toast.classList.add("is-visible");
    toastProgress.classList.remove("is-running");
    void toastProgress.offsetWidth;
    toastProgress.classList.add("is-running");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
      toastProgress.classList.remove("is-running");
    }, 3200);
  }

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  const themeToggle = document.querySelector("[data-theme-toggle]");
  if (themeToggle) {
    let activeTheme = "light";
    try {
      const savedTheme = window.localStorage.getItem("ys-group-theme");
      if (savedTheme === "dark") {
        activeTheme = "dark";
      } else if (savedTheme && savedTheme !== "light") {
        window.localStorage.removeItem("ys-group-theme");
        showToast("تم تجاهل إعداد مظهر غير صالح.");
      }
    } catch (error) {
      showToast("تعذّر قراءة إعداد المظهر المحفوظ؛ استُخدم الوضع الفاتح.");
    }

    function applyTheme(theme) {
      activeTheme = theme;
      document.documentElement.dataset.theme = theme;
      const nextTheme = theme === "dark" ? "الفاتح" : "الداكن";
      themeToggle.setAttribute("aria-label", `التبديل إلى الوضع ${nextTheme}`);
      themeToggle.setAttribute("title", `التبديل إلى الوضع ${nextTheme}`);
      themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
      themeToggle.querySelector("[data-theme-label]").textContent = `الوضع ${nextTheme}`;

      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.content = theme === "dark" ? "#071f2b" : "#ffffff";
    }

    applyTheme(activeTheme);
    themeToggle.addEventListener("click", () => {
      const nextTheme = activeTheme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      try {
        window.localStorage.setItem("ys-group-theme", nextTheme);
      } catch (error) {
        showToast("تغيّر المظهر، لكن تعذّر حفظ اختيارك في هذا المتصفح.");
      }
    });
  }

  function ensureCoreCategories(data) {
    if (!data || !Array.isArray(data.categories)) return data;
    data.categories.sort((left, right) => (left.sortOrder || 0) - (right.sortOrder || 0));
    return data;
  }

  let siteData = ensureCoreCategories(window.YSGroupPublicData ||
    (window.YSGroupSiteData ? window.YSGroupSiteData.defaults : null));
  if (window.YSGroupCloudStatus && window.YSGroupCloudStatus.publicDataError && !document.body.classList.contains("admin-body")) {
    showToast("تعذّر تحميل آخر بيانات الموقع من Firestore؛ عُرضت البيانات الافتراضية مؤقتًا.");
  }

  function safeHttpsUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? url.href : "";
    } catch (error) {
      return "";
    }
  }

  function applyPublicSettings(data) {
    if (!data) return;
    const settings = data.settings || {};
    const setMeta = (selector, value) => { const element = document.querySelector(selector); if (element && value) element.setAttribute("content", value); };
    const title = settings.pageTitle || "YS GROUP | خزن وماكينات عدّ النقود";
    const description = settings.metaDescription || "YS GROUP — خزن وماكينات عدّ النقود.";
    document.title = title;
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:site_name"]', settings.siteName || "YS GROUP");
    setMeta('meta[property="og:title"]', settings.shareTitle || title);
    setMeta('meta[property="og:description"]', settings.shareDescription || description);
    setMeta('meta[name="twitter:title"]', settings.shareTitle || title);
    setMeta('meta[name="twitter:description"]', settings.shareDescription || description);
    const shareImage = safeHttpsUrl(settings.shareImageUrl || "") || (settings.shareImageUrl && settings.shareImageUrl.startsWith("/") ? new URL(settings.shareImageUrl, location.origin).href : "");
    if (shareImage) { setMeta('meta[property="og:image"]', shareImage); setMeta('meta[name="twitter:image"]', shareImage); }
    const logoUrl = safeHttpsUrl(settings.logoUrl || "");
    const faviconUrl = safeHttpsUrl(settings.faviconUrl || "") || logoUrl;
    if (faviconUrl) document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((link) => { link.href = faviconUrl; });
    if (logoUrl) document.querySelectorAll(".brand-image, .admin-brand img, .hero-art img, .about-brand img").forEach((image) => { image.src = logoUrl; });
    if (settings.loaderBackground && /^#[0-9a-f]{6}$/i.test(settings.loaderBackground)) document.documentElement.style.setProperty("--ys-loader-bg", settings.loaderBackground);
    const loader = document.getElementById("ys-loader");
    if (loader && settings.loaderBackground && /^#[0-9a-f]{6}$/i.test(settings.loaderBackground)) loader.style.background = settings.loaderBackground;
    const compactHomeCopy = {
      heroEyebrow: "الخزن وماكينات عدّ النقود",
      heroTitleMain: "حلول عملية",
      heroTitleAccent: "لأعمالك اليومية.",
      heroDescription: "استكشف المنتجات والموديلات بسهولة.",
      categoriesEyebrow: "الأقسام",
      categoriesTitleMain: "اختار القسم",
      categoriesTitleAccent: "وشوف المنتجات.",
      categoriesDescription: "خزن وماكينات عدّ النقود.",
      aboutEyebrow: "عن الشركة",
      aboutTitle: "YS GROUP",
      aboutDescription: "خزن وماكينات عدّ النقود. استكشف الموديلات وتواصل معنا لأي استفسار."
    };
    document.querySelectorAll("[data-site-content]").forEach((element) => {
      const key = element.dataset.siteContent;
      const value = compactHomeCopy[key] || data.content[key];
      if (typeof value === "string") element.textContent = value;
    });

    const phone = String(data.settings.phone || "").replace(/\D/g, "");
    if (/^\d{8,15}$/.test(phone)) {
      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent("مرحبا")}`;
      document.querySelectorAll("a.is-whatsapp").forEach((link) => { link.href = whatsappUrl; });
      document.querySelectorAll("a.is-call").forEach((link) => { link.href = `tel:+${phone}`; });
    }
    const social = data.settings.social || {};
    const whatsappUrl = safeHttpsUrl(social.whatsapp || "");
    if (whatsappUrl) {
      document.querySelectorAll("a.is-whatsapp").forEach((link) => { link.href = whatsappUrl; });
    }

    document.querySelectorAll("[data-site-social]").forEach((link) => {
      const network = link.dataset.siteSocial;
      const url = safeHttpsUrl(social[network] || "");
      link.hidden = !url;
      if (url) link.href = url;
    });
  }

  function renderHomeCategories(data) {
    const grid = document.querySelector("[data-category-grid]");
    if (!grid || !data) return;
    const templates = new Map(Array.from(grid.querySelectorAll("[data-category-id]"))
      .map((card) => [card.dataset.categoryId, card.cloneNode(true)]));
    const categories = data.categories.filter((category) => category.active && (category.id === "safes" || category.id === "counters"));
    const cards = categories.map((category, index) => {
      const templateId = category.type === "counter" ? "counters" : "safes";
      const template = templates.get(category.id) || templates.get(templateId);
      if (!template) return null;
      const card = template.cloneNode(true);
      card.dataset.categoryId = category.id;
      card.href = `products.html?category=${encodeURIComponent(category.id)}`;
      card.classList.remove("category-safe", "category-counter");
      if (category.type === "safe") card.classList.add("category-safe");
      if (category.type === "counter") card.classList.add("category-counter");
      const number = card.querySelector(".category-number");
      if (number) number.textContent = `${String(index + 1).padStart(2, "0")} / ${category.name}`;
      const name = card.querySelector("[data-category-name]");
      if (name) name.textContent = category.name;
      const action = card.querySelector("[data-category-action]");
      if (action) action.textContent = category.type === "counter" ? "اكتشف فئة الماكينات" : `اكتشف فئة ${category.name}`;
      const visual = card.querySelector(".category-visual");
      if (visual) {
        visual.classList.remove("safe-visual", "counter-visual", "generic-category-visual");
        if (category.type === "safe") visual.classList.add("safe-visual");
        else if (category.type === "counter") visual.classList.add("counter-visual");
        else {
          visual.classList.add("generic-category-visual");
          visual.replaceChildren();
          const mark = document.createElement("span");
          mark.className = "generated-art-mark";
          mark.textContent = category.name.trim().charAt(0);
          visual.append(mark);
        }
      }
      return card;
    }).filter(Boolean);

    grid.replaceChildren(...cards);
    if (!cards.length) {
      const empty = document.createElement("p");
      empty.className = "category-empty-state";
      empty.textContent = "لا توجد تصنيفات ظاهرة حاليًا.";
      grid.append(empty);
    }
  }

  function renderCatalogCategories(data) {
    const filterList = document.querySelector("[data-category-filter-list]");
    if (!filterList || !data) return;
    const categories = data.categories.filter((category) => category.active);
    const products = (data.products || []).filter((product) => product.active);
    const makeFilter = (value, label, count) => {
      const button = document.createElement("button");
      button.className = `filter-button${value === "all" ? " is-selected" : ""}`;
      button.type = "button";
      button.dataset.filter = value;
      button.setAttribute("aria-pressed", String(value === "all"));
      button.append(document.createTextNode(label));
      const number = document.createElement("span");
      number.textContent = String(count).padStart(2, "0");
      button.append(number);
      return button;
    };
    filterList.replaceChildren(makeFilter("all", "كل المنتجات", products.length));
    categories.forEach((category) => {
      const count = products.filter((product) => product.categoryId === category.id).length;
      filterList.append(makeFilter(category.id, category.name, count));
    });
    const count = document.querySelector("[data-catalog-category-count]");
    if (count) count.textContent = String(categories.length).padStart(2, "0");
  }

  function renderLiveProductCards(data) {
    const grid = document.querySelector("[data-product-grid]");
    if (!grid || !data) return [];
    const categories = new Map(data.categories.map((category) => [category.id, category]));
    const products = (data.products || []).filter((product) => product.active && categories.get(product.categoryId)?.active);
    grid.replaceChildren();

    products.forEach((product, index) => {
      const category = categories.get(product.categoryId);
      const card = document.createElement("article");
      card.className = "product-card live-product-card";
      card.dataset.productId = product.id;
      card.dataset.category = product.categoryId;
      card.dataset.categoryType = category.type;
      card.dataset.name = product.name;
      card.dataset.price = product.price || "";

      const art = document.createElement("div");
      art.className = `product-art generic-product-art${category.type === "safe" ? " safe-visual" : category.type === "counter" ? " counter-visual" : ""}`;
      const tag = document.createElement("span");
      tag.className = "product-tag";
      tag.textContent = `منتج ${String(index + 1).padStart(2, "0")}`;
      art.append(tag);

      const imageUrls = Array.isArray(product.imageUrls) ? product.imageUrls : [];
      if (imageUrls.length) {
        const image = document.createElement("img");
        image.className = "live-product-image";
        image.src = imageUrls[0];
        image.alt = product.name;
        image.loading = "lazy";
        image.decoding = "async";
        art.append(image);
        if (imageUrls.length > 1) {
          const thumbnails = document.createElement("div");
          thumbnails.className = "live-product-thumbnails";
          imageUrls.forEach((url, imageIndex) => {
            const thumbnailButton = document.createElement("button");
            thumbnailButton.className = `live-product-thumbnail${imageIndex === 0 ? " is-active" : ""}`;
            thumbnailButton.type = "button";
            thumbnailButton.setAttribute("aria-label", `عرض الصورة ${imageIndex + 1} من ${product.name}`);
            const thumbnailImage = document.createElement("img");
            thumbnailImage.src = url;
            thumbnailImage.alt = "";
            thumbnailImage.loading = "lazy";
            thumbnailButton.append(thumbnailImage);
            thumbnailButton.addEventListener("click", () => {
              image.src = url;
              thumbnails.querySelectorAll(".live-product-thumbnail").forEach((button) => button.classList.remove("is-active"));
              thumbnailButton.classList.add("is-active");
            });
            thumbnails.append(thumbnailButton);
          });
          art.append(thumbnails);
        }
      } else {
        art.setAttribute("aria-hidden", "true");
        const mark = document.createElement("span");
        mark.className = "generated-art-mark";
        mark.textContent = product.name.trim().charAt(0) || "YS";
        art.append(mark);
      }

      const content = document.createElement("div");
      content.className = "product-content";
      const meta = document.createElement("div");
      meta.className = "product-meta";
      meta.append(document.createTextNode(category.name));
      const favorite = document.createElement("button");
      favorite.className = "icon-button favorite-button";
      favorite.type = "button";
      favorite.dataset.favorite = product.id;
      favorite.setAttribute("aria-pressed", "false");
      favorite.setAttribute("aria-label", `إضافة ${product.name} إلى المفضلة`);
      const heart = document.createElement("span");
      heart.setAttribute("aria-hidden", "true");
      heart.textContent = "♡";
      favorite.append(heart);
      meta.append(favorite);

      const title = document.createElement("h2");
      title.textContent = product.name;
      const description = document.createElement("p");
      description.textContent = product.description;
      const footer = document.createElement("div");
      footer.className = "product-footer";
      const price = document.createElement("span");
      price.className = "price-prompt";
      price.textContent = product.price || "السعر عند التواصل";
      const addButton = document.createElement("button");
      addButton.className = "add-button";
      addButton.type = "button";
      addButton.dataset.buyProduct = product.id;
      addButton.setAttribute("aria-label", `عرض تفاصيل ${product.name}`);
      addButton.textContent = "التفاصيل";
      footer.append(price, addButton);
      content.append(meta, title, description, footer);
      card.append(art, content);
      grid.append(card);
    });
    return Array.from(grid.querySelectorAll("[data-product-id]"));
  }

  function renderHomeShowcase(data) {
    const grid = document.querySelector("[data-home-products-grid]");
    if (!grid || !data) return;
    const categories = new Map((data.categories || []).map((category) => [category.id, category]));
    const products = (data.products || []).filter((product) => product.active && categories.get(product.categoryId)?.active);
    const section = document.querySelector("#featured");
    if (section) section.hidden = products.length === 0;
    grid.replaceChildren();
    products.slice(0, 4).forEach((product, index) => {
      const category = categories.get(product.categoryId);
      const link = document.createElement("a");
      link.className = "home-product-card";
      link.href = `products.html?category=${encodeURIComponent(product.categoryId)}`;
      const imageWrap = document.createElement("div");
      imageWrap.className = "home-product-image";
      const image = document.createElement("img");
      const urls = Array.isArray(product.imageUrls) ? product.imageUrls : [];
      image.src = urls[0] || "logo/ys-group-mark.png";
      image.alt = product.name;
      image.loading = index < 2 ? "eager" : "lazy";
      imageWrap.append(image);
      const info = document.createElement("div");
      info.className = "home-product-info";
      const type = document.createElement("span");
      type.textContent = category.name;
      const title = document.createElement("h3");
      title.textContent = product.name;
      const price = document.createElement("strong");
      price.textContent = product.price || "السعر عند الاستفسار";
      info.append(type, title, price);
      link.append(imageWrap, info);
      grid.append(link);
    });
    const heroImage = document.querySelector("[data-home-hero-image]");
    const heroName = document.querySelector("[data-home-hero-name]");
    const first = products.find((product) => Array.isArray(product.imageUrls) && product.imageUrls.length);
    if (heroImage && first) {
      heroImage.src = first.imageUrls[0];
      heroImage.alt = first.name;
      if (heroName) heroName.textContent = first.name;
    }
  }

  function renderHomeReviews(data) {
    const section = document.querySelector("[data-home-reviews]");
    const grid = document.querySelector("[data-home-reviews-grid]");
    const reviews = Array.isArray(data && data.reviews) ? data.reviews.filter((review) => review && review.active && review.text) : [];
    if (!section || !grid || !reviews.length) return;
    grid.replaceChildren();
    reviews.slice(0, 6).forEach((review) => {
      const card = document.createElement("article");
      card.className = "home-review-card";
      const stars = document.createElement("span");
      stars.className = "home-review-stars";
      stars.textContent = "★".repeat(Math.max(1, Math.min(5, Number(review.rating) || 5)));
      const quote = document.createElement("p");
      quote.textContent = review.text;
      const author = document.createElement("strong");
      author.textContent = review.name || "عميل";
      card.append(stars, quote, author);
      grid.append(card);
    });
    section.hidden = false;
  }

  applyPublicSettings(siteData);
  renderHomeCategories(siteData);
  renderHomeShowcase(siteData);
  renderHomeReviews(siteData);
  renderCatalogCategories(siteData);
  let renderedProductCards = renderLiveProductCards(siteData);

  const menuToggle = document.querySelector(".menu-toggle");
  const primaryNav = document.querySelector(".primary-nav");
  if (menuToggle && primaryNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      primaryNav.classList.toggle("is-open", !isOpen);
    });

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        primaryNav.classList.remove("is-open");
      });
    });
  }

  // Scroll reveal: progressive, subtle entrances with a safe fallback.
  const revealTargets = document.querySelectorAll(
    ".section-heading, .category-card, .about-brand, .about-copy, .about-aside, .closing-inner, .catalog-hero-inner > div, .catalog-tools, .filter-panel, .results-heading, .product-card, .home-product-card, .home-benefit, .inquiry-panel"
  );

  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealTargets.forEach((element, index) => {
      element.classList.add("reveal-on-scroll");
      const siblingIndex = Array.from(element.parentElement.children).indexOf(element);
      element.style.setProperty("--reveal-delay", `${Math.min(siblingIndex * 65, 195)}ms`);
      if (element.matches(".about-brand, .about-aside, .filter-panel")) {
        element.classList.add("reveal-from-side");
      }
    });

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -28px 0px" });

    revealTargets.forEach((element) => revealObserver.observe(element));
  }

  const productGrid = document.querySelector("[data-product-grid]");
  if (!productGrid) {
    window.addEventListener("ysgroup:data-updated", (event) => {
      const next = ensureCoreCategories(event.detail);
      if (!next) return;
      siteData = next;
      applyPublicSettings(next);
      renderHomeCategories(next);
      renderHomeShowcase(next);
      renderHomeReviews(next);
      renderCatalogCategories(next);
    });
    return;
  }

  let productCards = renderedProductCards;
  let productsById = new Map((siteData && siteData.products ? siteData.products : []).map((product) => [product.id, product]));
  const searchInput = document.querySelector("[data-search]");
  const sortSelect = document.querySelector("[data-sort]");
  const priceMinInput = document.querySelector("[data-price-min]");
  const priceMaxInput = document.querySelector("[data-price-max]");
  const priceRangeFill = document.querySelector("[data-price-range-fill]");
  const priceMinLabel = document.querySelector("[data-price-min-label]");
  const priceMaxLabel = document.querySelector("[data-price-max-label]");
  const priceHint = document.querySelector("[data-price-hint]");
  const resultCount = document.querySelector("[data-result-count]");
  const emptyState = document.querySelector("[data-empty-state]");
  const inquiryPanel = document.querySelector("[data-inquiry-panel]");
  const inquiryList = document.querySelector("[data-inquiry-list]");
  const inquiryEmpty = document.querySelector("[data-inquiry-empty]");
  const copyFallback = document.querySelector("[data-copy-fallback]");
  let categoryFilters = Array.from(document.querySelectorAll("[data-filter]"));
  const viewButtons = Array.from(document.querySelectorAll("[data-view]"));
  const favoriteFilter = document.querySelector("[data-show-favorites]");
  let categoryNames = new Map((siteData ? siteData.categories : []).map((category) => [category.id, category.name]));
  function resolveCategoryFilter(value, categories) {
    const category = categories.find((item) => item.id === value);
    if (category) return category.active ? category.id : "all";
    const type = value === "safes" ? "safe" : value === "counters" ? "counter" : "";
    const matchingCategory = categories.find((item) => item.active && item.type === type);
    return matchingCategory ? matchingCategory.id : "all";
  }

  let validProductKeys = new Set(productCards.map((card) => `product:${card.dataset.productId}`));
  let favorites = loadSet("ys-group-favorites", validProductKeys);
  let inquiryItems = loadSet("ys-group-inquiry", validProductKeys);

  let activeCategory = resolveCategoryFilter(
    new URLSearchParams(window.location.search).get("category") || "all",
    siteData ? siteData.categories : []
  );
  let favoritesOnly = false;
  let searchTerm = "";
  let priceBounds = { min: 0, max: 0, available: false };
  let selectedPriceMin = 0;
  let selectedPriceMax = 0;
  function numericPrice(value) {
    const normalized = String(value || "").replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
    const match = normalized.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : null;
  }

  function configurePriceFilter() {
    const applicableCards = productCards.filter(card =>
      activeCategory === "all" || (activeCategory.startsWith("type:") ? card.dataset.categoryType === activeCategory.slice(5) : card.dataset.category === activeCategory)
    );
    const values = applicableCards.map(card => numericPrice(card.dataset.price))
      .filter(value => value !== null && Number.isFinite(value));
    priceBounds.available = values.length > 0;
    priceBounds.min = values.length ? Math.min(...values) : 0;
    priceBounds.max = values.length ? Math.max(...values) : 0;
    selectedPriceMin = priceBounds.min;
    selectedPriceMax = priceBounds.max;
    if (priceMinInput && priceMaxInput) {
      [priceMinInput, priceMaxInput].forEach(input => {
        input.min = String(priceBounds.min);
        input.max = String(priceBounds.max || priceBounds.min);
        input.step = "any";
        input.disabled = !priceBounds.available || priceBounds.min === priceBounds.max;
      });
      priceMinInput.value = String(priceBounds.min);
      priceMaxInput.value = String(priceBounds.max);
    }
    if (priceHint) priceHint.textContent = !priceBounds.available
      ? "لا توجد أسعار رقمية ضمن الفئة المختارة حاليًا."
      : priceBounds.min === priceBounds.max
        ? "السعر في الفئة المختارة ثابت عند قيمة واحدة."
        : "يتحدّث النطاق حسب الفئة المختارة؛ حرّك المقبضين للتصفية.";
    updatePriceLabels();
  }

  function formatPrice(value) {
    return new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(value) + " ج.م";
  }

  function updatePriceLabels() {
    if (priceMinLabel) priceMinLabel.textContent = priceBounds.available ? formatPrice(selectedPriceMin) : "غير متاح";
    if (priceMaxLabel) priceMaxLabel.textContent = priceBounds.available ? formatPrice(selectedPriceMax) : "غير متاح";
    if (priceRangeFill) {
      const range = priceBounds.max - priceBounds.min;
      const minimumPosition = range > 0 ? (selectedPriceMin - priceBounds.min) / range * 100 : 0;
      const maximumPosition = range > 0 ? (selectedPriceMax - priceBounds.min) / range * 100 : 0;
      priceRangeFill.style.left = `${minimumPosition}%`;
      priceRangeFill.style.width = `${Math.max(0, maximumPosition - minimumPosition)}%`;
    }
  }

  function loadSet(key, allowedItems) {
    let storedValue;
    try {
      storedValue = window.localStorage.getItem(key);
    } catch (error) {
      showToast("تعذّر الوصول إلى التخزين المحلي في هذا المتصفح.");
      return new Set();
    }
    if (!storedValue) return new Set();
    try {
      const value = JSON.parse(storedValue);
      if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
        const validItems = value.filter((item) => allowedItems.has(item));
        if (validItems.length !== value.length) {
          try { window.localStorage.setItem(key, JSON.stringify(validItems)); } catch (error) {
            showToast("تعذّر تحديث بيانات القوائم المحفوظة.");
          }
        }
        return new Set(validItems);
      }
    } catch (error) {
      // Invalid local data is discarded below.
    }
    try { window.localStorage.removeItem(key); } catch (error) {
      showToast("تعذّر إصلاح بيانات القوائم المحفوظة.");
    }
    return new Set();
  }

  function saveSet(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(Array.from(value))); }
    catch (error) { showToast("تعذّر حفظ التغييرات في التخزين المحلي."); }
  }

  function productName(key) {
    const product = productsById.get(key.replace(/^product:/, ""));
    return product ? product.name : "منتج غير متاح";
  }

  function updateCounts() {
    document.querySelectorAll("[data-favorite-count]").forEach((element) => {
      element.textContent = String(favorites.size);
    });
    document.querySelectorAll("[data-inquiry-count]").forEach((element) => {
      element.textContent = String(inquiryItems.size);
    });
  }

  function updateCardButtons() {
    productCards.forEach((card) => {
      const key = `product:${card.dataset.productId}`;
      const favoriteButton = card.querySelector("[data-favorite]");
      const addButton = card.querySelector("[data-add-product]");
      const isFavorite = favorites.has(key);
      const isSelected = inquiryItems.has(key);
      if (favoriteButton) {
        favoriteButton.setAttribute("aria-pressed", String(isFavorite));
        favoriteButton.setAttribute("aria-label", `${isFavorite ? "إزالة" : "إضافة"} ${productName(key)} ${isFavorite ? "من" : "إلى"} المفضلة`);
        favoriteButton.querySelector("span").textContent = isFavorite ? "♥" : "♡";
      }
      if (addButton) {
        addButton.setAttribute("aria-pressed", String(isSelected));
        addButton.textContent = "التفاصيل";
      }
    });
  }

  function updateInquiryPanel() {
    updateCounts();
    if (inquiryList) {
      inquiryList.replaceChildren();
      inquiryItems.forEach((key) => {
        const chip = document.createElement("li");
        chip.textContent = productName(key);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.dataset.removeInquiryProduct = key;
        remove.setAttribute("aria-label", `إزالة ${productName(key)} من الاستفسار`);
        remove.textContent = "إزالة";
        chip.append(remove);
        inquiryList.append(chip);
      });
    }
    if (inquiryEmpty) inquiryEmpty.hidden = inquiryItems.size > 0;
    const sendButton = document.querySelector("[data-send-inquiry]");
    if (sendButton) sendButton.disabled = inquiryItems.size === 0;
  }

  function updateFilters() {
    categoryFilters.forEach((button) => {
      const selected = button.dataset.filter === activeCategory;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    if (favoriteFilter) {
      favoriteFilter.setAttribute("aria-pressed", String(favoritesOnly));
      favoriteFilter.classList.toggle("is-selected", favoritesOnly);
    }
  }

  function renderProducts() {
    const sortMode = sortSelect ? sortSelect.value : "default";
    const priceRangeChanged = priceBounds.available
      && (selectedPriceMin > priceBounds.min || selectedPriceMax < priceBounds.max);
    const visibleCards = productCards.filter((card) => {
      const key = `product:${card.dataset.productId}`;
      const matchesCategory = activeCategory === "all" || (activeCategory.startsWith("type:") ? card.dataset.categoryType === activeCategory.slice(5) : card.dataset.category === activeCategory);
      const matchesSearch = card.dataset.name.toLocaleLowerCase("ar").includes(searchTerm);
      const matchesFavorites = !favoritesOnly || favorites.has(key);
      const price = numericPrice(card.dataset.price);
      const matchesPrice = !priceRangeChanged || (
        price !== null && price >= selectedPriceMin && price <= selectedPriceMax
      );
      return matchesCategory && matchesSearch && matchesFavorites && matchesPrice;
    });
    if (sortMode === "name-asc") visibleCards.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name, "ar"));
    else if (sortMode === "name-desc") visibleCards.sort((a, b) => b.dataset.name.localeCompare(a.dataset.name, "ar"));
    visibleCards.forEach((card) => productGrid.append(card));
    productCards.forEach((card) => { card.hidden = !visibleCards.includes(card); });
    resultCount.textContent = visibleCards.length === 0 ? "لا توجد منتجات مطابقة" : `يتم عرض ${visibleCards.length} منتجات`;
    productGrid.hidden = visibleCards.length === 0;
    emptyState.hidden = visibleCards.length !== 0;
    updateFilters();
    updateCardButtons();
    updateInquiryPanel();
  }

  function bindCategoryFilterButtons() {
    categoryFilters = Array.from(document.querySelectorAll("[data-filter]"));
    categoryFilters.forEach((button) => button.addEventListener("click", () => {
      activeCategory = button.dataset.filter;
      favoritesOnly = false;
      searchTerm = "";
      if (searchInput) searchInput.value = "";
      configurePriceFilter();
      renderProducts();
    }));
  }

  let selectedMainType = "";
  const stepMain = document.querySelector("[data-step-main]");
  const stepSub = document.querySelector("[data-step-sub]");
  const mainChoiceList = document.querySelector("[data-main-category-list]");
  const subChoiceList = document.querySelector("[data-subcategory-list]");
  const productsArea = document.querySelector("[data-catalog-products]");
  const subHeading = document.querySelector("[data-subcategory-heading]");
  const stepBack = document.querySelector("[data-step-back]");

  function makeStepChoice(label, detail, value) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "catalog-sub-choice";
    button.dataset.stepCategory = value;
    const title = document.createElement("strong");
    title.textContent = label;
    button.append(title);
    if (detail) {
      const caption = document.createElement("span");
      caption.textContent = detail;
      button.append(caption);
    }
    return button;
  }

  function showCatalogProducts(categoryValue) {
    activeCategory = categoryValue;
    favoritesOnly = false;
    searchTerm = "";
    if (searchInput) searchInput.value = "";
    if (productsArea) productsArea.hidden = false;
    configurePriceFilter();
    renderProducts();
    if (productsArea) productsArea.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderSubcategoryChoices(type, selectedId = "") {
    if (!subChoiceList) return;
    selectedMainType = type;
    const rootId = type === "counter" ? "counters" : "safes";
    const categories = (siteData.categories || []).filter((category) => category.active && category.type === type && category.id !== rootId);
    subChoiceList.replaceChildren();
    categories.forEach((category) => {
      const count = (siteData.products || []).filter((product) => product.active && product.categoryId === category.id).length;
      const button = makeStepChoice(category.name, count ? `${count} موديل` : "استكشف القسم", category.id);
      if (selectedId === category.id) button.classList.add("is-selected");
      subChoiceList.append(button);
    });
    const allLabel = type === "counter" ? "كل ماكينات العد" : "كل الخزن";
    const allButton = makeStepChoice(allLabel, "عرض كل الموديلات", `type:${type}`);
    if (!categories.length || selectedId === `type:${type}`) allButton.classList.add("is-selected");
    subChoiceList.append(allButton);
    if (subHeading) subHeading.textContent = type === "counter" ? "اختار نوع الماكينة" : "اختار نوع الخزنة";
    if (stepMain) stepMain.hidden = true;
    if (stepSub) stepSub.hidden = false;
    if (productsArea) productsArea.hidden = !selectedId || selectedId === rootId;
    if (selectedId && selectedId !== rootId) {
      activeCategory = selectedId;
      configurePriceFilter();
      renderProducts();
    } else if (!selectedId) {
      activeCategory = "all";
    }
  }

  function renderMainChoices() {
    selectedMainType = "";
    activeCategory = "all";
    if (stepMain) stepMain.hidden = false;
    if (stepSub) stepSub.hidden = true;
    if (productsArea) productsArea.hidden = true;
    if (mainChoiceList) {
      mainChoiceList.querySelectorAll("[data-main-category]").forEach((button) => {
        const type = button.dataset.mainCategory;
        const categories = (siteData.categories || []).filter((category) => category.active && category.type === type);
        const total = (siteData.products || []).filter((product) => product.active && categories.some((category) => category.id === product.categoryId)).length;
        const caption = button.querySelector("span:last-child");
        if (caption) caption.textContent = total ? `${total} موديل متاح` : "استكشف القسم";
      });
    }
  }

  if (mainChoiceList) mainChoiceList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-main-category]");
    if (!button) return;
    renderSubcategoryChoices(button.dataset.mainCategory);
  });
  if (subChoiceList) subChoiceList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-step-category]");
    if (!button) return;
    button.parentElement.querySelectorAll("button").forEach((item) => item.classList.toggle("is-selected", item === button));
    showCatalogProducts(button.dataset.stepCategory);
  });
  if (stepBack) stepBack.addEventListener("click", renderMainChoices);

  function refreshCatalogStepper() {
    if (selectedMainType) {
      const currentId = activeCategory === "all" ? "" : activeCategory;
      renderSubcategoryChoices(selectedMainType, currentId);
      if (productsArea) productsArea.hidden = !currentId || currentId === (selectedMainType === "counter" ? "counters" : "safes");
      return;
    }
    const requested = new URLSearchParams(window.location.search).get("category") || "";
    const requestedCategory = (siteData.categories || []).find((category) => category.id === requested && category.active);
    if (requestedCategory && (requestedCategory.type === "counter" || requestedCategory.type === "safe")) {
      renderSubcategoryChoices(requestedCategory.type, requestedCategory.id);
    } else {
      renderMainChoices();
    }
  }

  window.addEventListener("ysgroup:data-updated", (event) => {
    const next = ensureCoreCategories(event.detail);
    if (!next) return;
    siteData = next;
    applyPublicSettings(next);
    renderHomeCategories(next);
    renderHomeShowcase(next);
    renderHomeReviews(next);
    renderCatalogCategories(next);
    const nextCards = renderLiveProductCards(next);
    renderedProductCards = nextCards;
    productCards = nextCards;
    productsById = new Map((next.products || []).map((product) => [product.id, product]));
    categoryNames = new Map((next.categories || []).map((category) => [category.id, category.name]));
    validProductKeys = new Set(productCards.map((card) => `product:${card.dataset.productId}`));
    favorites = new Set(Array.from(favorites).filter((key) => validProductKeys.has(key)));
    inquiryItems = new Set(Array.from(inquiryItems).filter((key) => validProductKeys.has(key)));
    bindCategoryFilterButtons();
    if (!selectedMainType) activeCategory = resolveCategoryFilter(activeCategory, next.categories || []);
    refreshCatalogStepper();
    configurePriceFilter();
    renderProducts();
  });

  bindCategoryFilterButtons();

  function toggleFavorite(key) {
    if (favorites.has(key)) {
      favorites.delete(key);
      showToast(`أُزيل ${productName(key)} من المفضلة.`);
    } else {
      favorites.add(key);
      showToast(`أُضيف ${productName(key)} إلى المفضلة.`);
    }
    saveSet("ys-group-favorites", favorites);
    renderProducts();
  }

  bindCategoryFilterButtons();
  if (searchInput) searchInput.addEventListener("input", () => {
    searchTerm = searchInput.value.trim().toLocaleLowerCase("ar");
    renderProducts();
  });
  if (sortSelect) sortSelect.addEventListener("change", renderProducts);
  [priceMinInput, priceMaxInput].filter(Boolean).forEach((input) => {
    const raiseHandle = () => {
      priceMinInput.style.zIndex = input === priceMinInput ? "2" : "1";
      priceMaxInput.style.zIndex = input === priceMaxInput ? "2" : "1";
    };
    input.addEventListener("focus", raiseHandle);
    input.addEventListener("pointerdown", raiseHandle);
  });
  if (priceMinInput) priceMinInput.addEventListener("input", () => {
    selectedPriceMin = Math.min(Number(priceMinInput.value), selectedPriceMax);
    priceMinInput.value = String(selectedPriceMin);
    priceMaxInput.value = String(selectedPriceMax);
    updatePriceLabels();
    renderProducts();
  });
  if (priceMaxInput) priceMaxInput.addEventListener("input", () => {
    selectedPriceMax = Math.max(Number(priceMaxInput.value), selectedPriceMin);
    priceMinInput.value = String(selectedPriceMin);
    priceMaxInput.value = String(selectedPriceMax);
    updatePriceLabels();
    renderProducts();
  });

  viewButtons.forEach((button) => button.addEventListener("click", () => {
    const isList = button.dataset.view === "list";
    productGrid.classList.toggle("is-list", isList);
    viewButtons.forEach((viewButton) => viewButton.setAttribute("aria-pressed", String(viewButton === button)));
  }));

  const detailOverlay=document.querySelector("[data-product-detail]"),detailContent=document.querySelector("[data-detail-content]");
  function closeProductDetails(){if(!detailOverlay||detailOverlay.hidden)return;detailOverlay.classList.remove("is-open");document.body.classList.remove("product-detail-open");detailOverlay.setAttribute("aria-hidden","true");window.setTimeout(()=>{detailOverlay.hidden=true;},220);}
  function openProductDetails(productId){
    const product=productsById.get(productId);if(!product||!detailOverlay||!detailContent)return;
    const category=(siteData.categories||[]).find(item=>item.id===product.categoryId),images=Array.isArray(product.imageUrls)?product.imageUrls:[];
    detailContent.replaceChildren();const layout=document.createElement("div");layout.className="product-detail-layout";
    const gallery=document.createElement("div");gallery.className="product-detail-gallery";const hero=document.createElement("div");hero.className="product-detail-hero-image";
    if(images.length){const img=document.createElement("img");img.src=images[0];img.alt=product.name;img.decoding="async";hero.append(img);}else{const placeholder=document.createElement("span");placeholder.textContent=product.name.trim().charAt(0)||"YS";hero.append(placeholder);}gallery.append(hero);
    if(images.length>1){const thumbs=document.createElement("div");thumbs.className="product-detail-thumbnails";images.forEach((url,index)=>{const button=document.createElement("button");button.type="button";button.className=`product-detail-thumb${index===0?" is-active":""}`;button.setAttribute("aria-label",`عرض الصورة ${index+1}`);const img=document.createElement("img");img.src=url;img.alt="";img.loading="lazy";button.append(img);button.addEventListener("click",()=>{const main=hero.querySelector("img");if(main)main.src=url;thumbs.querySelectorAll("button").forEach(x=>x.classList.remove("is-active"));button.classList.add("is-active");});thumbs.append(button);});gallery.append(thumbs);}
    const info=document.createElement("div");info.className="product-detail-info";const eyebrow=document.createElement("p");eyebrow.className="product-detail-eyebrow";eyebrow.textContent=category?category.name:"منتجات YS GROUP";
    const title=document.createElement("h2");title.id="product-detail-title";title.textContent=product.name;const price=document.createElement("p");price.className="product-detail-price";price.textContent=product.price||"السعر عند التواصل";
    const dh=document.createElement("h3");dh.textContent="نبذة عن المنتج";const desc=document.createElement("p");desc.className="product-detail-description";desc.textContent=product.description||"لا يوجد وصف إضافي لهذا المنتج.";info.append(eyebrow,title,price,dh,desc);
    const facts=document.createElement("div");facts.className="product-detail-facts";const addFact=(label,value)=>{if(!value)return;const fact=document.createElement("div");fact.className="product-detail-fact";const strong=document.createElement("strong");strong.textContent=label;const span=document.createElement("span");span.textContent=value;fact.append(strong,span);facts.append(fact);};addFact("الموديل / رقم المنتج",product.model||"");addFact("التصنيف",category?category.name:"");if(facts.childElementCount)info.append(facts);
    if(product.specifications){const h=document.createElement("h3");h.textContent="المواصفات والتفاصيل";const p=document.createElement("p");p.className="product-detail-specs";p.textContent=product.specifications;info.append(h,p);}
    const actions=document.createElement("div");actions.className="product-detail-actions";const buy=document.createElement("a");buy.className="product-detail-buy";buy.target="_blank";buy.rel="noopener noreferrer";buy.textContent="استفسر عن المنتج عبر واتساب";
    const settings=siteData.settings||{},whatsapp=String(settings.orderWhatsapp||settings.phone||"").replace(/\D/g,"");
    if(/^\d{8,15}$/.test(whatsapp)){const message=["مرحبًا، أود الاستفسار عن أحد منتجات YS GROUP.","",`اسم المنتج: ${product.name}`,`التصنيف: ${category?category.name:"غير محدد"}`,`الموديل: ${product.model||"غير محدد"}`,`السعر الظاهر بالكتالوج: ${product.price||"يرجى إرسال السعر"}`,"","الوصف:",product.description||"غير متوفر","","المواصفات والتفاصيل:",product.specifications||"لم تُضف مواصفات إضافية","",`رابط المنتج: ${window.location.origin}${window.location.pathname}#product-${encodeURIComponent(product.id)}`].join("\n");buy.href=`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;}
    else{buy.href="#";buy.setAttribute("aria-disabled","true");buy.addEventListener("click",e=>{e.preventDefault();showToast("رقم واتساب الاستفسارات غير مضبوط في لوحة الإدارة.");});}
    actions.append(buy);info.append(actions);layout.append(gallery,info);detailContent.append(layout);detailOverlay.hidden=false;detailOverlay.setAttribute("aria-hidden","false");document.body.classList.add("product-detail-open");requestAnimationFrame(()=>detailOverlay.classList.add("is-open"));detailOverlay.querySelector("[data-detail-close]").focus();
  }
  productGrid.addEventListener("click",event=>{const favorite=event.target.closest("[data-favorite]"),buy=event.target.closest("[data-buy-product]");if(favorite){toggleFavorite(`product:${favorite.dataset.favorite}`);return;}if(buy)openProductDetails(buy.dataset.buyProduct);});
  if(detailOverlay){detailOverlay.querySelector("[data-detail-close]").addEventListener("click",closeProductDetails);detailOverlay.addEventListener("click",event=>{if(event.target===detailOverlay)closeProductDetails();});document.addEventListener("keydown",event=>{if(event.key==="Escape")closeProductDetails();});}

  if (inquiryList) inquiryList.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove-inquiry-product]");
    if (!remove) return;
    inquiryItems.delete(remove.dataset.removeInquiryProduct);
    saveSet("ys-group-inquiry", inquiryItems);
    updateCardButtons();
    updateInquiryPanel();
  });

  if (favoriteFilter) favoriteFilter.addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;
    if (activeCategory !== "all") {
      activeCategory = "all";
      configurePriceFilter();
    }
    renderProducts();
  });
  document.querySelector("[data-reset-filters]")?.addEventListener("click", () => {
    activeCategory = "all";
    favoritesOnly = false;
    searchTerm = "";
    if (searchInput) searchInput.value = "";
    configurePriceFilter();
    renderProducts();
  });

  const initialFilter = categoryFilters.find((button) => button.dataset.filter === activeCategory);
  if (!initialFilter) activeCategory = "all";
  refreshCatalogStepper();
  configurePriceFilter();
  updateFilters();
  renderProducts();
})();