import type { Article, CustomerVideo, Faq, Offer, Partner, SiteSettings, Slide, Testimonial } from '@/types';

const IMG = `${import.meta.env.BASE_URL}images`;
const L = (ar: string, en: string) => ({ ar, en });

export const slides: Slide[] = [
  {
    id: 1,
    title: L('جيتور داشينج', 'Jetour Dashing'),
    subtitle: L('تصميم جريء. حضور مختلف.', 'Bold design. A different presence.'),
    image: `${IMG}/cars/jetour-dashing-hero.webp`,
    cta: { label: L('استكشف السيارات', 'Explore cars'), href: '/cars' },
  },
];

/** The offer end date is computed from now so the countdown keeps working in the demo */
const inFuture = (days: number, hours: number, minutes: number) =>
  new Date(Date.now() + ((days * 24 + hours) * 60 + minutes) * 60_000).toISOString();

export const offers: Offer[] = [
  {
    id: 1,
    slug: 'ramadan-offer',
    title: L('عرض رمضان الاستثنائي', 'Exceptional Ramadan offer'),
    subtitle: L('تمويل بدون أرباح لأول 6 أشهر', 'Zero profit for the first 6 months'),
    description: L('عرض محدود على مجموعة مختارة من السيارات.', 'A limited offer on selected cars.'),
    tag: 'finance',
    image: `${IMG}/offers/ramadan-offer.webp`,
    endsAt: inFuture(4, 23, 40),
    badge: L('محدود', 'Limited'),
    isFeatured: true,
  },
  {
    id: 2,
    slug: 'jetour-dashing-finance',
    title: L('جيتور داشينج', 'Jetour Dashing'),
    subtitle: L('استكشف خيارات التمويل المناسبة لهذا الطراز.', 'Explore the finance options for this model.'),
    description: L('', ''),
    tag: 'finance',
    image: `${IMG}/cars/jetour-dashing-hero.webp`,
    imageFit: 'cover',
    carSlug: 'jetour-dashing',
  },
  {
    id: 3,
    slug: 'mercedes-s500-offer',
    title: L('مرسيدس بنز S 500', 'Mercedes-Benz S 500'),
    subtitle: L('اكتشف تجهيزات الطراز وخيارات التملّك.', 'Discover the trim and ownership options.'),
    description: L('', ''),
    tag: 'model',
    image: `${IMG}/cars/mercedes-s500-front.webp`,
    carSlug: 'mercedes-benz-s-500-4matic',
  },
  {
    id: 4,
    slug: 'bmw-x7-cash',
    title: L('بي إم دبليو X7', 'BMW X7'),
    subtitle: L('تعرّف على خيارات الشراء لهذا الطراز.', 'Learn about purchase options for this model.'),
    description: L('', ''),
    tag: 'cash',
    image: `${IMG}/cars/bmw-x7.webp`,
    carSlug: 'bmw-x7-xdrive40i',
  },
];

export const articles: Article[] = [
  {
    id: 1,
    slug: 'future-of-evs-in-saudi-arabia',
    title: L('مستقبل السيارات الكهربائية في المملكة العربية السعودية', 'The future of electric cars in Saudi Arabia'),
    excerpt: L(
      'مع تسارع وتيرة التحول نحو الطاقة الكهربائية، كيف يتشكّل مستقبل السيارات الكهربائية في السوق السعودي؟',
      'As the shift to electric power accelerates, how is the future of EVs taking shape in the Saudi market?',
    ),
    category: L('اتجاهات', 'Trends'),
    tags: ['popular', 'new'],
    image: `${IMG}/blog/ev-future.webp`,
    publishedAt: '2024-01-05',
    readMinutes: 6,
    isFeatured: true,
    sections: [
      {
        number: '01',
        title: L('تحوّل يتسارع', 'An accelerating shift'),
        paragraphs: [
          L(
            'تستهدف المملكة أن تشكّل السيارات الكهربائية نسبة كبيرة من السيارات في العاصمة بحلول 2030، مع توسع ملحوظ في شبكات الشحن.',
            'The Kingdom aims for EVs to make up a large share of cars in the capital by 2030, with a notable expansion of charging networks.',
          ),
        ],
      },
      {
        number: '02',
        title: L('ماذا يعني ذلك للمشتري؟', 'What it means for buyers'),
        paragraphs: [
          L(
            'تكاليف تشغيل أقل، وصيانة أبسط، وخيارات تمويل تزداد تنوعًا مع دخول طرازات جديدة إلى السوق.',
            'Lower running costs, simpler maintenance and increasingly diverse finance options as new models enter the market.',
          ),
        ],
      },
    ],
  },
  {
    id: 2,
    slug: 'choose-car-for-daily-use',
    title: L('كيف تختار سيارة تناسب استخدامك اليومي؟', 'How to choose a car for your daily use?'),
    excerpt: L('خطوات عملية لاختيار السيارة الأنسب لنمط حياتك.', 'Practical steps to pick the car that fits your lifestyle.'),
    category: L('اختيار السيارة', 'Choosing a car'),
    tags: ['popular'],
    image: `${IMG}/blog/choose-car.webp`,
    publishedAt: '2024-01-12',
    readMinutes: 5,
    sections: [
      {
        number: '01',
        title: L('حدّد احتياجك', 'Define your needs'),
        paragraphs: [
          L('عدد الركاب، طبيعة الطرق، والمسافات اليومية تحدد الفئة المناسبة لك.', 'Passengers, road types and daily distances decide the right category.'),
        ],
      },
      {
        number: '02',
        title: L('ضع ميزانية واقعية', 'Set a realistic budget'),
        paragraphs: [
          L('احسب القسط الشهري بحيث لا يتجاوز ثلث راتبك مع بقية الالتزامات.', 'Keep the monthly installment within a third of your salary including other obligations.'),
        ],
      },
    ],
  },
  {
    id: 3,
    slug: 'used-car-inspection',
    title: L('ماذا تفحص قبل شراء سيارة مستعملة؟', 'What to inspect before buying a used car?'),
    excerpt: L('قائمة فحص مختصرة تحميك من المفاجآت.', 'A short checklist that protects you from surprises.'),
    category: L('دليل الشراء', 'Buying guide'),
    tags: ['exclusive'],
    image: `${IMG}/blog/used-car-check.webp`,
    publishedAt: '2024-01-20',
    readMinutes: 7,
    sections: [
      {
        number: '01',
        title: L('السجل والوثائق', 'History & documents'),
        paragraphs: [L('راجع سجل الصيانة وتقرير الحوادث قبل أي خطوة.', 'Review the service history and accident report first.')],
      },
      {
        number: '02',
        title: L('الفحص الفني', 'Technical inspection'),
        paragraphs: [L('افحص المحرك وناقل الحركة والهيكل لدى مركز معتمد.', 'Have the engine, gearbox and body checked at an accredited center.')],
      },
    ],
  },
  {
    id: 4,
    slug: 'prepare-car-for-summer',
    title: L('كيف تجهّز سيارتك للصيف؟', 'How to prepare your car for summer?'),
    excerpt: L('نصائح للحفاظ على سيارتك في درجات الحرارة المرتفعة.', 'Tips to protect your car in high temperatures.'),
    category: L('عناية بالسيارة', 'Car care'),
    tags: ['limited'],
    image: `${IMG}/blog/summer-care.webp`,
    publishedAt: '2024-02-02',
    readMinutes: 4,
    sections: [
      {
        number: '01',
        title: L('التكييف والتبريد', 'A/C and cooling'),
        paragraphs: [L('افحص غاز التكييف وسائل التبريد قبل بداية الصيف.', 'Check A/C gas and coolant before summer starts.')],
      },
      {
        number: '02',
        title: L('الإطارات والبطارية', 'Tires & battery'),
        paragraphs: [L('الحرارة ترفع ضغط الإطارات وتُجهد البطارية، فراجعهما دوريًا.', 'Heat raises tire pressure and strains the battery, so check them regularly.')],
      },
    ],
  },
  {
    id: 5,
    slug: 'car-finance-guide-saudi',
    title: L('دليلك لتمويل السيارات في السعودية', 'Your guide to car finance in Saudi Arabia'),
    excerpt: L(
      'تعرّف على أنواع التمويل، وأهم الشروط، والتكاليف التي تدخل في قرارك.',
      'Learn the types of finance, key requirements and the costs that affect your decision.',
    ),
    category: L('دليل التمويل', 'Finance guide'),
    tags: ['popular', 'exclusive'],
    image: `${IMG}/cars/jetour-g700-studio.webp`,
    publishedAt: '2024-01-05',
    readMinutes: 6,
    sections: [
      {
        number: '٠١',
        title: L('أنواع تمويل السيارات في السعودية', 'Types of car finance in Saudi Arabia'),
        items: [
          { title: L('التمويل البنكي التقليدي', 'Conventional bank finance'), subtitle: L('نسب تبدأ من ٣٫٩٪ سنوياً', 'Rates from 3.9% annually') },
          { title: L('التمويل الإسلامي (المرابحة)', 'Islamic finance (Murabaha)'), subtitle: L('الأكثر شيوعاً والمتوافق مع الشريعة', 'The most common, Sharia-compliant option') },
          { title: L('تمويل الوكالة', 'Dealer finance'), subtitle: L('أسرع ولكن أحياناً بنسب أعلى', 'Faster, but sometimes at higher rates') },
        ],
      },
      {
        number: '٠٢',
        title: L('أهم الشروط للحصول على تمويل سيارة', 'Key requirements for car finance'),
        paragraphs: [
          L(
            'يشترط معظم البنوك السعودية راتباً لا يقل عن ٤٠٠٠ ريال، وأن لا يتجاوز قسط السيارة ٣٣٪ من الراتب الشهري الصافي. كما أن السجل الائتماني الجيد يمنحك قدرة تفاوضية أعلى على الفائدة.',
            'Most Saudi banks require a salary of at least SAR 4,000, and the installment must not exceed 33% of net monthly salary. A good credit record gives you more room to negotiate the rate.',
          ),
          L(
            'يجب أن يكون لديك تاريخ ائتماني نظيف، حيث قد تؤثر الديون السابقة على قدرتك على الحصول على التمويل.',
            'You need a clean credit history, as previous debts may affect your ability to get financed.',
          ),
          L('يمكن أن تتطلب بعض البنوك كفيلًا أو ضمانات إضافية للموافقة على الطلب.', 'Some banks may require a guarantor or additional collateral to approve the request.'),
        ],
      },
      {
        number: '٠٣',
        title: L('مدة التمويل ونوع السيارة', 'Finance term and car type'),
        paragraphs: [
          L('تختلف مدة التمويل من بنك إلى آخر، حيث تتراوح عادة بين 12 إلى 60 شهرًا.', 'The finance term varies by bank, usually ranging from 12 to 60 months.'),
          L(
            'يجب أن يتوافق نوع السيارة مع سياسات التمويل الخاصة بالبنك، حيث لا تقبل بعض البنوك سيارات معينة.',
            "The car type must comply with the bank's finance policies, as some banks don't accept certain cars.",
          ),
        ],
      },
      {
        number: '٠٤',
        title: L('التأمين والتكاليف الإضافية', 'Insurance and extra costs'),
        paragraphs: [
          L('قد تتطلب بعض المؤسسات المالية تأمين السيارة كمطلب أساسي قبل منح التمويل.', 'Some lenders require car insurance as a prerequisite before granting finance.'),
          L(
            'التكاليف الإضافية مثل رسوم التسجيل والضرائب ينبغي وضعها في الاعتبار عند حساب ميزانية الشراء.',
            'Extra costs such as registration fees and taxes should be factored into your purchase budget.',
          ),
        ],
      },
    ],
    note: {
      title: L('قبل اتخاذ القرار', 'Before you decide'),
      body: L(
        'الأرقام والشروط هنا واردة في المقال بتاريخ نشره، وليست عرض تمويل. راجع جهة التمويل لمعرفة الشروط الحالية.',
        'Figures and terms are as of the publishing date and are not a finance offer. Check with the lender for current terms.',
      ),
    },
  },
];

export const faqs: Faq[] = [
  {
    id: 1,
    question: L('ما هي شروط التمويل لدى العربية الموثوقة؟', 'What are the finance requirements at Al Araba Al Mawthouqa?'),
    answer: L(
      'للاطلاع على الشروط المناسبة لحالتك، تواصل مع فريق التمويل واذكر السيارة المطلوبة. تقديم الاستفسار لا يعني الموافقة على التمويل.',
      'To learn the requirements for your case, contact the finance team and mention the car you want. An inquiry does not mean finance approval.',
    ),
  },
  {
    id: 2,
    question: L('كم تستغرق عملية الموافقة على التمويل؟', 'How long does finance approval take?'),
    answer: L('تختلف المدة حسب جهة التمويل واكتمال المستندات، وغالبًا ما تكون خلال أيام عمل قليلة.', 'It depends on the lender and document completeness, usually within a few working days.'),
  },
  {
    id: 3,
    question: L('هل يمكن التمويل بدون دفعة أولى؟', 'Can I finance without a down payment?'),
    answer: L('تتيح بعض جهات التمويل ذلك وفق شروط محددة، ويوضح لك الفريق الخيارات المتاحة.', 'Some lenders allow it under specific terms; our team will explain the available options.'),
  },
  {
    id: 4,
    question: L('ما هي أقصى مدة للتمويل؟', 'What is the maximum finance term?'),
    answer: L('تصل مدة التمويل عادة إلى 60 شهرًا، وقد تمتد لدى بعض الجهات إلى 84 شهرًا.', 'Terms usually go up to 60 months, and some lenders extend to 84 months.'),
  },
  {
    id: 5,
    question: L('هل يمكنني طلب سيارة غير متوفرة في المعرض؟', "Can I request a car that isn't in the showroom?"),
    answer: L('نعم، يمكنك تقديم طلب مخصص بالسيارة التي تبحث عنها وسيتواصل معك فريقنا.', 'Yes, submit a custom request for the car you want and our team will contact you.'),
  },
];

export const testimonials: Testimonial[] = [
  {
    id: 1,
    quote: L(
      '"من أفضل تجارب الشراء في حياتي. السعر كان تنافسياً والتمويل مرن. شكراً لفريق زاد كابيتال على الاهتمام والمتابعة المستمرة."',
      '"One of the best buying experiences of my life. Competitive price and flexible finance. Thanks to the team for the constant follow-up."',
    ),
    name: L('عبدالرحمن الدوسري', 'Abdulrahman Al-Dosari'),
    role: L('مهندس · الدمام', 'Engineer · Dammam'),
  },
  {
    id: 2,
    quote: L(
      '"خدمة راقية ومتميزة. أنصح كل من يريد تمويل سيارته بالتواصل مع زاد كابيتال — الشفافية والاحترافية في كل تفصيلة."',
      '"Refined, outstanding service. I recommend them to anyone financing a car — transparency and professionalism in every detail."',
    ),
    name: L('سارة الشمري', 'Sarah Al-Shammari'),
    role: L('طبيبة · جدة', 'Doctor · Jeddah'),
  },
];

export const customerVideos: CustomerVideo[] = [
  { id: 1, poster: `${IMG}/about/customer-video-1.webp`, title: L('الفيديو 01', 'Video 01') },
  { id: 2, poster: '', title: L('الفيديو 02', 'Video 02') },
];

export const partners: Partner[] = [
  { id: 1, name: 'Abdul Latif Jameel', logo: `${IMG}/partners/partner-1.webp` },
  { id: 2, name: 'Al Rajhi Bank', logo: `${IMG}/partners/partner-2.webp` },
  { id: 3, name: 'Bank Albilad', logo: `${IMG}/partners/partner-3.webp` },
  { id: 4, name: 'Alinma Bank', logo: `${IMG}/partners/partner-4.webp` },
  { id: 5, name: 'BSF', logo: `${IMG}/partners/partner-5.webp` },
];

export const settings: SiteSettings = {
  phone: '+966 55 000 0000',
  email: 'info@test.sa',
  whatsapp: '966550000000',
  address: L('طريق الملك فهد، العليا', 'King Fahd Road, Al Olaya'),
  addressLine: L('الرياض، المملكة العربية السعودية', 'Riyadh, Saudi Arabia'),
  mapUrl: 'https://maps.google.com/?q=King+Fahd+Road+Olaya+Riyadh',
  hours: [
    { days: L('الأحد - الخميس', 'Sun - Thu'), time: L('9:00 ص - 9:00 م', '9:00 AM - 9:00 PM') },
    { days: L('الجمعة', 'Friday'), time: L('4:00 م - 9:00 م', '4:00 PM - 9:00 PM') },
    { days: L('السبت', 'Saturday'), time: L('10:00 ص - 8:00 م', '10:00 AM - 8:00 PM') },
  ],
};
