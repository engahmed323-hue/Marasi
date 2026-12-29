import heroImg from '../assets/images/hero_industrial_facility_1798546855542.jpg';
import valvesPumpsImg from '../assets/images/service_valves_pumps_1798546856279.jpg';
import exchangerBearingImg from '../assets/images/service_exchanger_bearing_1798546856155.jpg';
import suppliesImg from '../assets/images/supplies_consumables_1798546855845.jpg';

export type Language = 'ar' | 'en';

export type ServiceCategory =
  | 'all'
  | 'valves'
  | 'pumps'
  | 'thermal'
  | 'bearings';

export interface ServiceItem {
  id: string;
  index: string;
  category: Exclude<ServiceCategory, 'all'>;
  title: Record<Language, string>;
  technicalLabel: string;
  description: Record<Language, string>;
  highlights: Record<Language, string[]>;
}

export interface SupplyCategory {
  id: string;
  index: string;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  items: {
    name: Record<Language, string>;
    detail: Record<Language, string>;
  }[];
}

export const ASSETS = {
  logo: './icon.png',
  hero: heroImg,
  valvesPumps: valvesPumpsImg,
  exchangerBearing: exchangerBearingImg,
  supplies: suppliesImg,
} as const;

/**
 * Update `taxRegistrationNumber` here once the official number is ready.
 * Leave as empty string to display the clean "pending update" notice on the site.
 */
export const COMPANY_INFO = {
  name: {
    ar: 'مراسي للخدمات الهندسية والتوريدات',
    en: 'Marasi Engineering Services & Supplies',
  },
  shortName: {
    ar: 'مراسي',
    en: 'Marasi',
  },
  address: {
    ar: 'المقطم، القاهرة، جمهورية مصر العربية',
    en: 'Mokattam, Cairo, Egypt',
  },
  district: {
    ar: 'المقطم، القاهرة',
    en: 'Mokattam, Cairo',
  },
  taxRegistrationNumber: '',
  activitySummary: {
    ar: 'صيانة المعدات الصناعية الدقيقة وتوريد المستهلكات وقطع الغيار الهندسية',
    en: 'Precision industrial equipment maintenance, consumables, and spare parts supply',
  },
} as const;

export const SERVICE_CATEGORIES: {
  id: ServiceCategory;
  label: Record<Language, string>;
}[] = [
  { id: 'all', label: { ar: 'جميع الخدمات', en: 'All Services' } },
  { id: 'valves', label: { ar: 'البلوف', en: 'Valves' } },
  { id: 'pumps', label: { ar: 'الطلمبات والمضخات', en: 'Pumps' } },
  { id: 'thermal', label: { ar: 'المبادلات والغلايات', en: 'Exchangers & Boilers' } },
  { id: 'bearings', label: { ar: 'كراسي التحميل', en: 'Babbitt Bearings' } },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'valves-maintenance',
    index: '01',
    category: 'valves',
    title: {
      ar: 'صيانة جميع أنواع البلوف',
      en: 'Comprehensive Valve Maintenance',
    },
    technicalLabel: 'Gate · Butterfly · Ball · Check & Control Valves',
    description: {
      ar: 'فحص وعمرة وصيانة شاملة لجميع أنواع البلوف الصناعية، بما في ذلك البلوف البوابية وبلوف الفراشة وبلوف الكرة وبلوف عدم الرجوع، لضمان إحكام الغلق وسلامة خطوط التشغيل.',
      en: 'Complete overhaul, lapping, packing replacement, and pressure testing for gate, butterfly, ball, and all industrial valve types to restore zero-leakage shutoff.',
    },
    highlights: {
      ar: ['البلوف البوابية (Gate)', 'بلوف الفراشة (Butterfly)', 'بلوف الكرة (Ball)'],
      en: ['Gate Valves', 'Butterfly Valves', 'Ball Valves'],
    },
  },
  {
    id: 'general-pumps',
    index: '02',
    category: 'pumps',
    title: {
      ar: 'صيانة جميع أنواع الطلمبات',
      en: 'All-Type Pump Overhaul',
    },
    technicalLabel: 'Centrifugal · Multistage · Positive Displacement',
    description: {
      ar: 'أعمال الفك والتنظيف والقياس والفحص الهندسي وتغيير موانع التسرب الميكانيكية وإعادة التجميع لجميع أنواع الطلمبات الصناعية المستخدمة في خطوط الإنتاج والمرافق.',
      en: 'Full disassembly, tolerance inspection, impeller refurbishment, mechanical seal replacement, and dynamic assembly for industrial pump systems.',
    },
    highlights: {
      ar: ['استبدال موانع التسرب', 'صيانة الأعمدة والريش', 'اختبار الكفاءة التشغيلية'],
      en: ['Mechanical Seals', 'Shaft & Impeller Service', 'Performance Testing'],
    },
  },
  {
    id: 'heat-exchangers',
    index: '03',
    category: 'thermal',
    title: {
      ar: 'تغيير مواسير المبادلات الحرارية',
      en: 'Heat Exchanger Retubing',
    },
    technicalLabel: 'Shell & Tube Retubing · Hydrotesting',
    description: {
      ar: 'سحب المواسير التالفة وتنظيف الحزم الأنبوبية وتركيب ودرج المواسير الجديدة للمبادلات الحرارية، يعقبها اختبار ضغط هيدروستاتيكي للتحقق من عدم وجود أي تسريبات.',
      en: 'Tube extraction, tubesheet preparation, precision retubing and tube rolling, followed by hydrostatic pressure testing to verify bundle integrity.',
    },
    highlights: {
      ar: ['استبدال الحزم الأنبوبية', 'تنظيف وفحص الألواح', 'اختبار الضغط الهيدروستاتيكي'],
      en: ['Bundle Retubing', 'Tubesheet Inspection', 'Hydrostatic Testing'],
    },
  },
  {
    id: 'boiler-leaks',
    index: '04',
    category: 'thermal',
    title: {
      ar: 'إصلاح تهريبات الغلايات',
      en: 'Boiler Leak Repair',
    },
    technicalLabel: 'Steam & Industrial Boiler Leak Remediation',
    description: {
      ar: 'كشف مواقع التهريب في الغلايات الصناعية ومعالجتها وفق الأصول الفنية ومعايير السلامة، بما يضمن استقرار ضغط البخار وتقليل فاقد التشغيل.',
      en: 'Diagnostic leak detection and precision mechanical repair for industrial boiler tubes, headers, and pressure joints to restore safe steam operation.',
    },
    highlights: {
      ar: ['كشف دقيق لمواضع التسريب', 'معالجة الوصلات والمواسير', 'استعادة أمان التشغيل'],
      en: ['Leak Diagnostics', 'Joint & Tube Repair', 'Operational Safety'],
    },
  },
  {
    id: 'babbitt-bearings',
    index: '05',
    category: 'bearings',
    title: {
      ar: 'إعادة تأهيل وإصلاح كراسي التحميل',
      en: 'Babbitt Journal & Thrust Bearing Refurbishment',
    },
    technicalLabel: 'Babbitt Journal and Thrust Bearing',
    description: {
      ar: 'إعادة تأهيل وإصلاح كراسي التحميل المبطنة بمعدن البابت (Babbitt Journal and Thrust Bearing) للمعدات الدوارة الثقيلة، مع دقة عالية في التشغيل وضبط الخلوصات الهندسية.',
      en: 'Specialized rebabbitting, precision machining, and clearance verification for Babbitt journal and thrust bearings serving heavy rotating machinery.',
    },
    highlights: {
      ar: ['إعادة التبطين بمعدن البابت', 'كراسي المحاور والدفع', 'ضبط الخلوصات الدقيقة'],
      en: ['Rebabbitting & Machining', 'Journal & Thrust Pads', 'Clearance Control'],
    },
  },
  {
    id: 'submersible-pumps',
    index: '06',
    category: 'pumps',
    title: {
      ar: 'صيانة المضخات الغاطسة',
      en: 'Submersible Pump Maintenance',
    },
    technicalLabel: 'Dewatering · Drainage · Process Submersible Units',
    description: {
      ar: 'عمرة ميكانيكية وكهربائية مساعدة للمضخات الغاطسة تشمل استبدال موانع التسرب الزيتية والميكانيكية والكراسي وفحص كفاءة الضخ في ظروف العمل الشاقة.',
      en: 'Dedicated overhaul for submersible pumps including oil/mechanical seals, bearings, wear rings, and hydraulic assembly refurbishment.',
    },
    highlights: {
      ar: ['عزل وإحكام ضد التسرب', 'صيانة الكراسي والريش', 'جاهزية للعمل المستمر'],
      en: ['Seal Integrity', 'Bearing & Wear Ring Renewal', 'Continuous-Duty Readiness'],
    },
  },
  {
    id: 'vertical-horizontal-pumps',
    index: '07',
    category: 'pumps',
    title: {
      ar: 'صيانة المضخات الرأسية والأفقية',
      en: 'Vertical & Horizontal Pump Service',
    },
    technicalLabel: 'Vertical Turbine · Horizontal End-Suction & Split-Case',
    description: {
      ar: 'صيانة متكاملة للمضخات الرأسية والأفقية تشمل ضبط المحاذاة بين المحرك والطلمبة وتغيير الكبلنجات وكراسي التحميل وتأهيل الأجزاء الهيدروليكية.',
      en: 'Comprehensive servicing of vertical and horizontal pump configurations, covering shaft alignment, coupling renewal, bearing overhaul, and casing refurbishment.',
    },
    highlights: {
      ar: ['المضخات الرأسية (Vertical)', 'المضخات الأفقية (Horizontal)', 'ضبط المحاذاة والاهتزازات'],
      en: ['Vertical Pumps', 'Horizontal Pumps', 'Alignment & Balance'],
    },
  },
];

export const SUPPLY_CATEGORIES: SupplyCategory[] = [
  {
    id: 'industrial-consumables',
    index: '01',
    title: {
      ar: 'المستهلكات الصناعية',
      en: 'Industrial Consumables',
    },
    subtitle: {
      ar: 'مواد التشغيل والنظافة الميكانيكية والتزييت المعتمدة لفرق الصيانة والمصانع',
      en: 'Essential maintenance chemicals, abrasives, and lubricants for industrial operations',
    },
    items: [
      {
        name: { ar: 'مزيل الصدأ', en: 'Rust Removers & Penetrating Agents' },
        detail: {
          ar: 'تركيبات فعالة لفك المسامير والوصلات الصدئة وحماية الأسطح المعدنية.',
          en: 'High-penetration formulas for seized fasteners and metal surface protection.',
        },
      },
      {
        name: { ar: 'الصنفرة ومواد التجليخ', en: 'Abrasives & Sanding Materials' },
        detail: {
          ar: 'أقراص ولفائف وأوراق صنفرة بدرجات مختلفة لأعمال التحضير والتشطيب المعدني.',
          en: 'Sanding discs, rolls, and sheets across industrial grits for surface prep and finishing.',
        },
      },
      {
        name: { ar: 'الشحوم الصناعية', en: 'Industrial Greases' },
        detail: {
          ar: 'شحوم عالية التحمل للحرارة والضغط لكراسي التحميل والمعدات الدوارة.',
          en: 'Extreme-pressure and high-temperature greases for bearings and rotating equipment.',
        },
      },
      {
        name: { ar: 'الزيوت الصناعية', en: 'Industrial Oils' },
        detail: {
          ar: 'زيوت تزييت وهيدروليك وتروس تناسب متطلبات التشغيل الصناعي المستمر.',
          en: 'Lubricating, hydraulic, and gear oils engineered for continuous industrial duty.',
        },
      },
    ],
  },
  {
    id: 'spare-parts',
    index: '02',
    title: {
      ar: 'قطع الغيار الهندسية والميكانيكية',
      en: 'Engineering Spare Parts',
    },
    subtitle: {
      ar: 'توريد قطع الغيار الميكانيكية الدقيقة لدعم برامج الصيانة الوقائية والعلاجية',
      en: 'Sourcing reliable mechanical replacement parts for planned and urgent maintenance',
    },
    items: [
      {
        name: { ar: 'قطع غيار البلوف والصمامات', en: 'Valve Spare Parts' },
        detail: {
          ar: 'حشوات، جوانات، أعمدة، ومكونات إحكام للبلوف البوابية والفراشة والكرة.',
          en: 'Packing sets, gaskets, stems, and trim components for gate, butterfly, and ball valves.',
        },
      },
      {
        name: { ar: 'قطع غيار الطلمبات والمضخات', en: 'Pump & Rotating Parts' },
        detail: {
          ar: 'موانع تسرب ميكانيكية، حلقات تآكل، جلب، وكبلنجات للطلمبات والمضخات.',
          en: 'Mechanical seals, wear rings, sleeves, bearings, and flexible couplings.',
        },
      },
      {
        name: { ar: 'مستلزمات المبادلات والغلايات', en: 'Heat Exchanger & Boiler Supplies' },
        detail: {
          ar: 'مواسير، جوانات حرارية، ومسامير تثبيت عالية المقاومة لضغوط التشغيل.',
          en: 'Retubing pipes, high-temp gaskets, and pressure-rated fasteners.',
        },
      },
    ],
  },
];

export const UI_COPY = {
  nav: {
    activity: { ar: 'النشاط', en: 'Activity' },
    services: { ar: 'الخدمات', en: 'Services' },
    supplies: { ar: 'التوريدات', en: 'Supplies' },
    company: { ar: 'عن الشركة', en: 'Profile' },
    contact: { ar: 'تواصل معنا', en: 'Contact' },
    cta: { ar: 'اطلب عرض سعر', en: 'Request Quote' },
  },
  hero: {
    eyebrow: {
      ar: 'المقطم، القاهرة · خدمات هندسية وتوريدات صناعية',
      en: 'Mokattam, Cairo · Engineering Services & Industrial Supplies',
    },
    title: {
      ar: 'مراسي للخدمات الهندسية والتوريدات',
      en: 'Marasi Engineering Services & Supplies',
    },
    subtitle: {
      ar: 'حلول متكاملة لصيانة البلوف والطلمبات والمبادلات الحرارية والغلايات وإعادة تأهيل كراسي التحميل، إلى جانب توريد المستهلكات الصناعية وقطع الغيار بدقة والتزام.',
      en: 'Specialized maintenance for industrial valves, pumps, heat exchangers, boilers, and Babbitt bearings, paired with dependable supply of industrial consumables and spare parts.',
    },
    primaryCta: { ar: 'اطلب عرض سعر', en: 'Request a Quote' },
    secondaryCta: { ar: 'استكشف الأقسام', en: 'Explore Divisions' },
    switchLang: { ar: 'English', en: 'العربية' },
  },
  strip: {
    div1Label: { ar: 'القسم الأول', en: 'Division 01' },
    div1Value: { ar: 'الخدمات الهندسية والصيانة', en: 'Engineering & Maintenance' },
    div2Label: { ar: 'القسم الثاني', en: 'Division 02' },
    div2Value: { ar: 'التوريدات الصناعية وقطع الغيار', en: 'Supplies & Spare Parts' },
    addressLabel: { ar: 'العنوان', en: 'Headquarters' },
    taxLabel: { ar: 'رقم السجل الضريبي', en: 'Tax Registration No.' },
    taxPending: { ar: 'قيد التحديث', en: 'Pending Update' },
  },
  activity: {
    sectionKicker: { ar: 'نشاط الشركة', en: 'Company Activity' },
    title: {
      ar: 'شريك فني موثوق لاستمرارية تشغيل المعدات الصناعية',
      en: 'A dependable technical partner for continuous plant operation',
    },
    body1: {
      ar: 'تأسست شركة مراسي للخدمات الهندسية والتوريدات في المقطم بالقاهرة لتقديم دعم هندسي متكامل يجمع بين دقة التنفيذ الميداني وتوفير الاحتياجات الصناعية الأساسية في مكان واحد.',
      en: 'Founded in Mokattam, Cairo, Marasi Engineering Services & Supplies delivers integrated technical support combining precision mechanical maintenance with reliable industrial procurement.',
    },
    body2: {
      ar: 'نخدم المنشآت الصناعية ومحطات المرافق عبر قسمين متكاملين: قسم الخدمات الهندسية المتخصصة لصيانة المعدات الحرجة، وقسم التوريدات الصناعية لتوفير المستهلكات وقطع الغيار المطلوبة لضمان كفاءة التشغيل وتقليل فترات التوقف.',
      en: 'We support industrial facilities through two coordinated divisions: an Engineering & Maintenance division for critical rotating and static equipment, and an Industrial Supplies division delivering consumables and spare parts to minimize downtime.',
    },
    cardLabel: { ar: 'الهوية الرسمية للشركة', en: 'Official Company Identity' },
  },
  services: {
    title: {
      ar: '01. قسم الخدمات الهندسية والصيانة',
      en: '01. Engineering & Maintenance Division',
    },
    subtitle: {
      ar: 'أعمال صيانة وإعادة تأهيل متخصصة لمكونات الخطوط الإنتاجية، البلوف، الطلمبات، المبادلات الحرارية، الغلايات، وكراسي التحميل.',
      en: 'Precision overhaul and refurbishment covering industrial valves, pumps, heat exchangers, boilers, and Babbitt bearings.',
    },
    addToRfq: { ar: 'أضف لطلب عرض السعر', en: 'Add to Inquiry' },
    addedToRfq: { ar: 'تمت الإضافة للطلب', en: 'Added to Inquiry' },
    valvesCaption: {
      ar: 'صيانة البلوف البوابية والفراشة والكرة والطلمبات الأفقية متعددة المراحل',
      en: 'Gate, butterfly, and ball valves alongside multistage centrifugal pump overhaul',
    },
    bearingCaption: {
      ar: 'إعادة تأهيل كراسي التحميل Babbitt Journal & Thrust وتغيير مواسير المبادلات',
      en: 'Babbitt journal & thrust bearing refurbishment and heat exchanger retubing',
    },
  },
  supplies: {
    title: {
      ar: '02. قسم التوريدات الصناعية وقطع الغيار',
      en: '02. Industrial Supplies Division',
    },
    subtitle: {
      ar: 'نوفر مستهلكات الصيانة اليومية وقطع الغيار الميكانيكية الأساسية لدعم استمرارية التشغيل في المصانع والورش.',
      en: 'Dependable delivery of day-to-day maintenance consumables and mechanical spare parts for plants and workshops.',
    },
    requestSupply: { ar: 'اطلب توريد', en: 'Request Supply' },
    imageCaption: {
      ar: 'تنظيم وتوريد المستهلكات الصناعية: مزيل الصدأ، الصنفرة، الشحوم، الزيوت، وقطع الغيار',
      en: 'Structured supply of rust removers, abrasives, greases, oils, and mechanical spares',
    },
  },
  profile: {
    title: { ar: 'البيانات الرسمية للشركة', en: 'Corporate Registry & Details' },
    subtitle: {
      ar: 'المعلومات الأساسية والضريبية ومقر شركة مراسي للخدمات الهندسية والتوريدات.',
      en: 'Registered corporate profile, tax documentation slot, and headquarters location.',
    },
    companyNameLabel: { ar: 'الاسم التجاري', en: 'Company Name' },
    taxLabel: { ar: 'رقم السجل الضريبي', en: 'Tax Registration Number' },
    taxNote: {
      ar: 'يتم إدراج رقم السجل الضريبي الرسمي فور اعتماده في ملف بيانات الشركة.',
      en: 'Official tax registration number slot ready to be populated upon release.',
    },
    addressLabel: { ar: 'العنوان', en: 'Address' },
    divisionsLabel: { ar: 'الأقسام الرئيسية', en: 'Core Divisions' },
    divisionsValue: {
      ar: 'الخدمات الهندسية والصيانة · التوريدات الصناعية وقطع الغيار',
      en: 'Engineering & Maintenance · Industrial Supplies & Spare Parts',
    },
  },
  contact: {
    title: { ar: 'اطلب عرض سعر أو استشارة فنية', en: 'Request a Quote or Technical Inquiry' },
    subtitle: {
      ar: 'حدد الخدمات أو التوريدات المطلوبة وأدخل بيانات التواصل لتجهيز طلب عرض السعر مباشرة.',
      en: 'Select the required services or supplies and share your details to prepare your inquiry.',
    },
    selectedHeading: { ar: 'البنود المختارة في الطلب', en: 'Selected Scope Items' },
    selectedEmpty: {
      ar: 'يمكنك اختيار خدمات أو توريدات مباشرة من الأقسام بالأعلى، أو كتابة تفاصيل طلبك في النموذج.',
      en: 'Select items directly from Services or Supplies above, or describe your requirements below.',
    },
    fields: {
      name: { ar: 'الاسم الكامل / اسم الشركة', en: 'Full Name / Company Name' },
      namePlaceholder: { ar: 'مثال: شركة النصر للصناعات الهندسية', en: 'e.g. Nile Industrial Co.' },
      email: { ar: 'البريد الإلكتروني', en: 'Email Address' },
      phone: { ar: 'رقم الهاتف', en: 'Phone Number' },
      division: { ar: 'القسم المعني', en: 'Target Division' },
      divOptions: {
        both: { ar: 'خدمات وتوريدات معاً', en: 'Maintenance & Supplies' },
        services: { ar: 'قسم الخدمات الهندسية والصيانة', en: 'Engineering & Maintenance' },
        supplies: { ar: 'قسم التوريدات الصناعية وقطع الغيار', en: 'Industrial Supplies' },
      },
      notes: { ar: 'تفاصيل المعدة أو الكميات المطلوبة', en: 'Equipment Details or Quantities' },
      notesPlaceholder: {
        ar: 'اذكر نوع البلف أو الطلمبة، المقاسات، أو قائمة المستهلكات المطلوبة...',
        en: 'Specify valve/pump type, sizes, or list of consumables and spare parts...',
      },
    },
    submit: { ar: 'تجهيز طلب عرض السعر', en: 'Prepare Inquiry Summary' },
    successTitle: { ar: 'تم تجهيز طلب عرض السعر بنجاح', en: 'Your Inquiry Summary Is Ready' },
    successDesc: {
      ar: 'يمكنك نسخ ملخص الطلب لإرساله عبر البريد الإلكتروني أو تطبيقات المراسلة، أو طباعته وحفظه.',
      en: 'Copy this structured summary to send via email or messaging, or print it for your records.',
    },
    copyBtn: { ar: 'نسخ الملخص', en: 'Copy Summary' },
    copiedBtn: { ar: 'تم النسخ', en: 'Copied' },
    printBtn: { ar: 'طباعة الطلب', en: 'Print' },
    resetBtn: { ar: 'إعداد طلب جديد', en: 'New Inquiry' },
    errors: {
      name: { ar: 'يرجى إدخال الاسم أو اسم الشركة.', en: 'Please enter your name or company.' },
      email: { ar: 'يرجى إدخال بريد إلكتروني صحيح.', en: 'Please enter a valid email address.' },
      phone: { ar: 'يرجى إدخال رقم هاتف صحيح.', en: 'Please enter a valid phone number.' },
      notes: {
        ar: 'يرجى إضافة تفاصيل الطلب أو اختيار بند واحد على الأقل.',
        en: 'Please add request details or select at least one scope item.',
      },
    },
  },
  footer: {
    rights: {
      ar: 'جميع الحقوق محفوظة.',
      en: 'All rights reserved.',
    },
    tagline: {
      ar: 'المقطم، القاهرة، جمهورية مصر العربية',
      en: 'Mokattam, Cairo, Egypt',
    },
  },
} as const;
