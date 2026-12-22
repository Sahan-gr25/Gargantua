export const site = {
  name: "Gargantua Software Solutions",
  shortName: "Gargantua",
  tagline: "Software with gravitational pull.",
  email: "hello@gargantua.dev",
  phone: "+94 77 123 4567",
  location: "Colombo, Sri Lanka — working worldwide",
  github: "https://github.com/Sahan-gr25",
};

export const navLinks = [
  { href: "#about", label: "About" },
  { href: "#lab", label: "Lab" },
  { href: "#services", label: "Services" },
  { href: "#work", label: "Work" },
  { href: "#process", label: "Process" },
  { href: "#contact", label: "Contact" },
];

export const heroStats = [
  { value: "120+", label: "Products shipped" },
  { value: "45+", label: "Clients worldwide" },
  { value: "99.9%", label: "Uptime at scale" },
];

export const marqueeItems = [
  "Next.js",
  "React",
  "Three.js",
  "TypeScript",
  "Node.js",
  "Python",
  "React Native",
  "Flutter",
  "AWS",
  "Docker",
  "PostgreSQL",
  "WebGL",
  "GraphQL",
  "Kubernetes",
];

export type Pillar = {
  number: string;
  title: string;
  subtitle: string;
  description: string;
};

export const pillars: Pillar[] = [
  {
    number: "01",
    title: "Event Horizon",
    subtitle: "Precision",
    description:
      "We sweat the details others skip — architecture, performance budgets, accessibility and security — before a single line ships.",
  },
  {
    number: "02",
    title: "Accretion Disk",
    subtitle: "Momentum",
    description:
      "Small senior squads, weekly demos and transparent roadmaps keep your product moving from idea to orbit, fast.",
  },
  {
    number: "03",
    title: "Gravitational Lens",
    subtitle: "Perspective",
    description:
      "Strategy, design and engineering under one roof, so every decision is made with the whole product in view.",
  },
];

export const stats = [
  { value: "120+", label: "Projects launched" },
  { value: "45+", label: "Happy clients" },
  { value: "12", label: "Countries served" },
  { value: "8+", label: "Years in orbit" },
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
    title: "Web Development",
    description:
      "Lightning-fast, scalable web platforms and SaaS products built with Next.js, React and TypeScript.",
    tags: ["Next.js", "React", "Node.js"],
  },
  {
    icon: "mobile",
    title: "Mobile Applications",
    description:
      "Native-quality iOS and Android apps from a single codebase, engineered for buttery-smooth performance.",
    tags: ["React Native", "Flutter", "Swift"],
  },
  {
    icon: "ai",
    title: "AI & Machine Learning",
    description:
      "LLM-powered assistants, computer vision, recommendation engines and pipelines that turn data into decisions.",
    tags: ["Python", "PyTorch", "LLMs"],
  },
  {
    icon: "cloud",
    title: "Cloud & DevOps",
    description:
      "Resilient cloud architecture, CI/CD pipelines and observability that keep your product online at any scale.",
    tags: ["AWS", "Docker", "Kubernetes"],
  },
  {
    icon: "design",
    title: "UI/UX & 3D Experiences",
    description:
      "Interfaces people love and immersive WebGL worlds that make your brand impossible to forget.",
    tags: ["Figma", "Three.js", "WebGL"],
  },
  {
    icon: "custom",
    title: "Custom Software & Consulting",
    description:
      "Bespoke internal tools, integrations and technical audits tailored to how your business actually works.",
    tags: ["APIs", "Automation", "Audits"],
  },
];

export type Project = {
  variant: "nova" | "orbit" | "pulsar";
  index: string;
  title: string;
  description: string;
  tags: string[];
  metric: string;
  metricLabel: string;
};

export const projects: Project[] = [
  {
    variant: "nova",
    index: "01",
    title: "Nebula Analytics",
    description:
      "A real-time SaaS analytics platform processing two billion events a day with sub-second dashboards.",
    tags: ["Next.js", "ClickHouse", "WebGL"],
    metric: "3.2×",
    metricLabel: "faster insights",
  },
  {
    variant: "orbit",
    index: "02",
    title: "Orbit Commerce",
    description:
      "A headless commerce storefront serving fourteen markets with 99.99% uptime through peak season.",
    tags: ["React", "Node.js", "AWS"],
    metric: "+42%",
    metricLabel: "conversion lift",
  },
  {
    variant: "pulsar",
    index: "03",
    title: "Pulsar AI",
    description:
      "An AI support copilot that understands product docs and resolves tickets autonomously around the clock.",
    tags: ["Python", "LLMs", "RAG"],
    metric: "68%",
    metricLabel: "tickets auto-resolved",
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
    title: "Discovery & Strategy",
    description:
      "We map your goals, users and constraints into a clear, prioritised technical roadmap.",
  },
  {
    number: "02",
    title: "Design & Prototype",
    description:
      "Wireframes, design systems and clickable prototypes validated with real users.",
  },
  {
    number: "03",
    title: "Build & Iterate",
    description:
      "Senior engineers ship in two-week orbits with live demos and transparent progress.",
  },
  {
    number: "04",
    title: "Launch & Scale",
    description:
      "We deploy, monitor and continuously improve — staying with you long after liftoff.",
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

export const testimonials: Testimonial[] = [
  {
    quote:
      "Gargantua rebuilt our platform in twelve weeks. It is faster, cleaner, and our conversion rate jumped 42%. They operate like a founding team.",
    name: "Anushka Perera",
    role: "COO, Orbit Commerce",
    initials: "AP",
  },
  {
    quote:
      "The only studio we have worked with that talks in outcomes, not hours. Their 3D product configurator became our best sales tool.",
    name: "Daniel Reyes",
    role: "Head of Product, Nebula Analytics",
    initials: "DR",
  },
  {
    quote:
      "From the first workshop to launch day everything felt effortless. Thoughtful engineers, honest timelines, zero drama. 10/10 — would orbit again.",
    name: "Sarah Chen",
    role: "Founder, Pulsar AI",
    initials: "SC",
  },
];

export const projectTypes = [
  "Web application",
  "Mobile app",
  "AI / Machine learning",
  "Cloud & DevOps",
  "3D / WebGL experience",
  "Something else",
];

export const budgets = [
  "Under $5k",
  "$5k – $15k",
  "$15k – $50k",
  "$50k+",
  "Not sure yet",
];
