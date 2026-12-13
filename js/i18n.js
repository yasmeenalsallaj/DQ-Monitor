
const STRINGS = {
  en: {
    analystView: "Analyst view",
    engineerView: "Engineer view",
    switchLang: "العربية",

    crumbSources: "Data Sources",
    crumbDashboard: "Dashboard",
    crumbDetails: "Issue Details",
    crumbFix: "Fix Review",

    sourcesTitle: "Data Sources",
    sourcesSub: "Select a data source to check its quality.",
    upload: "Upload your own CSV",
    uploadSub: "The file is read in your browser only",
    rows: "rows",
    file: "File",
    tables: "tables",

    startScan: "Start Scan",
    selected: "Selected source: {name}",
    noneSelected: "Select a source to enable the scan.",
    scanning: "Scanning {name}…",
    scanSub: "Checking for missing, duplicate and inconsistent values.",
    scanBtn: "Scanning…",

    dashTitle: "Quality Dashboard",
    dashSub: "Review data quality and prioritize the issues that need attention.",
    score: "Quality score",
    Missing: "Missing",
    Duplicate: "Duplicate",
    Inconsistent: "Inconsistent",
    issuesToReview: "Issues to review",
    filter: "Filter by type",
    all: "All",
    rescan: "↻ Rescan",
    noIssues: "No issues of this type. Your data looks clean.",

    type: "Type",
    High: "High",
    Medium: "Medium",
    Low: "Low",
    open: "Unresolved",
    resolved: "Resolved",
    rejected: "Rejected",

    suggested: "Suggested fix",
    accept: "✔ Accept",
    edit: "✎ Edit",
    reject: "✖ Reject",

    detailsTitle: "Issue Details",
    detailsSub: "Understand the issue before reviewing a suggested fix.",
    aiExplain: "AI explanation",
    affected: "Affected rows",
    row: "Row",
    column: "Column",
    value: "Value",
    illustrative: "{shown} illustrative rows · {total} affected in total",

    rules: "Validation rules",
    engOnly: "(Engineer view only)",
    reviewFix: "Review fix →",

    fixTitle: "Fix Review",
    fixSub: "Review the suggestion and decide how to handle this issue.",
    affectedCells: "Affected cells",
    fixNote: "Review the proposed change before applying it to your data.",

    editTitle: "Edit the fix",
    fillWith: "Fill empty cells with:",
    dropRows: "Remove the incomplete rows",
    keepFirst: "Keep the first copy, remove the others",
    keepLast: "Keep the last copy, remove the others",
    mapTo: "→",
    applyEdit: "Apply edited fix",

    confirmTitle: "Confirm change",
    confirmText: "Applying this fix will modify {n} cells/rows in {name}. Do you want to continue?",
    cancel: "Cancel",
    confirm: "Confirm",
    applying: "Applying…",
    enterHint: "Press Enter to confirm · Esc to cancel",

    doneTitle: "Confirmation",
    doneSub: "The change has been applied to the selected issue.",
    doneMsg: "✔ Fix applied. The task is complete.",
    undo: "↶ Undo",
    back: "Back to Dashboard",
    scoreChange: "Quality score: {a}% → {b}%",
    undone: "Fix undone. The data is back to its previous state.",
    rejectedMsg: "Fix rejected. The issue stays on the list.",
    alreadyResolved: "This issue is already resolved.",
    emptyCell: "(empty)",

    sitemap: "Sitemap",
    sampleNote: "Sample data generated for the prototype — no real customers.",
    badCsv: "Could not read this file. Please upload a comma-separated .csv with a header row.",

    // Issue titles
    t_missing: "Missing {col} values",
    t_duplicate: "Duplicate records",
    t_inconsistent: "Inconsistent {col} values",

    // Explanations shown when an issue is selected
    x_missing: "The {col} column has {n} empty cells. Reports that rely on {col} will leave these {n} records out, so totals and contact lists will be incomplete.",
    x_duplicate: "{n} rows are exact copies of rows that already exist. Counting them twice inflates totals such as revenue and number of orders.",
    x_inconsistent: "The {col} column writes the same value in different ways ({examples}). Grouped reports will split one value into several groups.",

    // Suggested fixes
    f_missing: "Fill the {n} empty {col} cells with the placeholder \"{v}\", or remove the incomplete rows.",
    f_duplicate: "Keep the first copy of each record and remove the {n} extra copies.",
    f_inconsistent: "Replace the {n} variant spellings with one standard value per group."
  },

  ar: {
    analystView: "عرض المحلل",
    engineerView: "عرض المهندس",
    switchLang: "English",

    crumbSources: "مصادر البيانات",
    crumbDashboard: "لوحة الجودة",
    crumbDetails: "تفاصيل المشكلة",
    crumbFix: "مراجعة الإصلاح",

    sourcesTitle: "مصادر البيانات",
    sourcesSub: "اختر مصدر بيانات لفحص جودته.",
    upload: "ارفع ملف CSV خاص بك",
    uploadSub: "يُقرأ الملف داخل متصفحك فقط",
    rows: "صف",
    file: "ملف",
    tables: "جداول",

    startScan: "ابدأ الفحص",
    selected: "المصدر المختار: {name}",
    noneSelected: "اختر مصدرًا لتفعيل الفحص.",
    scanning: "جارٍ فحص {name}…",
    scanSub: "البحث عن القيم الناقصة والمكررة وغير المتسقة.",
    scanBtn: "جارٍ الفحص…",

    dashTitle: "لوحة جودة البيانات",
    dashSub: "راجع جودة البيانات ورتّب المشاكل حسب الأولوية.",
    score: "درجة الجودة",
    Missing: "ناقصة",
    Duplicate: "مكررة",
    Inconsistent: "غير متسقة",
    issuesToReview: "مشاكل للمراجعة",
    filter: "تصفية حسب النوع",
    all: "الكل",
    rescan: "↻ إعادة الفحص",
    noIssues: "لا توجد مشاكل من هذا النوع. بياناتك تبدو سليمة.",

    type: "النوع",
    High: "عالية",
    Medium: "متوسطة",
    Low: "منخفضة",
    open: "غير محلولة",
    resolved: "محلولة",
    rejected: "مرفوضة",

    suggested: "الإصلاح المقترح",
    accept: "✔ قبول",
    edit: "✎ تعديل",
    reject: "✖ رفض",

    detailsTitle: "تفاصيل المشكلة",
    detailsSub: "افهم المشكلة قبل مراجعة الإصلاح المقترح.",
    aiExplain: "شرح الذكاء الاصطناعي",
    affected: "الصفوف المتأثرة",
    row: "الصف",
    column: "العمود",
    value: "القيمة",
    illustrative: "{shown} صفوف للتوضيح · {total} متأثرة بالمجمل",

    rules: "قواعد التحقق",
    engOnly: "(عرض المهندس فقط)",
    reviewFix: "مراجعة الإصلاح ←",

    fixTitle: "مراجعة الإصلاح",
    fixSub: "راجع الاقتراح وقرّر كيف تتعامل مع المشكلة.",
    affectedCells: "الخلايا المتأثرة",
    fixNote: "راجع التغيير المقترح قبل تطبيقه على بياناتك.",

    editTitle: "تعديل الإصلاح",
    fillWith: "املأ الخلايا الفارغة بـ:",
    dropRows: "احذف الصفوف الناقصة",
    keepFirst: "احتفظ بالنسخة الأولى واحذف الباقي",
    keepLast: "احتفظ بالنسخة الأخيرة واحذف الباقي",
    mapTo: "←",
    applyEdit: "تطبيق الإصلاح المعدّل",

    confirmTitle: "تأكيد التغيير",
    confirmText: "تطبيق هذا الإصلاح سيعدّل {n} خلية/صف في {name}. هل تريد المتابعة؟",
    cancel: "إلغاء",
    confirm: "تأكيد",
    applying: "جارٍ التطبيق…",
    enterHint: "اضغط Enter للتأكيد · Esc للإلغاء",

    doneTitle: "تأكيد",
    doneSub: "تم تطبيق التغيير على المشكلة المختارة.",
    doneMsg: "✔ تم تطبيق الإصلاح. اكتملت المهمة.",
    undo: "↶ تراجع",
    back: "العودة إلى اللوحة",
    scoreChange: "درجة الجودة: {a}% ← {b}%",
    undone: "تم التراجع. عادت البيانات إلى حالتها السابقة.",
    rejectedMsg: "تم رفض الإصلاح. تبقى المشكلة في القائمة.",
    alreadyResolved: "هذه المشكلة محلولة مسبقًا.",
    emptyCell: "(فارغة)",

    sitemap: "خريطة الموقع",
    sampleNote: "بيانات تجريبية مولّدة للنموذج — لا تخص عملاء حقيقيين.",
    badCsv: "تعذّرت قراءة الملف. ارفع ملف ‎.csv‎ مفصولًا بفواصل وفيه صف عناوين.",

    // عناوين المشاكل
    t_missing: "قيم {col} ناقصة",
    t_duplicate: "سجلات مكررة",
    t_inconsistent: "قيم {col} غير متسقة",

    // الشروحات التي تظهر عند اختيار المشكلة
    x_missing: "يحتوي العمود {col} على {n} خلية فارغة. التقارير التي تعتمد على {col} ستستبعد هذه السجلات الـ{n}، فتصبح المجاميع وقوائم التواصل ناقصة.",
    x_duplicate: "يوجد {n} صفوف هي نسخ مطابقة لصفوف موجودة. حسابها مرتين يضخّم المجاميع مثل الإيرادات وعدد الطلبات.",
    x_inconsistent: "يكتب العمود {col} القيمة نفسها بأشكال مختلفة ({examples}). التقارير المجمّعة ستقسم القيمة الواحدة إلى عدة مجموعات.",

    // الإصلاحات المقترحة
    f_missing: "املأ خلايا {col} الفارغة ({n}) بالقيمة البديلة \"{v}\"، أو احذف الصفوف الناقصة.",
    f_duplicate: "احتفظ بالنسخة الأولى من كل سجل واحذف النسخ الزائدة ({n}).",
    f_inconsistent: "استبدل الكتابات المختلفة ({n}) بقيمة موحّدة لكل مجموعة."
  }
};

let LANG = "en";

function t(key, vars = {}) {
  const s =
    (STRINGS[LANG] && STRINGS[LANG][key]) ??
    STRINGS.en[key] ??
    key;

  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}
