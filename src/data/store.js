// Data store with localStorage persistence
const STORAGE_KEY = "founder_os_data";

export const SCHEMA_VERSION = 2;

export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

// Default strategy text — already present in the Vision module (not fabricated).
export const DEFAULT_STRATEGY = {
  vision:
    "أن نصبح استوديو تقني موثوق يقدم حلول رقمية مبتكرة وعالية الجودة، ونحول الأفكار التجارية إلى منتجات تقنية ناجحة.",
  mission:
    "تقديم خدمات تطوير البرمجيات والحلول الرقمية من خلال فريق ماهر ومتعاون باستخدام التقنيات الحديثة والهندسة المدعومة بالذكاء الاصطناعي، مع الحفاظ على الجودة المهنية والتحسين المستمر.",
  targetMarket: "",
  idealCustomer: "",
  positioning: "",
  differentiation: "",
  shortTerm: "",
  longTerm: "",
};

export const defaultData = {
  // Meta
  onboardingCompleted: false,
  studioName: "",
  createdAt: new Date().toISOString(),
  schemaVersion: SCHEMA_VERSION,

  // Settings (financial currency, date format)
  settings: {
    currency: "USD",
    dateFormat: "iso",
  },

  // Strategy (editable vision/mission/market positioning)
  strategy: { ...DEFAULT_STRATEGY },

  // Technical operations documentation (editable notes)
  opsDocs: {},

  // Tasks
  tasks: [],

  // Team Members
  teamMembers: [],

  // Clients / Leads (CRM)
  leads: [],

  // Meetings
  meetings: [],

  // Projects
  projects: [],

  // Content Ideas
  contentIdeas: [],

  // Decisions
  decisions: [],

  // Milestones
  milestones: [],

  // Documents
  documents: [],

  // Financial Records
  financialRecords: [],

  // Activity Log
  activities: [],

  // Strategic Objectives
  objectives: [],

  // Services
  services: [],

  // Naming Candidates
  namingCandidates: [],

  // Digital Presence
  digitalPresence: {},

  // Brand data
  brandData: {},

  // Checklists (persistent checkbox state)
  checklists: {},
};

export const loadData = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return { ...defaultData, ...parsed };
    }
  } catch (e) {
    console.error("Failed to load data:", e);
  }
  return { ...defaultData };
};

export const saveData = (data) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save data:", e);
  }
};

export const exportData = (data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `founder-os-backup-${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// Task statuses
export const TASK_STATUS = {
  NOT_STARTED: "not_started",
  IN_PROGRESS: "in_progress",
  BLOCKED: "blocked",
  UNDER_REVIEW: "under_review",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

export const TASK_STATUS_LABELS = {
  [TASK_STATUS.NOT_STARTED]: "لم يبدأ",
  [TASK_STATUS.IN_PROGRESS]: "قيد التنفيذ",
  [TASK_STATUS.BLOCKED]: "متوقف",
  [TASK_STATUS.UNDER_REVIEW]: "قيد المراجعة",
  [TASK_STATUS.COMPLETED]: "مكتمل",
  [TASK_STATUS.CANCELLED]: "ملغي",
};

export const TASK_STATUS_COLORS = {
  [TASK_STATUS.NOT_STARTED]: "badge-neutral",
  [TASK_STATUS.IN_PROGRESS]: "badge-primary",
  [TASK_STATUS.BLOCKED]: "badge-danger",
  [TASK_STATUS.UNDER_REVIEW]: "badge-warning",
  [TASK_STATUS.COMPLETED]: "badge-success",
  [TASK_STATUS.CANCELLED]: "badge-neutral",
};

// Priorities
export const PRIORITY = {
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
};

export const PRIORITY_LABELS = {
  [PRIORITY.CRITICAL]: "حرج",
  [PRIORITY.HIGH]: "عالي",
  [PRIORITY.MEDIUM]: "متوسط",
  [PRIORITY.LOW]: "منخفض",
};

export const PRIORITY_COLORS = {
  [PRIORITY.CRITICAL]: "badge-danger",
  [PRIORITY.HIGH]: "badge-warning",
  [PRIORITY.MEDIUM]: "badge-primary",
  [PRIORITY.LOW]: "badge-neutral",
};

// Lead stages
export const LEAD_STAGE = {
  NEW: "new",
  RESEARCHING: "researching",
  CONTACTED: "contacted",
  RESPONDED: "responded",
  MEETING_SCHEDULED: "meeting_scheduled",
  REQUIREMENTS_GATHERING: "requirements_gathering",
  PROPOSAL_SENT: "proposal_sent",
  NEGOTIATION: "negotiation",
  WON: "won",
  LOST: "lost",
};

export const LEAD_STAGE_LABELS = {
  [LEAD_STAGE.NEW]: "عميل جديد",
  [LEAD_STAGE.RESEARCHING]: "بحث",
  [LEAD_STAGE.CONTACTED]: "تم التواصل",
  [LEAD_STAGE.RESPONDED]: "تم الرد",
  [LEAD_STAGE.MEETING_SCHEDULED]: "اجتماع مجدول",
  [LEAD_STAGE.REQUIREMENTS_GATHERING]: "جمع المتطلبات",
  [LEAD_STAGE.PROPOSAL_SENT]: "تم إرسال العرض",
  [LEAD_STAGE.NEGOTIATION]: "تفاوض",
  [LEAD_STAGE.WON]: "تم الفوز",
  [LEAD_STAGE.LOST]: "خسارة",
};

export const LEAD_STAGE_COLORS = {
  [LEAD_STAGE.NEW]: "#3b82f6",
  [LEAD_STAGE.RESEARCHING]: "#8b5cf6",
  [LEAD_STAGE.CONTACTED]: "#06b6d4",
  [LEAD_STAGE.RESPONDED]: "#10b981",
  [LEAD_STAGE.MEETING_SCHEDULED]: "#f59e0b",
  [LEAD_STAGE.REQUIREMENTS_GATHERING]: "#f97316",
  [LEAD_STAGE.PROPOSAL_SENT]: "#ec4899",
  [LEAD_STAGE.NEGOTIATION]: "#14b8a6",
  [LEAD_STAGE.WON]: "#22c55e",
  [LEAD_STAGE.LOST]: "#ef4444",
};

// Content stages
export const CONTENT_STAGE = {
  IDEA: "idea",
  RESEARCH: "research",
  SCRIPT: "script",
  RECORDING: "recording",
  EDITING: "editing",
  REVIEW: "review",
  READY: "ready",
  PUBLISHED: "published",
};

export const CONTENT_STAGE_LABELS = {
  [CONTENT_STAGE.IDEA]: "فكرة",
  [CONTENT_STAGE.RESEARCH]: "بحث",
  [CONTENT_STAGE.SCRIPT]: "كتابة النص",
  [CONTENT_STAGE.RECORDING]: "تسجيل",
  [CONTENT_STAGE.EDITING]: "مونتاج",
  [CONTENT_STAGE.REVIEW]: "مراجعة",
  [CONTENT_STAGE.READY]: "جاهز للنشر",
  [CONTENT_STAGE.PUBLISHED]: "منشور",
};

// Project phases
export const PROJECT_PHASE = {
  DISCOVERY: "discovery",
  REQUIREMENTS: "requirements",
  PROPOSAL: "proposal",
  AGREEMENT: "agreement",
  DESIGN: "design",
  DEVELOPMENT: "development",
  TESTING: "testing",
  CLIENT_REVIEW: "client_review",
  DELIVERY: "delivery",
  SUPPORT: "support",
  CASE_STUDY: "case_study",
};

export const PROJECT_PHASE_LABELS = {
  [PROJECT_PHASE.DISCOVERY]: "الاكتشاف",
  [PROJECT_PHASE.REQUIREMENTS]: "المتطلبات",
  [PROJECT_PHASE.PROPOSAL]: "العرض",
  [PROJECT_PHASE.AGREEMENT]: "الاتفاق",
  [PROJECT_PHASE.DESIGN]: "التصميم",
  [PROJECT_PHASE.DEVELOPMENT]: "التطوير",
  [PROJECT_PHASE.TESTING]: "الاختبار",
  [PROJECT_PHASE.CLIENT_REVIEW]: "مراجعة العميل",
  [PROJECT_PHASE.DELIVERY]: "التسليم",
  [PROJECT_PHASE.SUPPORT]: "الدعم",
  [PROJECT_PHASE.CASE_STUDY]: "دراسة الحالة",
};

// Phases
export const PHASES = {
  FOUNDATION: "foundation",
  BRAND_PORTFOLIO: "brand_portfolio",
  MARKET_ENTRY: "market_entry",
  DELIVERY_GROWTH: "delivery_growth",
};

export const PHASE_LABELS = {
  [PHASES.FOUNDATION]: "المرحلة التأسيسية",
  [PHASES.BRAND_PORTFOLIO]: "العلامة التجارية والمحفظة",
  [PHASES.MARKET_ENTRY]: "الدخول للسوق",
  [PHASES.DELIVERY_GROWTH]: "التسليم والنمو",
};

// Optional starter plan. This is intentionally not added to defaultData.tasks.
export const DEFAULT_TASKS = [
  {
    id: "t-found-1",
    title: "تحديد رؤية الاستوديو ونطاقه",
    phase: PHASES.FOUNDATION,
    priority: PRIORITY.CRITICAL,
    status: TASK_STATUS.NOT_STARTED,
    description: "تحديد الغرض والسوق وخدمات الاستوديو الأساسية حتى يصبح قرار التأسيس واضحاً وقابلاً للتنفيذ.",
    steps: [
      "اكتب بوضوح المشكلة التي يعالجها الاستوديو ولمن يقدم خدماته.",
      "حدد 2 إلى 3 خدمات أساسية لا يتجاوزها العرض الأولي.",
      "حدد أهداف الإطلاق خلال أول 90 يوماً.",
      "راجع النطاق مع المؤسس أو الشركاء وثبت الافتراضات.",
    ],
    expectedEvidence: "وثيقة موجزة للرؤية والنطاق والأهداف، مع اعتماد المؤسس أو الفريق.",
    dependencies: [],
  },
  {
    id: "t-found-2",
    title: "إنشاء الهيكل التشغيلي الأساسي",
    phase: PHASES.FOUNDATION,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "تأسيس الأدوات والمسارات الداخلية التي تضمن عمل الفريق وتسليم المهام بصورة منظمة.",
    steps: [
      "حدد أدوار الفريق ومسؤوليات كل دور.",
      "اختر أدوات إدارة المهام والتواصل والملفات.",
      "وثق مسار المهمة من الاستلام إلى التسليم.",
      "أنشئ القنوات والمساحات المشتركة وحدد قواعد الاستخدام.",
    ],
    expectedEvidence: "مخطط مسؤوليات وأدوات عمل فعالة ومسار تسليم موثق.",
    dependencies: ["t-found-1"],
  },
  {
    id: "t-found-3",
    title: "إعداد القواعد المالية والمحاسبية",
    phase: PHASES.FOUNDATION,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "وضوح التكلفة والتسعير والفوترة يحمي الاستوديو من المخاطر المالية ويجعل القرار مبنياً على أرقام.",
    steps: [
      "أدرج التكاليف الثابتة والمتغيرة المتوقعة.",
      "حدد الحد الأدنى اليومي أو الساعي للعائد.",
      "اختر نماذج التسعير المناسبة لكل خدمة.",
      "جهز قالب عرض سعر وفاتورة وسياسة تحصيل.",
    ],
    expectedEvidence: "ميزانية تأسيسية ونماذج تسعير وعروض وفواتير قابلة للاستخدام.",
    dependencies: ["t-found-1"],
  },
  {
    id: "t-found-4",
    title: "توثيق عملية الاستوديو الأساسية",
    phase: PHASES.FOUNDATION,
    priority: PRIORITY.MEDIUM,
    status: TASK_STATUS.NOT_STARTED,
    description: "توثيق عملية البيع والتسليم والدعم يقلل الاعتماد على الأفراد ويسهل تحسين الجودة.",
    steps: [
      "ارسم رحلة العميل من أول التواصل حتى الدعم.",
      "حدد نقاط التسليم والمراجعات والموافقات.",
      "أضف ضوابط الجودة وقائمة التحقق قبل التسليم.",
      "اختر مالكاً لكل مرحلة وحدد مؤشرات المتابعة.",
    ],
    expectedEvidence: "دليل عمليات مع مخطط رحلة العميل وقوائم تحقق وتسليمات.",
    dependencies: ["t-found-2"],
  },
  {
    id: "t-brand-1",
    title: "تصميم الهوية والتسمية",
    phase: PHASES.BRAND_PORTFOLIO,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "بناء اسم وهوية بصرية متسقة تجعل الاستوديو قابلاً للتذكر وتهيئه للظهور المهني.",
    steps: [
      "راجع أسماء مرشحة وتأكد من توفرها قانونياً ورقميًا.",
      "اختر الاسم النهائي واكتب مسوّغ الاختيار.",
      "حدد الألوان والخطوط وأسلوب الصور.",
      "أنشئ دليل هوية مبسطاً وشعاراً أساسياً.",
    ],
    expectedEvidence: "اسم معتمد ودليل هوية وشعار وملفات الاستخدام الأساسية.",
    dependencies: ["t-found-1"],
  },
  {
    id: "t-brand-2",
    title: "بناء عرض الخدمات",
    phase: PHASES.BRAND_PORTFOLIO,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "تحويل قدرات الاستوديو إلى عرض واضح للمشكلة والحل والمخرجات للعملاء المحتملين.",
    steps: [
      "عرّف العميل المستهدف لكل خدمة.",
      "اكتب المشكلة والحل والمخرجات المتوقعة.",
      "ضع نطاقاً وشروطاً واستثناءات واضحة.",
      "راجع العرض مع فريق التسليم وقارن الطلبات المحتملة.",
    ],
    expectedEvidence: "كتالوج خدمات مع وصف ونطاق وتسعير أو إطار عرض سعر لكل خدمة.",
    dependencies: ["t-found-1", "t-found-3"],
  },
  {
    id: "t-brand-3",
    title: "إطلاق موقع الاستوديو",
    phase: PHASES.BRAND_PORTFOLIO,
    priority: PRIORITY.CRITICAL,
    status: TASK_STATUS.NOT_STARTED,
    description: "إنشاء حضور رقمي موثوق يشرح القيمة والخدمات ويحول الزوار إلى اتصال واضح.",
    steps: [
      "حدد الصفحات الأساسية والرسائل لكل صفحة.",
      "جهز المحتوى والأعمال وشهادات إن وجدت.",
      "نفذ الموقع ربطاً بهوية الاستوديو وخدماته.",
      "اختبر النماذج والجوال والصفحات الأساسية ثم انشر الموقع.",
    ],
    expectedEvidence: "رابط موقع منشور، ونموذج اتصال يعمل، وصفحات محسنة للجوال.",
    dependencies: ["t-brand-1", "t-brand-2"],
  },
  {
    id: "t-brand-4",
    title: "إعداد 3 دراسات حالة أولية",
    phase: PHASES.BRAND_PORTFOLIO,
    priority: PRIORITY.MEDIUM,
    status: TASK_STATUS.NOT_STARTED,
    description: "إظهار القدرة التنفيذية عبر أعمال حقيقية أو نماذج واقعية ذات قصة ومخرجات محددة.",
    steps: [
      "اختر أعمالاً أو نماذج يبرز فيها تأثير واضح.",
      "وثق المشكلة والحل والدور والمخرجات.",
      "أضف مقاييس أو نتائج موثقة دون مبالغات.",
      "راجع المشروع من الناحية القانونية والنشرية ثم انشره.",
    ],
    expectedEvidence: "ثلاث دراسات حالة منشورة أو جاهزة للنشر مع مخرجات ومقاييس.",
    dependencies: ["t-brand-3"],
  },
  {
    id: "t-market-1",
    title: "بناء قائمة عملاء مستهدفين",
    phase: PHASES.MARKET_ENTRY,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "تركيز الجهد التجاري على شرائح ذات احتياج واقعي بدل الترويج العشوائي.",
    steps: [
      "حدد شريحة عميل أولية وصفات الصلاحية والاحتياج.",
      "ابحث عن جهات وافراد مناسبين وأنشئ قائمة أولية.",
      "صنف الحسابات حسب الأولوية والملاءمة.",
      "تحقق من بيانات التواصل وصِغ افتراضات المتابعة.",
    ],
    expectedEvidence: "قائمة مستهدفين مصنفة ببيانات اتصال وأولوية وسبب الملاءمة.",
    dependencies: ["t-brand-2"],
  },
  {
    id: "t-market-2",
    title: "إعداد عرض بيعي ورسائل تواصل",
    phase: PHASES.MARKET_ENTRY,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "توحيد الرسالة التجارية مع تخصيص مناسب لاتصالات الاستوديو ويقلل كثرة إعادة الصياغة.",
    steps: [
      "اكتب عرض قيمة قصيراً وموجهاً للعميل.",
      "جهز رسائل أول تواصل ومتابعة واعتراضات شائعة.",
      "أنشئ عرض تقديمي قصيراً يدعم المحادثة.",
      "اختبر الرسائل مع عينة صغيرة وحسّن بناءً على الردود.",
    ],
    expectedEvidence: "حزمة بيع تعمل تشمل عرضاً وقوالب رسائل وعرضاً تقديمياً.",
    dependencies: ["t-market-1"],
  },
  {
    id: "t-market-3",
    title: "تشغيل حملات وصول مبكرة",
    phase: PHASES.MARKET_ENTRY,
    priority: PRIORITY.MEDIUM,
    status: TASK_STATUS.NOT_STARTED,
    description: "بدء تعلم السوق عبر محاولات تواصل قابلة للقياس وذات طبيعة أخلاقية ومهنية.",
    steps: [
      "اختر قنوات وصول تتناسب مع الشريحة المستهدفة.",
      "ضع هدفاً وعدداً ومهلة لحملة البداية.",
      "نفذ التوصالات وسجل كل تفاعل.",
      "راجع معدلات الرد واحجز محادثات مكتملة.",
    ],
    expectedEvidence: "سجل حملات وتفاعلات ومواعيد أو فرص ناشئة وملاحظات تعلم.",
    dependencies: ["t-market-2"],
  },
  {
    id: "t-market-4",
    title: "تجهيز مسار اكتشاف وتسعير العميل",
    phase: PHASES.MARKET_ENTRY,
    priority: PRIORITY.CRITICAL,
    status: TASK_STATUS.NOT_STARTED,
    description: "تحويل الاهتمام إلى مشروع مفهوم النطاق والتكلفة والمخاطر والجدول.",
    steps: [
      "جهز نموذج اكتشاف وأسئلة إلزامية.",
      "وثق افتراضات النطاق والمخرجات.",
      "أنشئ قالب عرض سعر واتفاق.",
      "حدد إجراءات الموافقة والتغيير والفوترة.",
    ],
    expectedEvidence: "مسار اكتشاف كامل ونموذج عرض سعر واتفاق جاهزة للاستخدام.",
    dependencies: ["t-brand-2", "t-market-2"],
  },
  {
    id: "t-growth-1",
    title: "تشغيل مشروع تجريبي متكامل",
    phase: PHASES.DELIVERY_GROWTH,
    priority: PRIORITY.CRITICAL,
    status: TASK_STATUS.NOT_STARTED,
    description: "اختبار العملية الكاملة على مشروع فعلي لاكتشاف فجوات التسليم والجودة.",
    steps: [
      "اختر مشروعاً تجريبياً ذا نطاق محدود.",
      "طبّق عملية الاكتشاف والتخطيط والتسليم.",
      "سجل المخاطر والتغييرات والدروس.",
      "راجع رضا العميل وجودة المخرجات بعد التسليم.",
    ],
    expectedEvidence: "مشروع تسليم مكتمل وتقرير مراجعة بعد التنفيذ ودروس قابلة للتطبيق.",
    dependencies: ["t-market-4", "t-found-4"],
  },
  {
    id: "t-growth-2",
    title: "تأسيس بوابة جودة وتسليم",
    phase: PHASES.DELIVERY_GROWTH,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "توحيد فحص الجودة والمراجعة والموافقة قبل تسليم أي مشروع.",
    steps: [
      "عرّف قائمة فحص لكل نوع من المشاريع.",
      "حدد معايير القبول ومراجعي الجودة.",
      "جهز قالب تسليم واستلام عميل.",
      "أدرج معايير الأمان والملكية والنسخ الاحتياطي.",
    ],
    expectedEvidence: "قوائم جودة وتسليم وسياسات قبول واستلام موثقة.",
    dependencies: ["t-found-4"],
  },
  {
    id: "t-growth-3",
    title: "إطلاق آلية دعم وصيانة",
    phase: PHASES.DELIVERY_GROWTH,
    priority: PRIORITY.HIGH,
    status: TASK_STATUS.NOT_STARTED,
    description: "تحديد الالتزامات بعد التسليم حتى يكون الدعم قابلاً للتخطيط ومربحاً ومتسقاً.",
    steps: [
      "حدد ساعات الدعم وقنوات التقديم.",
      "صنف الأولويات وأوقات الاستجابة.",
      "جهز نماذج صيانة وعقود دعم.",
      "أنشئ مسار تصعيد للأعطال الحرجة.",
    ],
    expectedEvidence: "سياسة دعم وجدول أولويات وعروض صيانة ومسار تصعيد.",
    dependencies: ["t-growth-1", "t-growth-2"],
  },
  {
    id: "t-growth-4",
    title: "إنشاء لوحة مؤشرات تحسين النمو",
    phase: PHASES.DELIVERY_GROWTH,
    priority: PRIORITY.MEDIUM,
    status: TASK_STATUS.NOT_STARTED,
    description: "قياس التسويق والتسليم والجودة لاتخاذ قرارات نمو مبنية على بيانات.",
    steps: [
      "حدد مؤشرات المبيعات والتسليم والجودة.",
      "اختر مصدر بيانات لكل مؤشر.",
      "أنشئ لوحة مراجعة دورية بسيطة.",
      "حدد إجراءاً لكل مؤشر خارج الهدف.",
    ],
    expectedEvidence: "لوحة مؤشرات وفترة مراجعة دورية وإجراءات تصحيح مسجلة.",
    dependencies: ["t-growth-1"],
  },
];

// Growth stages
export const GROWTH_STAGES = {
  FOUNDATION: "foundation",
  GROWTH: "growth",
  EXPANSION: "expansion",
};

// Content pillars
export const CONTENT_PILLARS = [
  "دروس برمجية",
  "أدوات الذكاء الاصطناعي",
  "React وتطوير الواجهات",
  "تطوير Full-Stack",
  "تطوير مشاريع حقيقية",
  "خلف الكواليس",
  "نصائح هندسة البرمجيات",
  "رحلة المؤسس",
];

// Service categories
export const SERVICE_CATEGORIES = [
  { id: "web", name: "تطوير الويب", icon: "🌐" },
  { id: "custom", name: "برمجيات مخصصة", icon: "⚙️" },
  { id: "ai", name: "الذكاء الاصطناعي والأتمتة", icon: "🤖" },
  { id: "apps", name: "تطوير التطبيقات", icon: "📱" },
];

// Default services (used for initial migration)
export const DEFAULT_SERVICES = {
  web: [
    {
      id: "w1",
      name: "مواقع الشركات",
      description: "مواقع احترافية للشركات والمؤسسات",
      targetCustomer: "الشركات الصغيرة والمتوسطة",
      problem: "حاجة لوجود رقمي احترافي",
      deliverables: "موقع متكامل + لوحة تحكم",
      complexity: "متوسط",
      status: "available",
      category: "web",
    },
    {
      id: "w2",
      name: "مواقع الأعمال",
      description: "مواقع تعرض الخدمات وتجذب العملاء",
      targetCustomer: "أصحاب الأعمال",
      problem: "التسويق الرقمي",
      deliverables: "موقع + SEO",
      complexity: "متوسط",
      status: "available",
      category: "web",
    },
    {
      id: "w3",
      name: "صفحات الهبوط",
      description: "صفحات مخصصة لحملة تسويقية",
      targetCustomer: "المسوقين وأصحاب المشاريع",
      problem: "تحويل الزوار",
      deliverables: "صفحة هبوط محسّنة",
      complexity: "منخفض",
      status: "available",
      category: "web",
    },
    {
      id: "w4",
      name: "متاجر إلكترونية",
      description: "منصات بيع إلكتروني متكاملة",
      targetCustomer: "التجار والشركات",
      problem: "البيع أونلاين",
      deliverables: "متجر + بوابة دفع",
      complexity: "عالي",
      status: "available",
      category: "web",
    },
    {
      id: "w5",
      name: "منصات ويب",
      description: "منصات وتطبيقات ويب مخصصة",
      targetCustomer: "الشركات والمؤسسات",
      problem: "أتمتة العمليات",
      deliverables: "منصة ويب كاملة",
      complexity: "عالي",
      status: "available",
      category: "web",
    },
  ],
  custom: [
    {
      id: "c1",
      name: "أنظمة إدارة",
      description: "أنظمة مخصصة لإدارة العمليات",
      targetCustomer: "الشركات",
      problem: "إدارة العمليات",
      deliverables: "نظام إدارة متكامل",
      complexity: "عالي",
      status: "available",
      category: "custom",
    },
    {
      id: "c2",
      name: "حلول CRM",
      description: "أنظمة إدارة علاقات العملاء",
      targetCustomer: "فرق المبيعات",
      problem: "متابعة العملاء",
      deliverables: "نظام CRM",
      complexity: "عالي",
      status: "available",
      category: "custom",
    },
    {
      id: "c3",
      name: "أنظمة الحجز",
      description: "أنظمة حجز المواعيد والخدمات",
      targetCustomer: "مقدمي الخدمات",
      problem: "إدارة الحجوزات",
      deliverables: "نظام حجز",
      complexity: "متوسط",
      status: "available",
      category: "custom",
    },
    {
      id: "c4",
      name: "لوحات التحكم",
      description: "لوحات تحكم ولوحات بيانات",
      targetCustomer: "الإدارة",
      problem: "اتخاذ القرارات",
      deliverables: "Dashboard تفاعلي",
      complexity: "متوسط",
      status: "available",
      category: "custom",
    },
  ],
  ai: [
    {
      id: "a1",
      name: "تكاملات AI",
      description: "دمج الذكاء الاصطناعي مع الأنظمة",
      targetCustomer: "الشركات التقنية",
      problem: "تحسين الأداء",
      deliverables: "API integration",
      complexity: "عالي",
      status: "available",
      category: "ai",
    },
    {
      id: "a2",
      name: "Chatbots",
      description: "روبوتات محادثة ذكية",
      targetCustomer: "الخدمات والدعم",
      problem: "الرد الآلي",
      deliverables: "Chatbot متكامل",
      complexity: "متوسط",
      status: "available",
      category: "ai",
    },
    {
      id: "a3",
      name: "أتمتة العمليات",
      description: "أتمتة المهام المتكررة",
      targetCustomer: "جميع القطاعات",
      problem: "توفير الوقت",
      deliverables: "سير عمل مؤتمت",
      complexity: "متوسط",
      status: "available",
      category: "ai",
    },
    {
      id: "a4",
      name: "مساعدين ذكيين",
      description: "مساعدون مخصصون بالذكاء الاصطناعي",
      targetCustomer: "الشركات",
      problem: "خدمة العملاء",
      deliverables: "AI Assistant",
      complexity: "عالي",
      status: "available",
      category: "ai",
    },
  ],
  apps: [
    {
      id: "ap1",
      name: "تطبيقات ويب",
      description: "تطبيقات ويب تفاعلية",
      targetCustomer: "الشركات",
      problem: "الوصول الرقمي",
      deliverables: "تطبيق ويب",
      complexity: "عالي",
      status: "available",
      category: "apps",
    },
    {
      id: "ap2",
      name: "تطبيقات موبايل",
      description: "عند التأهل، تطبيقات موبايل",
      targetCustomer: "الشركات",
      problem: "تجربة الموبايل",
      deliverables: "تطبيق موبايل",
      complexity: "عالي",
      status: "future",
      category: "apps",
    },
    {
      id: "ap3",
      name: "تكاملات API",
      description: "ربط الأنظمة والخدمات",
      targetCustomer: "الشركات التقنية",
      problem: "تكامل الأنظمة",
      deliverables: "API متكامل",
      complexity: "متوسط",
      status: "available",
      category: "apps",
    },
  ],
};

// Service pricing models (manual configuration — never invented)
export const PRICING_MODELS = [
  { value: "", label: "غير محدد" },
  { value: "fixed", label: "سعر ثابت" },
  { value: "starting", label: "سعر يبدأ من" },
  { value: "hourly", label: "بالساعة" },
  { value: "quote", label: "عرض سعر حسب المشروع" },
  { value: "undetermined", label: "السعر غير محدد بعد" },
];

export const pricingLabel = (service) => {
  const model = PRICING_MODELS.find(
    (m) => m.value === ((service && service.pricingModel) || ""),
  );
  return model ? model.label : "غير محدد";
};

/**
 * Append an activity entry (capped at 100).
 * Shared by AppContext and the pure task-update helper below.
 */
export const addActivity = (activities, type, message) => {
  return [
    { id: generateId(), type, message, date: new Date().toISOString() },
    ...(activities || []),
  ].slice(0, 100);
};

/**
 * Pure task-update transition (used by the AppContext reducer and by tests).
 * Handles the completion/override bookkeeping exactly as the reducer should:
 * - New completion with `overrideDependencies` → stamps override fields and
 *   records a `task_overridden` activity carrying the explanation.
 * - New normal completion → records a `task_completed` activity.
 * - The caller is responsible for running `validateTaskCompletion` first
 *   (gates: unmet deps / missing evidence / missing override explanation).
 * Returns { tasks, activities }.
 */
export const applyTaskUpdate = (
  tasks,
  activities,
  existingTask,
  rawPayload,
) => {
  const isNewCompletion =
    rawPayload.status === "completed" &&
    !!existingTask &&
    existingTask.status !== "completed";
  const isOverride = isNewCompletion && !!rawPayload.overrideDependencies;
  const today = new Date().toISOString().split("T")[0];
  const payload = isOverride
    ? {
        ...rawPayload,
        overrideDate: rawPayload.overrideDate || today,
        completionDate: rawPayload.completionDate || today,
        completionNotes:
          rawPayload.completionNotes || rawPayload.overrideExplanation,
        completionEvidence:
          rawPayload.completionEvidence || rawPayload.overrideEvidence,
      }
    : rawPayload;

  const nextTasks = tasks.map((t) =>
    t.id === payload.id
      ? {
          ...t,
          ...payload,
          blockedBy: undefined,
          updatedAt: new Date().toISOString(),
        }
      : t,
  );

  let nextActivities = activities;
  if (isNewCompletion) {
    const task = nextTasks.find((t) => t.id === payload.id);
    if (task) {
      if (isOverride) {
        const why = String(task.overrideExplanation || "").slice(0, 120);
        nextActivities = addActivity(
          activities,
          "task_overridden",
          `إنجاز بتجاوز التبعيات: ${task.title} — ${why}`,
        );
      } else {
        nextActivities = addActivity(
          activities,
          "task_completed",
          `تم إنجاز: ${task.title}`,
        );
      }
    }
  }
  return { tasks: nextTasks, activities: nextActivities };
};

// Dependency utilities
export const hasCircularDependency = (taskId, dependencies, tasks) => {
  if (!dependencies || dependencies.length === 0) return false;
  if (dependencies.includes(taskId)) return true;
  const visited = new Set();
  const check = (id) => {
    if (id === taskId) return true;
    if (visited.has(id)) return false;
    visited.add(id);
    const task = tasks.find((t) => t.id === id);
    if (!task || !task.dependencies) return false;
    return task.dependencies.some((dep) => check(dep));
  };
  return dependencies.some((dep) => check(dep));
};

export const getUnmetDependencies = (task, tasks) => {
  if (!task.dependencies || task.dependencies.length === 0) return [];
  return task.dependencies
    .map((depId) => tasks.find((t) => t.id === depId))
    .filter((dep) => dep && dep.status !== "completed");
};

/**
 * Gate for every transition INTO 'completed'.
 * Pure function — enforced in the reducer and covered by tests.
 *
 * Rules:
 *  - Only NEW completions are validated (edits of already-completed tasks pass).
 *  - Unmet dependencies block completion unless explicitly overridden.
 *  - Overrides require BOTH an explanation and evidence.
 *  - Normal completion requires notes AND evidence.
 *
 * Returns { ok: true } or { ok: false, reason, unmet? }.
 */
export const validateTaskCompletion = (existingTask, payload, tasks) => {
  if (!payload || payload.status !== "completed") return { ok: true };
  if (!existingTask || existingTask.status === "completed") return { ok: true };

  const merged = { ...existingTask, ...payload };
  const unmet = getUnmetDependencies(merged, tasks);

  if (unmet.length > 0 && !payload.overrideDependencies) {
    return { ok: false, reason: "unmet_deps", unmet };
  }

  if (payload.overrideDependencies) {
    const explanation = String(payload.overrideExplanation || "").trim();
    const evidence = String(payload.overrideEvidence || "").trim();
    if (explanation.length < 10 || !evidence) {
      return { ok: false, reason: "missing_override" };
    }
    return { ok: true, unmet };
  }

  const notes = String(payload.completionNotes || "").trim();
  const completionEvidence = String(payload.completionEvidence || "").trim();
  if (!notes || !completionEvidence) {
    return { ok: false, reason: "missing_evidence" };
  }
  return { ok: true, unmet };
};
