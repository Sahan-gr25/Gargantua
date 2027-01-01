export const site = {
  name: "Gargantua Software Solutions",
  shortName: "Gargantua",
  slogan: "Engineering the Future of Finance.",
  industry: "Financial Technology (FinTech)",
  positioning: "Specialized Financial Software & Technology Company",
  email: "gargantualka@gmail.com",
  phone: "0773113931",
  location: "Colombo, Sri Lanka — working worldwide",
  linkedin: "https://www.linkedin.com/company/gargantua-software-solutions/",
  facebook: "https://www.facebook.com/profile.php?id=61597928806934",
  whatsapp: "https://wa.me/94773113931",
};

export const navLinks = [
  { href: "#services", label: "Services" },
  { href: "#products", label: "Products" },
  { href: "#about", label: "About" },
  { href: "#team", label: "Team" },
  { href: "#contact", label: "Contact" },
];

export const heroHighlights = [
  { value: "FinTech", label: "Specialized focus" },
  { value: "BOOKKEEPER", label: "Flagship product" },
  { value: "Accounting & ERP", label: "Core financial systems" },
];

export const marqueeItems = [
  "Accounting Software",
  "BOOKKEEPER",
  "Financial Management",
  "Cloud Accounting",
  "Financial Automation",
  "ERP Solutions",
  "General Ledger",
  "Financial Reporting",
  "Cash Flow Management",
  "FinTech APIs",
  "SME Financial Systems",
  "Enterprise Finance",
];

export type Pillar = {
  number: string;
  title: string;
  subtitle: string;
  description: string;
};

export const aboutSummary =
  "Gargantua Software Solutions is a specialized Financial Technology company dedicated to developing innovative, reliable, and intelligent financial software solutions. Our primary focus is accounting software, financial management systems, business financial automation, and scalable financial technology products.";

export const pillars: Pillar[] = [
  {
    number: "01",
    title: "Event Horizon",
    subtitle: "Precision & Accuracy",
    description:
      "We prioritize financial accuracy, dependable architecture, and secure software engineering — building accounting and financial systems businesses can trust.",
  },
  {
    number: "02",
    title: "Accretion Disk",
    subtitle: "Financial Automation",
    description:
      "We replace complex, manual financial workflows with intelligent accounting software, cloud platforms, and scalable automation designed for everyday efficiency.",
  },
  {
    number: "03",
    title: "Gravitational Lens",
    subtitle: "Financial Clarity",
    description:
      "We empower businesses, accountants, accounting firms, and financial professionals through technology that simplifies financial operations and supports better decision-making.",
  },
];

export const visionMissionPurpose = {
  vision: {
    label: "Our Vision",
    statement:
      "To become a globally recognized FinTech company, empowering businesses and financial professionals through innovative, reliable, and intelligent financial technology solutions.",
  },
  mission: {
    label: "Our Mission",
    statement:
      "To simplify and modernize financial management through powerful accounting software, intelligent financial systems, and innovative technology that help businesses manage their finances with accuracy, confidence, and efficiency.",
  },
  purpose: {
    label: "Our Purpose",
    lead: "To transform the way businesses and financial professionals manage, understand, and control their finances through technology.",
    body: "We aim to replace complex, outdated financial processes with modern, reliable, and intelligent software solutions that make financial management simpler, smarter, and more accessible.",
  },
};

export type CoreValue = {
  number: string;
  title: string;
  description: string;
};

export const coreValues: CoreValue[] = [
  {
    number: "01",
    title: "Innovation",
    description:
      "Continuously exploring better ways to solve financial and technological challenges.",
  },
  {
    number: "02",
    title: "Accuracy",
    description:
      "Prioritizing precision and dependable financial information.",
  },
  {
    number: "03",
    title: "Reliability",
    description:
      "Building technology designed for consistent and dependable operation.",
  },
  {
    number: "04",
    title: "Integrity",
    description:
      "Maintaining honesty, transparency, and responsibility in our work.",
  },
  {
    number: "05",
    title: "Simplicity",
    description:
      "Making complex financial processes easier to understand and manage.",
  },
  {
    number: "06",
    title: "Security",
    description:
      "Treating financial data protection and secure software development as priorities.",
  },
  {
    number: "07",
    title: "Continuous Improvement",
    description:
      "Continuously improving our technology, processes, and solutions.",
  },
  {
    number: "08",
    title: "Customer Success",
    description:
      "Developing solutions that support the needs and long-term success of our customers.",
  },
];

export type TargetAudienceItem = {
  title: string;
  description: string;
};

export const targetAudiences: TargetAudienceItem[] = [
  {
    title: "Chartered Accountants",
    description:
      "Structured accounting tools and accurate financial reporting built around professional accounting standards.",
  },
  {
    title: "Professional Accountants & Bookkeepers",
    description:
      "Streamlined ledger workflows, reconciliation support, and reduced manual bookkeeping overhead.",
  },
  {
    title: "Accounting Firms",
    description:
      "Collaborative, cloud-ready financial systems designed for multi-client operational efficiency.",
  },
  {
    title: "Small & Medium Enterprises (SMEs)",
    description:
      "Accessible, practical financial management software that brings clarity to daily cash flow and accounts.",
  },
  {
    title: "Growing Businesses",
    description:
      "Scalable financial systems and automation that adapt smoothly as transaction volumes expand.",
  },
  {
    title: "Corporate Organizations",
    description:
      "Integrated ERP and enterprise financial architectures connecting finance across departments.",
  },
  {
    title: "Financial Professionals",
    description:
      "Clear analytical visibility and reliable financial data to support confident strategic decisions.",
  },
];

export type ServiceIcon =
  | "web"
  | "mobile"
  | "ai"
  | "cloud"
  | "design"
  | "custom";

export type Service = {
  icon: ServiceIcon;
  title: string;
  description: string;
  tags: string[];
};

export const services: Service[] = [
  {
    icon: "web",
    title: "Accounting Software Development",
    description:
      "Build bookkeeping tools for recording transactions, managing ledgers, and preparing financial statements.",
    tags: ["Bookkeeping", "General Ledger", "Financial Accuracy"],
  },
  {
    icon: "design",
    title: "Financial Management Systems",
    description:
      "Bring cash flow, receivables, and payables into one system so your team can track daily finances.",
    tags: ["Cash Flow", "Receivables & Payables", "Control"],
  },
  {
    icon: "cloud",
    title: "Cloud-Based Accounting Solutions",
    description:
      "Give teams access to accounting tools and shared financial information through cloud platforms.",
    tags: ["Cloud Platforms", "Collaboration", "Accessibility"],
  },
  {
    icon: "ai",
    title: "Business Financial Automation",
    description:
      "Reduce repetitive work in financial processes such as reconciliation and recurring workflows.",
    tags: ["Workflow Automation", "Reconciliation", "Efficiency"],
  },
  {
    icon: "custom",
    title: "ERP & Financial Management Solutions",
    description:
      "Connect finance with wider business operations through integrated ERP systems.",
    tags: ["ERP Systems", "Operations", "Enterprise Finance"],
  },
  {
    icon: "ai",
    title: "Financial Reporting & Analytics",
    description:
      "Turn financial data into reports and analysis that help your team understand performance.",
    tags: ["Financial Statements", "Analytics", "Decision Support"],
  },
  {
    icon: "web",
    title: "Custom FinTech Software Development",
    description:
      "Develop financial applications around the workflows and requirements of your business.",
    tags: ["FinTech", "Tailored Systems", "Scalability"],
  },
  {
    icon: "custom",
    title: "Software Integration & API Development",
    description:
      "Connect financial software with other business platforms and keep information in sync.",
    tags: ["APIs", "System Integration", "Data Sync"],
  },
  {
    icon: "cloud",
    title: "Database & Financial System Architecture",
    description:
      "Plan the databases and system structure that support your financial applications as they grow.",
    tags: ["Data Integrity", "Architecture", "Security"],
  },
  {
    icon: "mobile",
    title: "Software Maintenance & Technical Support",
    description:
      "Keep existing financial software running through maintenance, troubleshooting, and improvements.",
    tags: ["Support", "Optimization", "Continuous Improvement"],
  },
];

export const businessAreas: string[] = [
  "Accounting & Bookkeeping Systems",
  "Financial Management Software",
  "General Ledger & Financial Reporting",
  "Cash Flow & Banking Management",
  "Accounts Receivable & Payable",
  "Business Management & ERP Systems",
  "Financial Automation",
  "Cloud-Based Financial Platforms",
  "SME Financial Technology Solutions",
  "Enterprise Financial Systems",
];

export const flagshipProduct = {
  eyebrow: "Our Flagship Product",
  name: "BOOKKEEPER",
  headlineTop: "Modernizing Accounting.",
  headlineAccent: "Empowering Financial Professionals.",
  description:
    "BOOKKEEPER is our flagship financial technology product, designed to modernize accounting and financial management for businesses and accounting professionals.",
  objective:
    "Our long-term objective is to develop a comprehensive financial technology ecosystem through innovative, scalable, and reliable software products.",
  focusTags: [
    "Accounting Software",
    "Financial Management",
    "Cloud-Ready Architecture",
    "Built for Financial Professionals",
  ],
};

export type CapabilityShowcase = {
  variant: "nova" | "orbit" | "pulsar";
  index: string;
  category: string;
  title: string;
  description: string;
  tags: string[];
  badgeTitle: string;
  badgeSub: string;
};

export const capabilityShowcases: CapabilityShowcase[] = [
  {
    variant: "nova",
    index: "01",
    category: "FinTech Capability",
    title: "Intelligent Accounting",
    description:
      "Structured accounting software, general ledger engines, and bookkeeping workflows built to bring accuracy, clarity, and dependability to daily financial operations.",
    tags: ["Accounting Software", "General Ledger", "Bookkeeping"],
    badgeTitle: "Core Focus",
    badgeSub: "Precision accounting",
  },
  {
    variant: "orbit",
    index: "02",
    category: "FinTech Capability",
    title: "Connected Financial Systems",
    description:
      "Cloud-based financial platforms, ERP integrations, and reliable APIs uniting cash flow, banking management, receivables, payables, and business operations.",
    tags: ["Cloud Platforms", "ERP Systems", "FinTech APIs"],
    badgeTitle: "Ecosystem",
    badgeSub: "Connected operations",
  },
  {
    variant: "pulsar",
    index: "03",
    category: "FinTech Capability",
    title: "Financial Automation & Analytics",
    description:
      "Automated financial workflows and clear reporting systems engineered to reduce manual workloads and empower confident financial decision-making.",
    tags: ["Financial Automation", "Reporting", "Analytics"],
    badgeTitle: "Intelligence",
    badgeSub: "Automated clarity",
  },
];

export type ProcessStep = {
  number: string;
  title: string;
  description: string;
};

export const processSteps: ProcessStep[] = [
  {
    number: "01",
    title: "Financial Requirements Analysis",
    description:
      "We study accounting workflows, financial controls, and operational constraints to define clear, accurate system requirements.",
  },
  {
    number: "02",
    title: "Solution Architecture",
    description:
      "We design scalable database models, secure system boundaries, and reliable financial architectures tailored for long-term stability.",
  },
  {
    number: "03",
    title: "Software Development",
    description:
      "Our engineering team builds clean, maintainable accounting and financial technology software with a focus on usability and performance.",
  },
  {
    number: "04",
    title: "Testing & Financial Validation",
    description:
      "Every calculation, ledger workflow, and integration undergoes rigorous technical testing and financial accuracy validation.",
  },
  {
    number: "05",
    title: "Deployment & Continuous Improvement",
    description:
      "We support smooth deployment, ongoing technical maintenance, optimization, and continuous product evolution.",
  },
];

export type StackGroup = {
  label: string;
  items: string[];
};

export const stackGroups: StackGroup[] = [
  {
    label: "Frontend",
    items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Three.js"],
  },
  {
    label: "Backend",
    items: ["Node.js", "NestJS", "Python", "Go", "PostgreSQL"],
  },
  {
    label: "Mobile",
    items: ["React Native", "Flutter", "Swift", "Kotlin"],
  },
  {
    label: "Cloud & DevOps",
    items: ["AWS", "Vercel", "Docker", "Kubernetes", "Terraform"],
  },
  {
    label: "AI & Data",
    items: ["OpenAI", "PyTorch", "LangChain", "Pinecone", "Kafka"],
  },
];

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
};

/* Kept empty until verified client testimonials are supplied; Testimonials component remains reusable. */
export const testimonials: Testimonial[] = [];

export const projectTypes = [
  "BOOKKEEPER Inquiry",
  "Accounting Software Development",
  "Financial Management Systems",
  "Cloud-Based Accounting Solutions",
  "Business Financial Automation",
  "ERP & Financial Management Solutions",
  "Financial Reporting & Analytics",
  "Custom FinTech Software Development",
  "Software Integration & API Development",
  "Database & Financial System Architecture",
  "Software Maintenance & Technical Support",
  "Other service",
  "Not sure yet",
];

export const budgets = [
  "Under $5k",
  "$5k – $15k",
  "$15k – $50k",
  "$50k+",
  "Not sure yet",
];
