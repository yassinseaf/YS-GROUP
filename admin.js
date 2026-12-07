(() => {
  "use strict";

  const cloud = window.YSGroupCloud;
  const setupGate = document.querySelector("[data-setup-gate]");
  const adminShell = document.querySelector("[data-admin-shell]");
  const setupFeedback = document.querySelector("[data-setup-feedback]");
  const loginForm = document.querySelector("[data-admin-login]");
  const setupControls = document.querySelector("[data-setup-controls]");
  const feedback = document.querySelector("[data-admin-feedback]");
  const categoryForm = document.querySelector("[data-category-form]");
  const productForm = document.querySelector("[data-product-form]");
  const contentForm = document.querySelector("[data-content-form]");
  const settingsForm = document.querySelector("[data-settings-form]");
  const categoryDialog = document.querySelector("[data-category-dialog]");
  const productDialog = document.querySelector("[data-product-dialog]");
  const detailDialog = document.querySelector("[data-detail-dialog]");
  const statusLabels = { new: "جديدة", "in-progress": "قيد المتابعة", resolved: "مكتملة" };
  const statusValues = new Set(Object.keys(statusLabels));
  const categoryTypes = { safe: "خزنة", counter: "ماكينة عدّ", generic: "رسم عام" };
  const sectionLabels = {
    overview: "نظرة عامة",
    catalog: "المنتجات والتصنيفات",
    inquiries: "الاستفسارات",
    content: "محتوى الصفحات",
    settings: "إعدادات الموقع",
    users: "المستخدمون",
    analytics: "الإحصاءات والنشاط"
  };
  const views = Array.from(document.querySelectorAll("[data-admin-view]"));
  const tabs = Array.from(document.querySelectorAll("[data-admin-tab]"));
  let state = null;
  let activeInquiryId = null;
  let productImageItems = [];
  const CLOUDINARY_CLOUD_NAME = "km8hcms3";
  const CLOUDINARY_UPLOAD_PRESET = "ys_group_products";
  const MAX_PRODUCT_IMAGES = 8;
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function firebaseMessage(error) {
    const messages = {
      "permission-denied": "ليست لديك صلاحية لهذا الإجراء أو لم تُنشر قواعد Firestore بعد.",
      "unavailable": "خدمة Firebase غير متاحة مؤقتًا. حاول بعد قليل.",
      "auth/invalid-credential": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      "auth/invalid-email": "صيغة البريد الإلكتروني غير صحيحة.",
      "auth/operation-not-allowed": "فعّل موفر Email/Password من Firebase Authentication أولًا.",
      "auth/user-disabled": "تم إيقاف هذا الحساب من Firebase Authentication.",
      "auth/too-many-requests": "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.",
      "auth/network-request-failed": "تعذّر الاتصال. تحقق من الإنترنت وحاول مجددًا."
    };
    return messages[error.code] || error.message || "حدث خطأ غير متوقع.";
  }

  function showGateFeedback(target, message, isError) {
    target.textContent = message;
    target.classList.toggle("is-error", Boolean(isError));
  }

  function showFeedback(message, isError) {
    feedback.textContent = message;
    feedback.classList.toggle("is-error", Boolean(isError));
    feedback.hidden = false;
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "تاريخ غير متاح";
    return new Intl.DateTimeFormat("ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }).format(date);
  }

  function renderActivity(target, limit) {
    target.replaceChildren();
    const events = state.activity.slice(0, limit || state.activity.length);
    if (!events.length) {
      target.append(makeElement("p", "admin-muted admin-empty-copy", "لا توجد تغييرات مسجلة بعد."));
      return;
    }
    events.forEach((event) => {
      const row = makeElement("article", "admin-activity-item");
      const dot = makeElement("span", "admin-activity-dot");
      dot.setAttribute("aria-hidden", "true");
      const copy = makeElement("div", "admin-activity-copy");
      copy.append(makeElement("strong", "", event.message));
      if (event.actorEmail) copy.append(makeElement("span", "admin-muted", event.actorEmail));
      copy.append(makeElement("time", "", formatDate(event.at)));
      row.append(dot, copy);
      target.append(row);
    });
  }

  function renderOverview() {
    const activeCategories = state.categories.filter((category) => category.active).length;
    const activeProducts = state.products.filter((product) => product.active).length;
    const openInquiries = state.inquiries.filter((inquiry) => inquiry.status !== "resolved").length;
    document.querySelector("[data-stat-products]").textContent = String(activeProducts);
    document.querySelector("[data-stat-categories]").textContent = String(activeCategories);
    document.querySelector("[data-stat-total]").textContent = String(state.inquiries.length);
    document.querySelector("[data-stat-open]").textContent = String(openInquiries);
    document.querySelector("[data-category-count]").textContent = String(state.categories.length);
    document.querySelector("[data-total-count]").textContent = String(state.inquiries.length);
    renderActivity(document.querySelector("[data-overview-activity]"), 5);
  }

  function renderCategories() {
    const list = document.querySelector("[data-category-list]");
    list.replaceChildren();
    document.querySelector("[data-catalog-summary]").textContent =
      `${state.categories.length} تصنيفات، ${state.categories.filter((category) => category.active).length} ظاهرة`;

    if (!state.categories.length) {
      list.append(makeElement("p", "admin-muted admin-empty-copy", "لا توجد تصنيفات. أضف تصنيفًا قبل إنشاء المنتجات."));
      return;
    }

    state.categories.forEach((category) => {
      const card = makeElement("article", "admin-category-card");
      const info = makeElement("div", "admin-category-info");
      const heading = makeElement("div", "admin-category-heading");
      heading.append(makeElement("h3", "", category.name));
      heading.append(makeElement("span", "admin-type-tag", categoryTypes[category.type] || category.type));
      info.append(heading);
      info.append(makeElement("p", "", category.description));
      info.append(makeElement("small", "admin-muted", `المعرّف: ${category.id}`));

      const actions = makeElement("div", "admin-card-tools");
      const visibility = makeElement("button", `admin-chip-toggle${category.active ? " is-enabled" : ""}`, category.active ? "ظاهر" : "مخفي");
      visibility.type = "button";
      visibility.dataset.toggleCategory = category.id;
      visibility.setAttribute("aria-pressed", String(category.active));
      const edit = makeElement("button", "admin-view-button", "تعديل");
      edit.type = "button";
      edit.dataset.editCategory = category.id;
      const remove = makeElement("button", "admin-danger-button", "حذف");
      remove.type = "button";
      remove.dataset.deleteCategory = category.id;
      actions.append(visibility, edit, remove);
      card.append(info, actions);
      list.append(card);
    });
  }

  function renderProducts() {
    const list = document.querySelector("[data-product-list]");
    list.replaceChildren();
    document.querySelector("[data-product-summary]").textContent =
      `${state.products.length} منتجات، ${state.products.filter((product) => product.active).length} ظاهرة`;
    if (!state.products.length) {
      list.append(makeElement("p", "admin-muted admin-empty-copy", "لا توجد منتجات بعد. أضف منتجًا لإظهاره في صفحة المنتجات."));
      return;
    }

    const categories = new Map(state.categories.map((category) => [category.id, category.name]));
    state.products.forEach((product) => {
      const card = makeElement("article", "admin-category-card");
      const info = makeElement("div", "admin-category-info");
      if (product.imageUrls && product.imageUrls[0]) {
        const thumb = makeElement("img", "admin-product-thumb");
        thumb.src = product.imageUrls[0];
        thumb.alt = `صورة ${product.name}`;
        thumb.loading = "lazy";
        card.append(thumb);
      }
      const heading = makeElement("div", "admin-category-heading");
      heading.append(makeElement("h3", "", product.name));
      heading.append(makeElement("span", "admin-type-tag", categories.get(product.categoryId) || "تصنيف غير متاح"));
      info.append(heading, makeElement("p", "", product.description));
      info.append(makeElement("small", "admin-muted", product.price ? `السعر: ${product.price}` : "السعر عند الاستفسار"));
      info.append(makeElement("small", "admin-muted", `المعرّف: ${product.id}`));
      const actions = makeElement("div", "admin-card-tools");
      const visibility = makeElement("button", `admin-chip-toggle${product.active ? " is-enabled" : ""}`, product.active ? "ظاهر" : "مخفي");
      visibility.type = "button";
      visibility.dataset.toggleProduct = product.id;
      visibility.setAttribute("aria-pressed", String(product.active));
      const edit = makeElement("button", "admin-view-button", "تعديل");
      edit.type = "button";
      edit.dataset.editProduct = product.id;
      const remove = makeElement("button", "admin-danger-button", "حذف");
      remove.type = "button";
      remove.dataset.deleteProduct = product.id;
      actions.append(visibility, edit, remove);
      card.append(info, actions);
      list.append(card);
    });
  }

  function createInquiryCard(inquiry) {
    const card = makeElement("article", "admin-inquiry-card");
    const primary = makeElement("div", "admin-inquiry-primary");
    const heading = makeElement("div", "admin-inquiry-heading");
    heading.append(makeElement("span", "admin-inquiry-id", inquiry.id));
    const badge = makeElement("span", "admin-status-badge", statusLabels[inquiry.status] || inquiry.status);
    badge.dataset.status = inquiry.status;
    heading.append(badge);
    primary.append(heading, makeElement("h3", "", inquiry.name), makeElement("p", "", inquiry.message));
    const meta = makeElement("div", "admin-inquiry-meta");
    const phone = makeElement("a", "", inquiry.phone);
    phone.href = `tel:${inquiry.phone}`;
    meta.append(phone);
    meta.append(makeElement("span", "", inquiry.products));
    meta.append(makeElement("time", "", formatDate(inquiry.createdAt)));
    primary.append(meta);

    const actions = makeElement("div", "admin-inquiry-actions");
    const select = makeElement("select", "admin-card-status");
    select.dataset.statusId = inquiry.id;
    select.setAttribute("aria-label", `حالة ${inquiry.id}`);
    Object.entries(statusLabels).forEach(([value, label]) => {
      const option = makeElement("option", "", label);
      option.value = value;
      option.selected = value === inquiry.status;
      select.append(option);
    });
    const details = makeElement("button", "admin-view-button", "التفاصيل");
    details.type = "button";
    details.dataset.viewInquiry = inquiry.id;
    actions.append(select, details);
    card.append(primary, actions);
    return card;
  }

  function renderInquiries() {
    const list = document.querySelector("[data-inquiry-list]");
    const search = document.querySelector("[data-inquiry-search]").value.trim().toLocaleLowerCase("ar");
    const filter = document.querySelector("[data-inquiry-filter]").value;
    const rows = state.inquiries.filter((inquiry) => {
      const text = `${inquiry.id} ${inquiry.name} ${inquiry.phone} ${inquiry.products} ${inquiry.message}`.toLocaleLowerCase("ar");
      return (filter === "all" || inquiry.status === filter) && text.includes(search);
    });
    list.replaceChildren(...rows.map(createInquiryCard));
    document.querySelector("[data-inquiry-results]").textContent = `${rows.length} من ${state.inquiries.length} استفسارات`;
    document.querySelector("[data-inquiry-empty]").hidden = rows.length > 0;
  }

  function fillContentForm() {
    Object.entries(state.content).forEach(([key, value]) => {
      if (contentForm.elements.namedItem(key)) contentForm.elements.namedItem(key).value = value;
    });
  }

  function fillSettingsForm() {
    settingsForm.elements.phone.value = state.settings.phone;
    settingsForm.elements.orderWhatsapp.value = state.settings.orderWhatsapp || state.settings.phone || "";
    ["siteName", "pageTitle", "metaDescription", "shareTitle", "shareDescription", "logoUrl", "faviconUrl", "shareImageUrl", "loaderBackground"].forEach((key) => {
      if (settingsForm.elements[key]) settingsForm.elements[key].value = state.settings[key] || (key === "loaderBackground" ? "#071f2b" : "");
    });
    settingsForm.elements.shareVersion.value = state.settings.shareVersion || "";
    ["whatsapp", "facebook", "tiktok", "instagram"].forEach((network) => {
      settingsForm.elements[network].value = (state.settings.social || {})[network] || "";
    });
  }


  const HISTORY_KEY = "ys-group-admin-edit-history-v1";
  const historyState = loadHistory();

  function loadHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
      return {
        content: { undo: Array.isArray(saved.content?.undo) ? saved.content.undo : [], redo: Array.isArray(saved.content?.redo) ? saved.content.redo : [] },
        settings: { undo: Array.isArray(saved.settings?.undo) ? saved.settings.undo : [], redo: Array.isArray(saved.settings?.redo) ? saved.settings.redo : [] }
      };
    } catch (_) {
      return { content: { undo: [], redo: [] }, settings: { undo: [], redo: [] } };
    }
  }

  function persistHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(historyState)); } catch (_) {}
    updateHistoryControls();
  }

  function snapshot(type) {
    return JSON.parse(JSON.stringify(type === "content" ? state.content : state.settings));
  }

  function pushHistory(type, from, to) {
    if (JSON.stringify(from) === JSON.stringify(to)) return;
    const stack = historyState[type];
    stack.undo.push(from);
    if (stack.undo.length > 30) stack.undo.shift();
    stack.redo = [];
    persistHistory();
  }

  function updateHistoryControls() {
    document.querySelectorAll("[data-history-toolbar]").forEach((toolbar) => {
      const type = toolbar.dataset.historyToolbar;
      const stack = historyState[type];
      toolbar.querySelector('[data-history-action="undo"]').disabled = !stack.undo.length;
      toolbar.querySelector('[data-history-action="redo"]').disabled = !stack.redo.length;
      const status = toolbar.querySelector("[data-history-status]");
      if (status) status.textContent = `${stack.undo.length} خطوة سابقة محفوظة`;
    });
  }

  async function restoreHistory(type, direction) {
    const stack = historyState[type];
    if (direction === "reset") {
      if (!window.confirm("استعادة آخر إعدادات محفوظة في قاعدة البيانات؟")) return;
      if (type === "content") fillContentForm();
      else fillSettingsForm();
      showFeedback("تم إلغاء التعديلات غير المحفوظة وإعادة عرض البيانات المحفوظة.", false);
      return;
    }
    const fromStack = direction === "undo" ? stack.undo : stack.redo;
    const toStack = direction === "undo" ? stack.redo : stack.undo;
    if (!fromStack.length) return;
    const current = snapshot(type);
    const target = fromStack[fromStack.length - 1];
    const ok = await commit(
      direction === "undo" ? "التراجع عن تعديل محفوظ." : "إعادة تطبيق تعديل تم التراجع عنه.",
      () => type === "content" ? cloud.saveContent(target) : cloud.saveSettings(target)
    );
    if (!ok) return;
    fromStack.pop();
    toStack.push(current);
    if (toStack.length > 30) toStack.shift();
    persistHistory();
  }

  function wireHistoryControls() {
    document.querySelectorAll("[data-history-toolbar]").forEach((toolbar) => {
      toolbar.addEventListener("click", (event) => {
        const button = event.target.closest("[data-history-action]");
        if (!button || button.disabled) return;
        restoreHistory(toolbar.dataset.historyToolbar, button.dataset.historyAction);
      });
    });
    updateHistoryControls();
  }

  function renderUsers() {
    const list = document.querySelector("[data-user-list]");
    list.replaceChildren();
    if (!state.users.length) {
      list.append(makeElement("p", "admin-muted admin-empty-copy", "لم تُضف حسابات الإدارة إلى قائمة admins بعد."));
      return;
    }
    state.users.forEach((user) => {
      const row = makeElement("article", "admin-user-row");
      const identity = makeElement("div", "admin-user-identity");
      identity.append(makeElement("strong", "", user.name), makeElement("span", "", user.email || user.id));
      row.append(identity, makeElement("span", "admin-type-tag", user.role), makeElement("span", "admin-user-state", user.state));
      list.append(row);
    });
  }

  function renderAnalytics() {
    document.querySelector("[data-analytics-products]").textContent = String(state.analytics.productCount);
    document.querySelector("[data-analytics-clicks]").textContent = String(state.analytics.inquiryCount);
    document.querySelector("[data-analytics-actions]").textContent = String(state.analytics.actionCount);
    document.querySelector("[data-activity-total]").textContent = String(state.analytics.actionCount);
    renderActivity(document.querySelector("[data-activity-list]"));
  }

  function renderAll() {
    renderOverview();
    renderCategories();
    renderProducts();
    renderInquiries();
    renderUsers();
    renderAnalytics();
    fillContentForm();
    fillSettingsForm();
  }

  function openTab(name) {
    if (!sectionLabels[name]) return;
    views.forEach((view) => { view.hidden = view.dataset.adminView !== name; });
    tabs.forEach((tab) => {
      const active = tab.dataset.adminTab === name;
      tab.classList.toggle("is-active", active);
      if (active) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    document.querySelector("[data-current-section]").textContent = sectionLabels[name];
  }

  async function refreshState() {
    const result = await cloud.loadAdminState();
    if (result.needsSetup) {
      adminShell.hidden = true;
      setupGate.hidden = false;
      if (loginForm) loginForm.hidden = true;
      if (setupControls) setupControls.hidden = false;
      showGateFeedback(setupFeedback, "تم التحقق من حساب الإدارة. يمكنك الآن تهيئة البيانات الافتراضية.", false);
      return false;
    }
    state = result.state;
    setupGate.hidden = true;
    adminShell.hidden = false;
    renderAll();
    return true;
  }

  async function commit(message, action) {
    showFeedback("جارٍ حفظ التغيير في Firestore...", false);
    try {
      await action();
    } catch (error) {
      console.error("Could not save an admin change.", error);
      showFeedback(firebaseMessage(error), true);
      return false;
    }

    let activityError = null;
    try {
      await cloud.logActivity(message);
    } catch (error) {
      activityError = error;
      console.error("The change was saved, but its audit event could not be written.", error);
    }

    try {
      await refreshState();
    } catch (error) {
      console.error("The change was saved, but the latest Firestore state could not be loaded.", error);
      showFeedback("حُفظ التغيير، لكن تعذّر تحديث اللوحة. أعد تحميل الصفحة للتحقق.", true);
      return true;
    }
    showFeedback(
      activityError ? "حُفظ التغيير، لكن تعذّر تسجيله في سجل النشاط." : "تم حفظ التغيير في Firestore.",
      Boolean(activityError)
    );
    return true;
  }

  function openCategoryDialog(category) {
    categoryForm.reset();
    categoryForm.elements.id.value = category ? category.id : "";
    categoryForm.elements.name.value = category ? category.name : "";
    categoryForm.elements.description.value = category ? category.description : "";
    categoryForm.elements.type.value = category ? category.type : "generic";
    categoryForm.elements.active.checked = category ? category.active : true;
    document.querySelector("[data-category-dialog-title]").textContent = category ? "تعديل تصنيف" : "إضافة تصنيف";
    categoryDialog.showModal();
    categoryForm.elements.name.focus();
  }

  function renderProductImagePreview() {
    const container = document.querySelector("[data-product-image-preview]");
    if (!container) return;
    container.replaceChildren();
    productImageItems.forEach((item, index) => {
      const tile = makeElement("div", "admin-image-preview-tile");
      const image = makeElement("img");
      image.src = item.url;
      image.alt = `صورة المنتج ${index + 1}`;
      const remove = makeElement("button", "admin-image-remove", "×");
      remove.type = "button";
      remove.dataset.removeProductImage = String(index);
      remove.setAttribute("aria-label", `حذف الصورة ${index + 1}`);
      tile.append(image, remove);
      if (index === 0) {
        tile.append(makeElement("span", "admin-image-primary-label", "رئيسية"));
      } else {
        const makePrimary = makeElement("button", "admin-image-make-primary", "تعيين كرئيسية");
        makePrimary.type = "button";
        makePrimary.dataset.primaryProductImage = String(index);
        tile.append(makePrimary);
      }
      container.append(tile);
    });
    if (!productImageItems.length) {
      container.append(makeElement("p", "admin-muted admin-empty-copy", "لم تتم إضافة صور لهذا المنتج بعد."));
    }
  }

  async function uploadProductImage(file) {
    const body = new FormData();
    body.append("file", file);
    body.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
      method: "POST",
      body
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.secure_url || !result.secure_url.startsWith("https://res.cloudinary.com/")) {
      throw new Error(result.error && result.error.message ? result.error.message : "تعذّر رفع إحدى الصور إلى Cloudinary.");
    }
    return result.secure_url;
  }

  function openProductDialog(product) {
    const availableCategories = state.categories.filter((category) =>
      category.active || (product && category.id === product.categoryId)
    );
    if (!availableCategories.length) {
      showFeedback("فعّل تصنيفًا واحدًا على الأقل قبل إنشاء منتج.", true);
      return;
    }
    productForm.reset();
    productImageItems = (product && Array.isArray(product.imageUrls) ? product.imageUrls : []).map((url) => ({ url, file: null }));
    renderProductImagePreview();
    productForm.elements.id.value = product ? product.id : "";
    productForm.elements.name.value = product ? product.name : "";
    productForm.elements.description.value = product ? product.description : "";
    productForm.elements.model.value = product ? product.model || "" : "";
    productForm.elements.specifications.value = product ? product.specifications || "" : "";
    productForm.elements.price.value = product ? product.price || "" : "";
    productForm.elements.active.checked = product ? product.active : true;
    const categorySelect = productForm.elements.categoryId;
    categorySelect.replaceChildren();
    availableCategories.forEach((category) => {
      const option = makeElement("option", "", category.active ? category.name : `${category.name} (مخفي)`);
      option.value = category.id;
      option.selected = product ? category.id === product.categoryId : category.active;
      categorySelect.append(option);
    });
    document.querySelector("[data-product-dialog-title]").textContent = product ? "تعديل منتج" : "إضافة منتج";
    productDialog.showModal();
    productForm.elements.name.focus();
  }

  function findInquiry(id) {
    return state.inquiries.find((inquiry) => inquiry.id === id);
  }

  function openInquiry(id) {
    const inquiry = findInquiry(id);
    if (!inquiry) {
      showFeedback("لم يعد هذا الاستفسار ضمن آخر السجلات المحمّلة.", true);
      return;
    }
    activeInquiryId = id;
    document.querySelector("[data-dialog-id]").textContent = inquiry.id;
    document.querySelector("[data-dialog-name]").textContent = inquiry.name;
    document.querySelector("[data-dialog-category]").textContent = inquiry.products;
    const phone = document.querySelector("[data-dialog-phone]");
    phone.textContent = inquiry.phone;
    phone.href = `tel:${inquiry.phone}`;
    const time = document.querySelector("[data-dialog-date]");
    time.textContent = formatDate(inquiry.createdAt);
    time.dateTime = inquiry.createdAt;
    document.querySelector("[data-dialog-message]").textContent = inquiry.message;
    document.querySelector("[data-dialog-status]").value = inquiry.status;
    document.querySelector("[data-dialog-products]").textContent = `المنتجات المطلوبة: ${inquiry.products}`;
    detailDialog.showModal();
  }

  function normalizeSocialUrl(value) {
    const text = value.trim();
    if (!text) return "";
    const url = new URL(text);
    if (url.protocol !== "https:") throw new Error("يجب أن يبدأ رابط التواصل بـ https://.");
    return url.href;
  }

  function bindEvents() {
    wireHistoryControls();

    // Bind share controls first so unrelated admin handlers cannot prevent them.
    const shareImageInput = settingsForm.elements.shareImageUpload;
    shareImageInput.addEventListener("change", async () => {
      const file = shareImageInput.files && shareImageInput.files[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        showFeedback("اختر صورة بصيغة JPG أو PNG أو WEBP.", true);
        shareImageInput.value = "";
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showFeedback("حجم صورة المعاينة يجب ألا يتجاوز 8 ميجابايت.", true);
        shareImageInput.value = "";
        return;
      }
      shareImageInput.disabled = true;
      showFeedback("جارٍ رفع صورة معاينة واتساب إلى Cloudinary...", false);
      try {
        const url = await uploadProductImage(file);
        settingsForm.elements.shareImageUrl.value = url;
        settingsForm.elements.shareVersion.value = String(Date.now());
        showFeedback("تم رفع الصورة بنجاح. اضغط «حفظ الإعدادات» لحفظها، ثم انسخ رابط المشاركة الجديد.", false);
      } catch (error) {
        console.error("WhatsApp share image upload failed.", error);
        showFeedback(firebaseMessage(error), true);
      } finally {
        shareImageInput.disabled = false;
        shareImageInput.value = "";
      }
    });

    document.querySelectorAll("[data-copy-share-link]").forEach((button) => {
      button.addEventListener("click", () => {
        const version = String(state.settings.shareVersion || settingsForm.elements.shareVersion.value || Date.now());
        const page = button.dataset.copyShareLink === "products" ? "/products.html" : "/";
        const link = `${window.location.origin}${page}?share=${encodeURIComponent(version)}`;
        window.prompt("انسخ رابط المشاركة الجديد والصقه في واتساب:", link);
        showFeedback("تم تجهيز رابط المشاركة الجديد. انسخه من النافذة والصقه في واتساب.", false);
      });
    });
    tabs.forEach((tab) => tab.addEventListener("click", () => openTab(tab.dataset.adminTab)));
    document.querySelectorAll("[data-open-tab]").forEach((button) => {
      button.addEventListener("click", () => openTab(button.dataset.openTab));
    });

    document.querySelector("[data-add-category]").addEventListener("click", () => openCategoryDialog(null));
    document.querySelector("[data-add-product]").addEventListener("click", () => openProductDialog(null));

    productForm.elements.images.addEventListener("change", () => {
      const files = Array.from(productForm.elements.images.files || []);
      for (const file of files) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
          showFeedback("اختر صور JPG أو PNG أو WEBP فقط.", true);
          continue;
        }
        if (file.size > MAX_IMAGE_BYTES) {
          showFeedback(`حجم الصورة ${file.name} أكبر من 8 ميجابايت.`, true);
          continue;
        }
        if (productImageItems.length >= MAX_PRODUCT_IMAGES) {
          showFeedback("الحد الأقصى 8 صور لكل منتج.", true);
          break;
        }
        productImageItems.push({ url: URL.createObjectURL(file), file });
      }
      productForm.elements.images.value = "";
      renderProductImagePreview();
    });

    document.querySelector("[data-product-image-preview]").addEventListener("click", (event) => {
      const primary = event.target.closest("[data-primary-product-image]");
      if (primary) {
        const index = Number(primary.dataset.primaryProductImage);
        if (!Number.isInteger(index) || !productImageItems[index]) return;
        const [selected] = productImageItems.splice(index, 1);
        productImageItems.unshift(selected);
        renderProductImagePreview();
        return;
      }
      const remove = event.target.closest("[data-remove-product-image]");
      if (!remove) return;
      const index = Number(remove.dataset.removeProductImage);
      const item = productImageItems[index];
      if (item && item.file) URL.revokeObjectURL(item.url);
      productImageItems.splice(index, 1);
      renderProductImagePreview();
    });

    document.querySelector("[data-category-list]").addEventListener("click", async (event) => {
      const editButton = event.target.closest("[data-edit-category]");
      const deleteButton = event.target.closest("[data-delete-category]");
      const toggleButton = event.target.closest("[data-toggle-category]");
      if (editButton) openCategoryDialog(state.categories.find((item) => item.id === editButton.dataset.editCategory));
      if (deleteButton) {
        const category = state.categories.find((item) => item.id === deleteButton.dataset.deleteCategory);
        if (!category || !window.confirm(`هل تريد حذف التصنيف «${category.name}»؟`)) return;
        const saved = await commit(`حذف التصنيف «${category.name}».`, () => cloud.deleteCategory(category));
        if (saved) showFeedback("تم حذف التصنيف.", false);
      }
      if (toggleButton) {
        const category = state.categories.find((item) => item.id === toggleButton.dataset.toggleCategory);
        if (!category) return;
        const updated = { ...category, active: !category.active };
        await commit(`${updated.active ? "إظهار" : "إخفاء"} التصنيف «${category.name}».`, () => cloud.saveCategory(updated, false));
      }
    });

    document.querySelector("[data-product-list]").addEventListener("click", async (event) => {
      const editButton = event.target.closest("[data-edit-product]");
      const deleteButton = event.target.closest("[data-delete-product]");
      const toggleButton = event.target.closest("[data-toggle-product]");
      if (editButton) openProductDialog(state.products.find((item) => item.id === editButton.dataset.editProduct));
      if (deleteButton) {
        const product = state.products.find((item) => item.id === deleteButton.dataset.deleteProduct);
        if (!product || !window.confirm(`هل تريد حذف المنتج «${product.name}»؟`)) return;
        await commit(`حذف المنتج «${product.name}».`, () => cloud.deleteProduct(product.id));
      }
      if (toggleButton) {
        const product = state.products.find((item) => item.id === toggleButton.dataset.toggleProduct);
        if (!product) return;
        const updated = { ...product, active: !product.active };
        await commit(`${updated.active ? "إظهار" : "إخفاء"} المنتج «${product.name}».`, () => cloud.saveProduct(updated, false));
      }
    });

    categoryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(categoryForm);
      const id = String(formData.get("id") || "");
      const existing = state.categories.find((item) => item.id === id);
      const category = {
        id: id || cloud.createDocumentId("categories"),
        name: String(formData.get("name") || "").trim(),
        description: String(formData.get("description") || "").trim(),
        model: String(formData.get("model") || "").trim(),
        specifications: String(formData.get("specifications") || "").trim(),
        type: String(formData.get("type") || "generic"),
        active: categoryForm.elements.active.checked,
        sortOrder: existing ? existing.sortOrder : state.categories.length
      };
      if (!category.name || !category.description) {
        showFeedback("أدخل اسم التصنيف ووصفه قبل الحفظ.", true);
        return;
      }
      const duplicateCategory = state.categories.some((item) =>
        item.id !== category.id && item.name.trim().toLocaleLowerCase("ar") === category.name.toLocaleLowerCase("ar")
      );
      if (duplicateCategory) {
        showFeedback("يوجد تصنيف بالاسم نفسه بالفعل. استخدم اسمًا مختلفًا.", true);
        return;
      }
      const saved = await commit(`${existing ? "تعديل" : "إضافة"} التصنيف «${category.name}».`, () => cloud.saveCategory(category, !existing));
      if (saved) categoryDialog.close();
    });

    productForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(productForm);
      const id = String(formData.get("id") || "");
      const existing = state.products.find((item) => item.id === id);
      const product = {
        id: id || cloud.createDocumentId("products"),
        name: String(formData.get("name") || "").trim(),
        categoryId: String(formData.get("categoryId") || ""),
        description: String(formData.get("description") || "").trim(),
        price: String(formData.get("price") || "").trim(),
        active: productForm.elements.active.checked,
        sortOrder: existing ? existing.sortOrder : state.products.length
      };
      if (!product.name || !product.categoryId || !product.description) {
        showFeedback("أكمل اسم المنتج وتصنيفه ووصفه قبل الحفظ.", true);
        return;
      }
      const duplicateProduct = state.products.some((item) =>
        item.id !== product.id
        && item.categoryId === product.categoryId
        && item.name.trim().toLocaleLowerCase("ar") === product.name.toLocaleLowerCase("ar")
      );
      if (duplicateProduct) {
        showFeedback("يوجد منتج بالاسم نفسه داخل هذا التصنيف بالفعل.", true);
        return;
      }
      if (productImageItems.length > MAX_PRODUCT_IMAGES) {
        showFeedback("الحد الأقصى 8 صور لكل منتج.", true);
        return;
      }
      const saveButton = productForm.querySelector('button[type="submit"]');
      saveButton.disabled = true;
      saveButton.textContent = "جارٍ تجهيز الصور...";
      try {
        const imageUrls = [];
        for (let index = 0; index < productImageItems.length; index += 1) {
          const item = productImageItems[index];
          if (item.file) {
            showFeedback(`جارٍ رفع الصورة ${index + 1} من ${productImageItems.length}...`, false);
            imageUrls.push(await uploadProductImage(item.file));
          } else {
            imageUrls.push(item.url);
          }
        }
        product.imageUrls = imageUrls;
        const saved = await commit(`${existing ? "تعديل" : "إضافة"} المنتج «${product.name}».`, () => cloud.saveProduct(product, !existing));
        if (saved) {
          productImageItems.forEach((item) => { if (item.file) URL.revokeObjectURL(item.url); });
          productDialog.close();
        }
      } catch (error) {
        console.error("Could not upload product images.", error);
        showFeedback(error.message || "تعذّر رفع الصور. تحقق من إعدادات Cloudinary وحاول مجددًا.", true);
      } finally {
        saveButton.disabled = false;
        saveButton.textContent = "حفظ المنتج";
      }
    });

    document.querySelectorAll("[data-category-close]").forEach((button) => {
      button.addEventListener("click", () => categoryDialog.close());
    });
    document.querySelectorAll("[data-product-close]").forEach((button) => {
      button.addEventListener("click", () => {
        productImageItems.forEach((item) => { if (item.file) URL.revokeObjectURL(item.url); });
        productDialog.close();
      });
    });
    productDialog.addEventListener("close", () => {
      productImageItems.forEach((item) => { if (item.file) URL.revokeObjectURL(item.url); });
      productImageItems = [];
    });

    document.querySelector("[data-inquiry-search]").addEventListener("input", renderInquiries);
    document.querySelector("[data-inquiry-filter]").addEventListener("change", renderInquiries);
    document.querySelector("[data-reset-inquiry-filters]").addEventListener("click", () => {
      document.querySelector("[data-inquiry-search]").value = "";
      document.querySelector("[data-inquiry-filter]").value = "all";
      renderInquiries();
    });
    document.querySelector("[data-inquiry-list]").addEventListener("change", async (event) => {
      const select = event.target.closest("[data-status-id]");
      if (!select || !statusValues.has(select.value)) return;
      const inquiry = findInquiry(select.dataset.statusId);
      if (!inquiry) return;
      await commit(`تغيير حالة الاستفسار ${inquiry.id} إلى «${statusLabels[select.value]}».`, () =>
        cloud.updateInquiryStatus(inquiry.id, select.value));
    });
    document.querySelector("[data-inquiry-list]").addEventListener("click", (event) => {
      const button = event.target.closest("[data-view-inquiry]");
      if (button) openInquiry(button.dataset.viewInquiry);
    });
    document.querySelector("[data-dialog-save]").addEventListener("click", async () => {
      if (!activeInquiryId) return;
      const inquiry = findInquiry(activeInquiryId);
      const value = document.querySelector("[data-dialog-status]").value;
      if (!inquiry || !statusValues.has(value)) return;
      const saved = await commit(`تغيير حالة الاستفسار ${inquiry.id} إلى «${statusLabels[value]}».`, () =>
        cloud.updateInquiryStatus(inquiry.id, value));
      if (saved) detailDialog.close();
    });
    document.querySelector("[data-delete-inquiry]").addEventListener("click", async () => {
      const inquiry = activeInquiryId && findInquiry(activeInquiryId);
      if (!inquiry || !window.confirm(`هل تريد حذف استفسار ${inquiry.name}؟`)) return;
      const saved = await commit(`حذف استفسار ${inquiry.name}.`, () => cloud.deleteInquiry(inquiry.id));
      if (saved) detailDialog.close();
    });
    document.querySelectorAll("[data-dialog-close]").forEach((button) => {
      button.addEventListener("click", () => detailDialog.close());
    });
    detailDialog.addEventListener("click", (event) => { if (event.target === detailDialog) detailDialog.close(); });
    detailDialog.addEventListener("close", () => { activeInquiryId = null; });

    contentForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const values = {};
      Object.keys(state.content).forEach((key) => { values[key] = contentForm.elements[key].value.trim(); });
      if (Object.values(values).some((value) => !value)) {
        showFeedback("أكمل حقول محتوى الموقع قبل الحفظ.", true);
        return;
      }
      const previous = snapshot("content");
      const saved = await commit("تحديث نصوص الصفحات الرئيسية وصفحة المنتجات.", () => cloud.saveContent(values));
      if (saved) pushHistory("content", previous, values);
    });
    contentForm.addEventListener("reset", () => window.setTimeout(fillContentForm, 0));

    settingsForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const phone = settingsForm.elements.phone.value.replace(/\s+/g, "");
        const orderWhatsapp = settingsForm.elements.orderWhatsapp.value.replace(/\s+/g, "");
        if (!/^\+?[0-9]{8,15}$/.test(phone)) throw new Error("أدخل رقم هاتف صحيحًا مع رمز الدولة.");
        if (!/^\+?[0-9]{8,15}$/.test(orderWhatsapp)) throw new Error("أدخل رقم واتساب صحيحًا مع رمز الدولة.");
        const settings = {
          phone,
          orderWhatsapp: orderWhatsapp.replace(/\D/g, ""),
          siteName: settingsForm.elements.siteName.value.trim(),
          pageTitle: settingsForm.elements.pageTitle.value.trim(),
          metaDescription: settingsForm.elements.metaDescription.value.trim(),
          shareTitle: settingsForm.elements.shareTitle.value.trim(),
          shareDescription: settingsForm.elements.shareDescription.value.trim(),
          logoUrl: normalizeSocialUrl(settingsForm.elements.logoUrl.value),
          faviconUrl: normalizeSocialUrl(settingsForm.elements.faviconUrl.value),
          shareImageUrl: settingsForm.elements.shareImageUrl.value.trim() || "/logo/share-card.png",
          shareVersion: String(Date.now()),
          loaderBackground: settingsForm.elements.loaderBackground.value,
          social: {
            whatsapp: normalizeSocialUrl(settingsForm.elements.whatsapp.value),
            facebook: normalizeSocialUrl(settingsForm.elements.facebook.value),
            tiktok: normalizeSocialUrl(settingsForm.elements.tiktok.value),
            instagram: normalizeSocialUrl(settingsForm.elements.instagram.value)
          }
        };
        if (!settings.siteName || !settings.pageTitle || !settings.metaDescription || !settings.shareTitle || !settings.shareDescription) throw new Error("أكمل بيانات الهوية ووصف المشاركة.");
        if (settings.shareImageUrl && !settings.shareImageUrl.startsWith("https://")) throw new Error("رابط صورة المشاركة يجب أن يبدأ بـ HTTPS.");
        const previous = snapshot("settings");
        const saved = await commit("تحديث هوية الموقع وبيانات التواصل ومعاينة المشاركة.", () => cloud.saveSettings(settings));
        if (saved) pushHistory("settings", previous, settings);
      } catch (error) {
        showFeedback(firebaseMessage(error), true);
      }
    });
    [
      ["logoUpload", "logoUrl", "الشعار"],
      ["faviconUpload", "faviconUrl", "أيقونة التبويب"]
    ].forEach(([fileField, urlField, label]) => {
      const input = settingsForm.elements[fileField];
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) { showFeedback("اختر ملف صورة صالحًا.", true); input.value = ""; return; }
        if (file.size > MAX_IMAGE_BYTES) { showFeedback("حجم الصورة يجب ألا يتجاوز 8 ميجابايت.", true); input.value = ""; return; }
        input.disabled = true;
        showFeedback(`جارٍ رفع ${label} إلى Cloudinary...`, false);
        try {
          const url = await uploadProductImage(file);
          settingsForm.elements[urlField].value = url;
          showFeedback(`تم رفع ${label}. اضغط «حفظ الإعدادات» لنشره على الموقع.`, false);
        } catch (error) {
          showFeedback(firebaseMessage(error), true);
        } finally {
          input.disabled = false;
          input.value = "";
        }
      });
    });
    settingsForm.addEventListener("reset", () => window.setTimeout(fillSettingsForm, 0));

    document.querySelector("[data-clear-activity]").addEventListener("click", async () => {
      if (!state.activity.length || !window.confirm("هل تريد مسح سجل النشاط المحفوظ في Firestore؟")) return;
      try {
        await cloud.clearActivity();
        await refreshState();
        showFeedback("تم مسح سجل النشاط.", false);
      } catch (error) {
        console.error("Could not clear the activity log.", error);
        showFeedback(firebaseMessage(error), true);
      }
    });
  }

  function showLoginGate(message, isError) {
    adminShell.hidden = true;
    setupGate.hidden = false;
    if (loginForm) loginForm.hidden = false;
    if (setupControls) setupControls.hidden = true;
    if (message) showGateFeedback(setupFeedback, message, Boolean(isError));
  }

  async function handleAuthUser(user) {
    if (!user) {
      state = null;
      showLoginGate("سجّل الدخول بحساب الإدارة المعتمد.", false);
      return;
    }
    try {
      const record = await cloud.getAdminRecord(user.uid);
      if (!record || record.active !== true) {
        await cloud.signOutAdmin();
        showLoginGate("هذا الحساب غير مُصرّح له بإدارة الموقع. راجع إعداد admins في Firestore.", true);
        return;
      }
      const ready = await refreshState();
      if (ready) openTab("overview");
    } catch (error) {
      console.error("Admin authorization or loading failed.", error);
      showLoginGate(firebaseMessage(error), true);
    }
  }

  if (!cloud) {
    showLoginGate("تعذّر تحميل Firebase. افتح الموقع عبر HTTP/HTTPS وتحقق من اتصال الإنترنت.", true);
    loginForm.hidden = true;
    return;
  }

  bindEvents();

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector('button[type="submit"]');
    const email = loginForm.elements.email.value.trim();
    const password = loginForm.elements.password.value;
    button.disabled = true;
    showGateFeedback(setupFeedback, "جارٍ التحقق من بيانات الدخول...", false);
    try {
      await cloud.signInAdmin(email, password);
      loginForm.elements.password.value = "";
    } catch (error) {
      console.error("Admin sign-in failed.", error);
      showGateFeedback(setupFeedback, firebaseMessage(error), true);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("[data-admin-signout]").addEventListener("click", async () => {
    try {
      await cloud.signOutAdmin();
    } catch (error) {
      showFeedback(firebaseMessage(error), true);
    }
  });

  document.querySelector("[data-initialize-defaults]").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    showGateFeedback(setupFeedback, "جارٍ تهيئة البيانات...", false);
    try {
      await cloud.initializeDefaults();
      const ready = await refreshState();
      if (ready) showFeedback("تمت تهيئة بيانات الموقع في Firestore.", false);
    } catch (error) {
      console.error("Firestore initialization failed.", error);
      showGateFeedback(setupFeedback, firebaseMessage(error), true);
    } finally {
      button.disabled = false;
    }
  });

  cloud.watchAdminAuthState((user) => { void handleAuthUser(user); });
})();