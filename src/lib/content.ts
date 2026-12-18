/**
 * Copy & data for the Tezy landing page.
 * Sources: Tezy company profile (2025), website brief and techiteazy.id.
 */

export const LAB = (name: string, state: string) => `/lab/${name}/${state}.webp`;

export const NAV_LINKS = [
  { label: "Work", href: "#work" },
  { label: "Services", href: "#services" },
  { label: "Process", href: "#process" },
  { label: "Contact", href: "#contact" },
] as const;

/** Frame ranges in the hero Lottie: each starts and ends on the smile frame. */
export const MOOD_SEGMENTS = {
  blink: [70, 145],
  wink: [186, 291],
  love: [332, 437],
  laugh: [478, 583],
  wow: [624, 729],
} as const;

export type MoodKey = keyof typeof MOOD_SEGMENTS;

export interface Project {
  number: string;
  name: string;
  service: string;
  category: string;
  image: string;
  /** Card background behind the mockup */
  tint: string;
  /** Text colour that reads on the tint */
  ink: "light" | "dark";
}

export const PROJECTS: Project[] = [
  {
    number: "001",
    name: "Etiss.id",
    service: "Development & Maintenance",
    category: "Online ticketing",
    image: "/work/etiss-online-ticketing.webp",
    tint: "#1f1f28",
    ink: "light",
  },
  {
    number: "002",
    name: "Krakatau Steel",
    service: "Development & Maintenance",
    category: "Equipment inspection app",
    image: "/work/krakatau-steel-inspection.webp",
    tint: "#2531ff",
    ink: "light",
  },
  {
    number: "003",
    name: "Tezy Point",
    service: "Development & Maintenance",
    category: "POS + sales forecast",
    image: "/work/tezy-point-pos.webp",
    tint: "#cfe2da",
    ink: "dark",
  },
  {
    number: "004",
    name: "Pacta",
    service: "Design & Development",
    category: "Shared money app",
    image: "/work/pacta-shared-money.webp",
    tint: "#1f1f28",
    ink: "light",
  },
  {
    number: "005",
    name: "Cortex",
    service: "Design & Development",
    category: "AI agent platform",
    image: "/work/cortex-agent-platform.webp",
    tint: "#e2ff3b",
    ink: "dark",
  },
  {
    number: "006",
    name: "Astatalent",
    service: "Development",
    category: "Attendance & HR system",
    image: "/work/astatalent-hr-attendance.webp",
    tint: "#f4f3ee",
    ink: "dark",
  },
];

export interface Service {
  code: string;
  title: string;
  object: string;
  idle: string;
  items: string[];
  summary: string;
}

export const SERVICES: Service[] = [
  {
    code: "CART-01",
    title: "UI/UX Design",
    object: "ui-ux-design",
    idle: "idle",
    items: ["UX research", "UI design", "Design systems", "Wireframes & prototypes"],
    summary:
      "Intuitive, user-centred experiences — from research and user flows to design systems and interactive prototypes.",
  },
  {
    code: "CART-02",
    title: "Development",
    object: "development",
    idle: "code",
    items: ["Web & mobile apps", "Enterprise platforms", "Backend & API", "System integration"],
    summary:
      "Reliable, scalable web & mobile platforms — engineered with modern stacks and built for long-term growth.",
  },
  {
    code: "CART-03",
    title: "Maintenance",
    object: "maintenance",
    idle: "idle",
    items: ["Proactive monitoring", "Bug fixing", "Performance tuning", "Long-term support"],
    summary:
      "Proactive care that keeps performance high, catches issues early and keeps your product healthy.",
  },
  {
    code: "CART-04",
    title: "Digital Innovation",
    object: "digital-innovation",
    idle: "idle",
    items: ["Gamification systems", "Interactive experiences", "Automation platforms", "Custom tools"],
    summary: "Gamification and interactive experiences that make people actually want to engage.",
  },
];

export const STEPS = [
  {
    step: "Step 01",
    title: "Discovery & Research",
    text: "We dig into your goals, challenges and the people who will use the product.",
    object: "chat",
    idle: "idle",
  },
  {
    step: "Step 02",
    title: "Product Strategy",
    text: "Direction, features and experience strategy — agreed before anything is drawn.",
    object: "sparkle",
    idle: "idle",
  },
  {
    step: "Step 03",
    title: "Design",
    text: "User flows, interfaces and interactive prototypes you can click and test.",
    object: "pixel-heart",
    idle: "idle",
  },
  {
    step: "Step 04",
    title: "Development",
    text: "Built on modern tech and scalable architecture, shipped in small, visible sprints.",
    object: "enter",
    idle: "idle",
  },
  {
    step: "Step 05",
    title: "Launch & Optimize",
    text: "We deploy, measure and keep improving based on real feedback.",
    object: "launch",
    idle: "standby",
  },
] as const;

export const VALUES = [
  ["01", "Commitment to quality", "Every pixel and every line of code is reviewed before it ships."],
  ["02", "Innovation & creativity", "Playful ideas, engineered properly — gamification included."],
  ["03", "Customer-centric", "We work as one team with you, from discovery to maintenance."],
] as const;

export const CLIENTS = [
  "Krakatau Steel",
  "Kementerian PUPR",
  "Kodam III/Siliwangi",
  "Kalbe",
  "Hyundai",
  "Etiss",
  "EDL",
  "RNN Solution",
];

export const CONTACT = {
  email: "tezycorp@gmail.com",
  phones: ["+62 821 2717 0894", "+62 822 1808 1639"],
  address: "Dago, Bandung — West Java, Indonesia",
  socials: [
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "Instagram", href: "https://www.instagram.com/" },
  ],
};

export type CloudItem =
  | { kind: "word"; text: string; style: "plain" | "muted" | "serif" | "blue" | "yellow" | "outline"; size: number; rotate?: number }
  | { kind: "chip"; object: string; state: string; rotate?: number };

export const CLOUD: CloudItem[][] = [
  [
    { kind: "word", text: "Curious", style: "plain", size: 80 },
    { kind: "word", text: "crafted", style: "serif", size: 96 },
    { kind: "chip", object: "star", state: "idle", rotate: -8 },
    { kind: "word", text: "Pixel-perfect", style: "outline", size: 40, rotate: -3 },
    { kind: "word", text: "Eazy", style: "plain", size: 108 },
  ],
  [
    { kind: "word", text: "Scalable", style: "blue", size: 48, rotate: 3 },
    { kind: "word", text: "playful", style: "serif", size: 100 },
    { kind: "word", text: "Reliable", style: "plain", size: 88 },
    { kind: "chip", object: "mail", state: "idle", rotate: 7 },
    { kind: "word", text: "Nerdy", style: "yellow", size: 42, rotate: -5 },
  ],
  [
    { kind: "word", text: "Bandung", style: "muted", size: 72 },
    { kind: "word", text: "On-time", style: "outline", size: 46, rotate: 2 },
    { kind: "word", text: "human", style: "serif", size: 96 },
    { kind: "chip", object: "pixel-heart", state: "idle", rotate: -6 },
    { kind: "word", text: "Shipped ✓", style: "plain", size: 84 },
  ],
];
