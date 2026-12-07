# PROJECT_STRUCTURE — بنية الملفات

```text
YS GROUP/
├── index.html
├── products.html
├── admin.html
├── styles.css
├── app.js
├── site-data.js
├── admin.css
├── admin.js
├── site-bootstrap.js
├── firebase-client.js
├── firebase-repository.js
├── firestore.rules
├── firebase.json
├── .firebaserc
├── vercel.json
├── .gitignore
├── logo/
│   ├── dark.png
│   └── white.png
└── YS-GROUP-Project-Management/
    ├── AI_PROMPT.md
    ├── CHANGELOG.md
    ├── PROJECT_OVERVIEW.md
    ├── PROJECT_RULES.md
    ├── PROJECT_STRUCTURE.md
    ├── README.md
    ├── FIREBASE_SETUP.md
    └── TASKS.md
```

## أدوار الملفات
| المسار | الدور |
|---|---|
| `index.html` | الصفحة الرئيسية والتعريف بالشركة والفئات |
| `products.html` | استكشاف الفئات والمنتجات الحية وإرسال استفسار إلى الشركة |
| `admin.html` | لوحة محمية لتسجيل الدخول وإدارة الكتالوج والمحتوى والإعدادات والاستفسارات |
| `styles.css` | الأنماط المشتركة والتصميم المتجاوب |
| `app.js` | تفاعلات الموقع والمنتجات وقائمة الاستفسار وإرسالها |
| `site-data.js` | قيم المحتوى والتصنيفات الافتراضية لتهيئة Firestore |
| `admin.css` | تصميم لوحة الإدارة واستجابتها للمظهرين والأجهزة |
| `admin.js` | تسجيل الدخول وإدارة بيانات Firestore وسجل النشاط |
| `site-bootstrap.js` | تحميل إعداد Firebase والبيانات العامة ثم تشغيل تفاعلات الصفحات |
| `firebase-client.js` | إعداد Firebase Web SDK وAuthentication وFirestore |
| `firebase-repository.js` | وظائف قراءة وكتابة Firestore للزوار والمشرفين |
| `firestore.rules` | صلاحيات Firestore والتحقق من بيانات المحتوى والمنتجات والاستفسارات |
| `firebase.json`, `.firebaserc` | ربط Firebase CLI بقواعد المشروع ومشروع Firebase |
| `vercel.json` | ترويسات أمان أساسية لنشر الموقع الثابت على Vercel |
| `YS-GROUP-Project-Management/FIREBASE_SETUP.md` | إعداد الخدمات وتوفير UID للمشرف والنشر والاختبارات اليدوية |
| `logo/dark.png` | الشعار بخلفية داكنة |
| `logo/white.png` | الشعار بخلفية فاتحة |
| `YS-GROUP-Project-Management/` | وثائق القواعد ونظرة المشروع والمهام والتغييرات |

لا تتوفر حالياً صور أو موديلات منتجات أو مخزون أو أسعار معتمدة. ملفات Firebase والواجهة والقواعد جاهزة، لكن خدمات المشروع والقواعد لم تُنشر ولم تُختبر على قاعدة حية، كما لم يتم إنشاء حساب المشرف أو نشر الموقع.
