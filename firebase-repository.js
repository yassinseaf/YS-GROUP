import { auth, db } from "./firebase-client.js";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const defaults = window.YSGroupSiteData.defaults;
const inquiryStatuses = new Set(["new", "in-progress", "resolved"]);

export function createDocumentId(collectionName) {
  return doc(collection(db, collectionName)).id;
}

export function watchAdminAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function signInAdmin(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const record = await getAdminRecord(credential.user.uid);
  if (!record || record.active !== true) {
    await signOut(auth);
    throw new Error("هذا الحساب غير مُصرّح له بإدارة الموقع. اطلب إضافة UID الحساب إلى admins في Firestore.");
  }
  return credential.user;
}

export async function signOutAdmin() {
  await signOut(auth);
}

function defaultSettings() {
  return {
    ...defaults.settings,
    social: { ...defaults.settings.social }
  };
}

function mapTimestamp(value) {
  return value && typeof value.toDate === "function" ? value.toDate().toISOString() : "";
}

function mapCategory(snapshot) {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    name: data.name,
    description: data.description,
    type: data.type,
    active: data.active === true,
    sortOrder: Number.isFinite(data.sortOrder) ? data.sortOrder : 0
  };
}

function mapProduct(snapshot) {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    name: data.name,
    categoryId: data.categoryId,
    description: data.description,
    model: typeof data.model === "string" ? data.model : "",
    specifications: typeof data.specifications === "string" ? data.specifications : "",
    price: typeof data.price === "string" ? data.price : "",
    imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls.filter((url) => typeof url === "string" && url.startsWith("https://res.cloudinary.com/")) : [],
    active: data.active === true,
    sortOrder: Number.isFinite(data.sortOrder) ? data.sortOrder : 0
  };
}

function mapInquiry(snapshot) {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    name: data.name,
    phone: data.phone,
    message: data.message,
    products: data.products,
    status: data.status,
    createdAt: mapTimestamp(data.createdAt),
    updatedAt: mapTimestamp(data.updatedAt)
  };
}

function mapActivity(snapshot) {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    message: data.action,
    actorEmail: data.actorEmail,
    at: mapTimestamp(data.createdAt)
  };
}

function sortByOrder(items) {
  return items.sort((left, right) => left.sortOrder - right.sortOrder || left.name.localeCompare(right.name, "ar"));
}

function withCoreCategories(items) {
  return sortByOrder([...items]);
}

export async function loadPublicSiteData() {
  const activeProducts = query(collection(db, "products"), where("active", "==", true));
  const [contentSnapshot, settingsSnapshot, categoriesSnapshot, productsSnapshot, setupSnapshot] = await Promise.all([
    getDoc(doc(db, "siteContent", "current")),
    getDoc(doc(db, "siteSettings", "current")),
    getDocs(collection(db, "categories")),
    getDocs(activeProducts),
    getDoc(doc(db, "system", "setup"))
  ]);
  const categories = withCoreCategories(categoriesSnapshot.docs.map(mapCategory));

  return {
    content: contentSnapshot.exists()
      ? { ...defaults.content, ...(contentSnapshot.data().content || {}) }
      : { ...defaults.content },
    settings: settingsSnapshot.exists()
      ? {
          ...defaultSettings(),
          ...settingsSnapshot.data(),
          social: { ...defaults.settings.social, ...(settingsSnapshot.data().social || {}) }
        }
      : defaultSettings(),
    categories: categories.length || setupSnapshot.exists() ? categories : defaults.categories.map((category) => ({ ...category })),
    products: sortByOrder(productsSnapshot.docs.map(mapProduct))
  };
}


export function watchPublicSiteData(callback) {
  let content = { ...defaults.content };
  let settings = defaultSettings();
  let categories = defaults.categories.map((category) => ({ ...category }));
  let products = [];
  let ready = { content: false, settings: false, categories: false, products: false };
  const publish = () => {
    if (!Object.values(ready).every(Boolean)) return;
    callback({ content, settings, categories: withCoreCategories(categories), products: sortByOrder([...products]) });
  };
  const unsubscribers = [
    onSnapshot(doc(db, "siteContent", "current"), (snapshot) => {
      content = snapshot.exists() ? { ...defaults.content, ...(snapshot.data().content || {}) } : { ...defaults.content };
      ready.content = true; publish();
    }),
    onSnapshot(doc(db, "siteSettings", "current"), (snapshot) => {
      settings = snapshot.exists() ? { ...defaultSettings(), ...snapshot.data(), social: { ...defaults.settings.social, ...(snapshot.data().social || {}) } } : defaultSettings();
      ready.settings = true; publish();
    }),
    onSnapshot(collection(db, "categories"), (snapshot) => {
      const loaded = sortByOrder(snapshot.docs.map(mapCategory));
      categories = loaded.length ? loaded : defaults.categories.map((category) => ({ ...category }));
      ready.categories = true; publish();
    }),
    onSnapshot(query(collection(db, "products"), where("active", "==", true)), (snapshot) => {
      products = sortByOrder(snapshot.docs.map(mapProduct));
      ready.products = true; publish();
    })
  ];
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

export async function getAdminRecord(uid) {
  const snapshot = await getDoc(doc(db, "admins", uid));
  if (!snapshot.exists()) return null;
  return snapshot.data();
}

export async function loadAdminState() {
  const [
    setupSnapshot,
    contentSnapshot,
    settingsSnapshot,
    categoriesSnapshot,
    productsSnapshot,
    inquiriesSnapshot,
    adminsSnapshot,
    activitySnapshot
  ] = await Promise.all([
    getDoc(doc(db, "system", "setup")),
    getDoc(doc(db, "siteContent", "current")),
    getDoc(doc(db, "siteSettings", "current")),
    getDocs(collection(db, "categories")),
    getDocs(collection(db, "products")),
    getDocs(query(collection(db, "inquiries"), orderBy("createdAt", "desc"), limit(500))),
    getDocs(collection(db, "admins")),
    getDocs(query(collection(db, "activity"), orderBy("createdAt", "desc"), limit(100)))
  ]);

  const hasExistingData = contentSnapshot.exists()
    || settingsSnapshot.exists()
    || !categoriesSnapshot.empty
    || !productsSnapshot.empty
    || !inquiriesSnapshot.empty;

  if (!setupSnapshot.exists() && !hasExistingData) {
    return { needsSetup: true, state: null };
  }

  const categories = withCoreCategories(categoriesSnapshot.docs.map(mapCategory));
  const products = sortByOrder(productsSnapshot.docs.map(mapProduct));
  const inquiries = inquiriesSnapshot.docs.map(mapInquiry);
  const activity = activitySnapshot.docs.map(mapActivity);
  const users = adminsSnapshot.docs.map((snapshot) => {
    const data = snapshot.data();
    return {
      id: snapshot.id,
      email: data.email || "",
      name: data.displayName || data.email || snapshot.id,
      role: data.role || "admin",
      state: data.active === true ? "نشط" : "موقوف"
    };
  });

  return {
    needsSetup: false,
    state: {
      content: contentSnapshot.exists()
        ? { ...defaults.content, ...(contentSnapshot.data().content || {}) }
        : { ...defaults.content },
      settings: settingsSnapshot.exists()
        ? {
            ...defaultSettings(),
            ...settingsSnapshot.data(),
            social: { ...defaults.settings.social, ...(settingsSnapshot.data().social || {}) }
          }
        : defaultSettings(),
      categories: categories.length || setupSnapshot.exists() ? categories : defaults.categories.map((category) => ({ ...category })),
      products,
      inquiries,
      users,
      activity,
      analytics: {
        pageViews: null,
        productCount: products.length,
        inquiryCount: inquiries.length,
        actionCount: activity.length
      }
    }
  };
}

export async function initializeDefaults() {
  const setupRef = doc(db, "system", "setup");
  const contentRef = doc(db, "siteContent", "current");
  const settingsRef = doc(db, "siteSettings", "current");
  const categoryRefs = defaults.categories.map((category) => doc(db, "categories", category.id));

  await runTransaction(db, async (transaction) => {
    const references = [setupRef, contentRef, settingsRef, ...categoryRefs];
    const snapshots = await Promise.all(references.map((reference) => transaction.get(reference)));
    if (snapshots[0].exists()) {
      throw new Error("تمت تهيئة الموقع بالفعل. لم يتم تغيير أي بيانات.");
    }

    if (!snapshots[1].exists()) {
      transaction.set(contentRef, { content: defaults.content, updatedAt: serverTimestamp() });
    }
    if (!snapshots[2].exists()) {
      transaction.set(settingsRef, { ...defaults.settings, updatedAt: serverTimestamp() });
    }
    defaults.categories.forEach((category, index) => {
      if (snapshots[index + 3].exists()) return;
      transaction.set(categoryRefs[index], {
        name: category.name,
        description: category.description,
        type: category.type,
        active: category.active,
        sortOrder: category.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
    transaction.set(setupRef, { initializedAt: serverTimestamp(), schemaVersion: 2 });
  });
}

export async function saveContent(content) {
  await setDoc(doc(db, "siteContent", "current"), { content, updatedAt: serverTimestamp() });
}

export async function saveSettings(settings) {
  await setDoc(doc(db, "siteSettings", "current"), { ...settings, updatedAt: serverTimestamp() });
}

export async function saveCategory(category, isNew) {
  const data = {
    name: category.name,
    description: category.description,
    type: category.type,
    active: category.active,
    sortOrder: category.sortOrder
  };
  if (isNew) data.createdAt = serverTimestamp();
  data.updatedAt = serverTimestamp();
  await setDoc(doc(db, "categories", category.id), data, { merge: !isNew });
}

export async function deleteCategory(category) {
  const productQuery = query(collection(db, "products"), where("categoryId", "==", category.id), limit(1));
  const products = await getDocs(productQuery);
  if (!products.empty) {
    throw new Error("لا يمكن حذف هذا التصنيف قبل نقل المنتجات التابعة له أو حذفها.");
  }
  await deleteDoc(doc(db, "categories", category.id));
}

export async function saveProduct(product, isNew) {
  const imageUrls = Array.isArray(product.imageUrls) ? product.imageUrls : [];
  if (imageUrls.length > 8 || imageUrls.some((url) =>
    typeof url !== "string" || !/^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/image\/upload\//.test(url)
  )) {
    throw new Error("صور المنتج غير صالحة. استخدم حتى 8 روابط صور Cloudinary آمنة.");
  }
  const data = {
    name: String(product.name || "").trim().slice(0, 80),
    categoryId: String(product.categoryId || "").trim().slice(0, 80),
    description: String(product.description || "").trim().slice(0, 1500),
    model: String(product.model || "").trim().slice(0, 100),
    specifications: String(product.specifications || "").trim().slice(0, 3000),
    price: typeof product.price === "string" ? product.price.trim().slice(0, 50) : "",
    imageUrls,
    active: product.active === true,
    sortOrder: Number.isInteger(product.sortOrder) ? product.sortOrder : 0
  };
  if (!data.name || !data.categoryId || !data.description) throw new Error("أكمل اسم المنتج وتصنيفه ووصفه.");
  if (isNew) data.createdAt = serverTimestamp();
  data.updatedAt = serverTimestamp();
  await setDoc(doc(db, "products", product.id), data, { merge: !isNew });
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, "products", id));
}

export async function updateInquiryStatus(id, status) {
  if (!inquiryStatuses.has(status)) throw new Error("حالة الاستفسار المحددة غير صالحة.");
  await updateDoc(doc(db, "inquiries", id), { status, updatedAt: serverTimestamp() });
}

export async function deleteInquiry(id) {
  await deleteDoc(doc(db, "inquiries", id));
}

export async function createInquiry(inquiry) {
  const name = inquiry.name.trim();
  const phone = inquiry.phone.replace(/[^\d+]/g, "");
  const message = inquiry.message.trim();
  const products = inquiry.products.trim();
  if (inquiry.consent !== true) throw new Error("يلزم تأكيد الموافقة قبل إرسال الاستفسار.");
  if (name.length < 2 || name.length > 80) throw new Error("اكتب اسمًا من حرفين إلى 80 حرفًا.");
  if (!/^\+?[0-9]{8,15}$/.test(phone)) throw new Error("تحقق من رقم الهاتف وأضف رمز الدولة.");
  if (message.length < 3 || message.length > 1200) throw new Error("اكتب رسالة من 3 إلى 1200 حرف.");
  if (!products || products.length > 500) throw new Error("قائمة المنتجات غير صالحة.");

  await addDoc(collection(db, "inquiries"), {
    name,
    phone,
    message,
    products,
    status: "new",
    consent: true,
    consentAt: serverTimestamp(),
    createdAt: serverTimestamp()
  });
}

export async function logActivity(action) {
  const user = auth.currentUser;
  if (!user) throw new Error("انتهت جلسة الإدارة. سجّل الدخول مرة أخرى.");
  await addDoc(collection(db, "activity"), {
    action: String(action).slice(0, 300),
    actorUid: user.uid,
    actorEmail: user.email || "",
    createdAt: serverTimestamp()
  });
}

export async function clearActivity() {
  const snapshots = await getDocs(collection(db, "activity"));
  const documents = snapshots.docs;
  for (let offset = 0; offset < documents.length; offset += 450) {
    const batch = writeBatch(db);
    documents.slice(offset, offset + 450).forEach((snapshot) => batch.delete(snapshot.ref));
    await batch.commit();
  }
}