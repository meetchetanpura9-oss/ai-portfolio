/**
 * Projects.
 *
 * Every entry uses facts from the CV or the GitHub repository README only.
 * Empty fields are hidden or shown as "coming soon" in the UI, so nothing has
 * to be invented — fill them in as details become available.
 *
 * Field reference
 * ---------------
 * id            unique slug
 * title         project name
 * shortTitle    display title on cards (the full title stays in the case study)
 * tagline       one line: what it does and for whom (cards)
 * category      one of PROJECT_CATEGORIES (label on cards)
 * tier          "flagship" (large row) | "case" (card grid) | "archive" (one-line "Also built" list)
 *               Move a project up a tier once its problem, workflow and proof are filled in.
 * status        badge text, only when true: "Live", "In production", "Open source"
 * stepDetails   what each architecture step does, keyed by the step's exact label:
 *               { "Web crawler": { what: "...", tools: ["BeautifulSoup"] } }
 *               (the project page's system trace shows these when a step is selected)
 * decisions     engineering trade-offs for the decision log: [{ title, why, tradeoff }]
 *               Unreviewed entries live in DRAFT_DECISIONS at the bottom of this file instead.
 * role          optional, shown on the project page: "Solo developer", "Lead engineer", ...
 * timeline      optional, shown on the project page: "Mar–May 2026"
 * featured      legacy flag, still read by other sections
 * icon          lucide icon used on the card artwork
 * tone          accent colour token
 * overview      1–2 sentence summary (card + case study)
 * concept       the idea behind the project in one line (case study headline)
 * problem       the business problem it solves (card + case study)
 * solution      how the project solves it
 * tech          ["Python", "FastAPI", ...]
 * aiFeatures    ["Lead scoring with an LLM", ...]  (also used for "Key features")
 * architecture  ordered workflow steps for the diagram: ["Client", "API", "Agent", "Database"]
 * impact        up to 3 headline numbers: [{ value: "60%", label: "faster reports" }]
 * cover         main screenshot (full screen, ideally 1440×900), shown whole in a browser frame:
 *               { src: "/projects/doctor.png", alt: "Dashboard" }. Leave null for no picture.
 *               (without one, the card draws the architecture steps as an animated pipeline)
 * screenshots   [{ src: "/projects/doctor-1.png", alt: "Dashboard" }]  (files in public/projects/)
 * github        repository URL or null
 * demo          live demo URL or null
 */
import {
  Stethoscope,
  Dumbbell,
  Building2,
  KanbanSquare,
  Boxes,
  Globe2,
  Bot,
  BarChart3,
  UserRound,
  Calculator,
} from "lucide-react";

export const PROJECT_CATEGORIES = ["AI & Agents", "Data & Analytics", "Business Software", "Web & Frontend"];

const GH = "https://github.com/meetchetanpura9-oss";

const empty = {
  shortTitle: null,
  tagline: null,
  category: null,
  tier: "archive",
  status: null,
  role: null,
  timeline: null,
  stepDetails: {},
  decisions: [],
  featured: false,
  overview: null,
  concept: null,
  problem: null,
  solution: null,
  tech: [],
  aiFeatures: [],
  architecture: [],
  impact: [],
  cover: null,
  screenshots: [],
  github: null,
  demo: null,
};

export const PROJECTS = [
  /* ───────────── AI & Agents ───────────── */
  {
    ...empty,
    id: "b2b-lead-intelligence",
    stepDetails: {
      "Search query": {
        what: "The starting point: a search for importers and distributors in a target market, such as tiles in Russia or the UAE.",
      },
      "Web crawler": {
        what: "Visits each company website, respects robots.txt, and extracts emails, phone numbers and social profiles.",
        tools: ["Python", "BeautifulSoup"],
      },
      "AI qualification": {
        what: "An LLM reads what each company does and scores it 0–100, so direct importers and distributors rise to the top and retail shops, logistics firms and blogs fall away.",
        tools: ["Gemini API", "Groq"],
      },
      SQLite: {
        what: "Stores every lead with its contacts and score, ready for the map, the outreach scheduler and the CRM export.",
        tools: ["SQLite", "Pandas"],
      },
      "Map dashboard": {
        what: "Geocodes leads and plots them colour-coded on an interactive map, for targeting region by region.",
        tools: ["Streamlit", "Folium", "Plotly"],
      },
      "Outreach scheduler": {
        what: "Drafts AI-personalised messages and schedules them across Email, WhatsApp, Telegram, VK and LinkedIn, with 5-day follow-ups and a CRM CSV export.",
      },
    },
    decisions: [
      {
        title: "Qualify leads with an LLM, not keyword rules",
        why: "Around 80% of scraped companies are retail shops, logistics firms or blogs. Telling an importer from a shop means reading what the website says the company does, which keyword filters get wrong.",
        tradeoff: "Every lead costs an API call and some time, and an LLM's judgement can vary, so it outputs a 0–100 score a person can sort and review rather than a hard yes or no.",
      },
      {
        title: "SQLite as the data store",
        why: "It is a single-user tool deployed on Streamlit, so a file-based database needs no server, no setup and no running cost.",
        tradeoff: "It is not built for many people writing at once; a multi-user version would move to PostgreSQL.",
      },
    ],
    shortTitle: "B2B Lead Engine",
    tagline: "Finds real importers, scores every lead with AI and runs the outreach for tile exporters.",
    tier: "flagship",
    status: "Live",
    title: "Global B2B Lead Intelligence & Campaign Automation Engine",
    category: "AI & Agents",
    featured: true,
    icon: Globe2,
    tone: "var(--brand-blue)",
    overview:
      "End-to-end B2B lead discovery, AI qualification, geographic mapping and automated multi-channel outreach for tile and sanitaryware exporters.",
    concept:
      "One engine for an exporter's whole sales funnel: find the buyers, let AI decide who is worth contacting, see them on a map, then reach out automatically.",
    problem:
      "Tile and sanitaryware exporters entering markets such as Russia and the UAE spend hundreds of hours sifting distributor lists by hand. Around 80% of scraped companies turn out to be retail shops, logistics firms or blogs rather than real importers, generic cold emails get under 2% replies, and scraping, qualification and outreach sit in separate tools.",
    impact: [
      { value: "0–100", label: "AI score on every lead" },
      { value: "50", label: "qualified leads in the dataset" },
      { value: "5", label: "outreach channels" },
    ],
    solution:
      "One Streamlit platform that crawls websites for contacts, scores each lead 0–100 with LLMs, plots leads on an interactive map and schedules AI-personalised outreach across email and messaging channels.",
    tech: ["Python", "Streamlit", "Gemini API", "Groq", "SQLite", "BeautifulSoup", "Folium", "Pandas", "Plotly"],
    aiFeatures: [
      "LLM lead qualification on a 0–100 scale to prioritise direct importers and distributors",
      "AI-personalised outreach drafts generated on the fly",
      "robots.txt-aware crawler that extracts emails, phones and social profiles",
      "Geocoded, colour-coded lead map for regional targeting",
      "Multi-channel drip scheduler (Email, WhatsApp, Telegram, VK, LinkedIn) with 5-day follow-ups and CRM CSV export",
    ],
    architecture: ["Search query", "Web crawler", "AI qualification", "SQLite", "Map dashboard", "Outreach scheduler"],
    github: `${GH}/B2B_Russian_Lead_Scraper`,
    demo: "https://b2brussianleadscraper-khxg8pfsldsua3nixx46xn.streamlit.app/",
  },
  {
    ...empty,
    id: "computing-history-agent",
    stepDetails: {
      "Chat UI": {
        what: "A responsive chat window where the visitor asks a question and the answer appears as it arrives.",
        tools: ["JavaScript"],
      },
      "Flask API": {
        what: "The Python web app behind the chat. It signs users in with Azure Entra ID and passes each question on to the agent.",
        tools: ["Python", "Flask"],
      },
      "Foundry agent": {
        what: "The agent built in Microsoft Foundry Agent Builder. It answers questions about computing history and keeps track of the conversation.",
        tools: ["Microsoft Foundry", "Azure AI Projects SDK"],
      },
      "OpenAI Responses API": {
        what: "The interface the Flask app uses to send the conversation to the agent and get its reply back.",
        tools: ["OpenAI Responses API"],
      },
    },
    shortTitle: "Computing History Agent",
    tagline: "Ask about ENIAC or Alan Turing and get a conversational answer from a Microsoft Foundry agent.",
    tier: "case",
    status: "Open source",
    title: "Computing History AI Agent",
    category: "AI & Agents",
    featured: true,
    icon: Bot,
    tone: "var(--brand-violet)",
    overview:
      "An AI chatbot that answers questions about the history of computing, famous computer scientists and technological milestones.",
    concept:
      "Ask about ENIAC, Alan Turing or the ZX Spectrum and get a conversational answer from an AI agent instead of digging through articles.",
    problem:
      "The history of computing is spread across long articles and archives, so answering one specific question means a lot of reading. The project also had to prove that an agent built in a visual builder can run inside a real web app behind secure sign-in.",
    solution:
      "Built the agent in Microsoft Foundry Agent Builder and integrated it into a Flask web app through the OpenAI Responses API, with Azure Entra ID authentication.",
    tech: ["Python", "Flask", "Microsoft Foundry", "Azure AI Projects SDK", "OpenAI Responses API", "JavaScript"],
    aiFeatures: [
      "Microsoft Foundry AI agent integration",
      "Context-aware conversation handling",
      "Real-time AI responses in a responsive chat UI",
      "Azure Entra ID authentication",
    ],
    architecture: ["Chat UI", "Flask API", "Foundry agent", "OpenAI Responses API"],
    github: `${GH}/computing-history-agent`,
  },

  /* ───────────── Data & Analytics ───────────── */
  {
    ...empty,
    id: "digital-marketing-analysis",
    stepDetails: {
      "Raw ad data": {
        what: "10,000+ rows of campaign data exported from Google Ads, Meta and YouTube.",
      },
      Cleaning: {
        what: "Brings the three platforms' exports into one consistent table so they can be compared side by side.",
        tools: ["Advanced Excel"],
      },
      "KPI formulas": {
        what: "Calculates six KPIs for every campaign: CTR, ROAS, CAC, CPC, conversion rate and revenue.",
        tools: ["Advanced Excel"],
      },
      "Pivot tables": {
        what: "Summarises the KPIs so platforms and campaigns can be compared at a glance.",
        tools: ["Pivot Tables"],
      },
      Dashboards: {
        what: "Three interactive dashboards with slicers. They exposed 2 underperforming campaigns, an estimated 18% ROAS improvement.",
        tools: ["Data Visualisation"],
      },
    },
    shortTitle: "Marketing Campaign Analysis",
    tagline: "Google Ads, Meta and YouTube data in one dashboard, cutting reporting from 4 hours to 30 minutes.",
    tier: "case",
    title: "Digital Marketing Campaign Analysis",
    category: "Data & Analytics",
    featured: true,
    icon: BarChart3,
    tone: "var(--brand-amber)",
    overview:
      "Analysed 10,000+ rows of campaign data across Google Ads, Meta and YouTube and turned it into interactive KPI dashboards.",
    concept: "Turn raw exports from three ad platforms into one dashboard that shows where the budget is working and where it is wasted.",
    problem:
      "Campaign performance was reported by hand across Google Ads, Meta and YouTube. Each report took about 4 hours, and with the numbers split across platforms, weak campaigns kept spending budget unnoticed.",
    impact: [
      { value: "4h → 30m", label: "reporting time" },
      { value: "18%", label: "estimated ROAS improvement" },
      { value: "10,000+", label: "rows analysed" },
    ],
    solution:
      "Calculated six KPIs and built three interactive dashboards with dynamic charts and slicers, cutting reporting from 4 hours to under 30 minutes.",
    tech: ["Advanced Excel", "Pivot Tables", "Data Visualisation"],
    aiFeatures: [
      "6 KPIs: CTR, ROAS, CAC, CPC, conversion rate and revenue",
      "3 interactive dashboards with slicers",
      "Identified 2 underperforming campaigns — an estimated 18% ROAS improvement",
    ],
    architecture: ["Raw ad data", "Cleaning", "KPI formulas", "Pivot tables", "Dashboards"],
  },
  {
    ...empty,
    id: "inventory-management",
    shortTitle: "Inventory Intelligence Platform",
    title: "AI Inventory Intelligence Platform",
    category: "Data & Analytics",
    featured: true,
    icon: Boxes,
    tone: "var(--brand-emerald)",
    overview: "Inventory management software with a separate frontend and backend, packaged with Docker Compose.",
    tech: ["TypeScript", "Docker"],
    github: `${GH}/AI-Inventory-Intelligence-Platform`,
  },

  /* ───────────── Business Software ───────────── */
  {
    ...empty,
    id: "accounting-management",
    stepDetails: {
      "Next.js web app": {
        what: "The screens founders and staff use: dashboards, expenses, purchase requests and the books. Installable on phones as a PWA.",
        tools: ["Next.js 16", "React 19", "Tailwind CSS 4"],
      },
      "Firebase Auth": {
        what: "Google and email/password sign-in. The CEO's first sign-in becomes the owner of the organisation.",
        tools: ["Firebase Auth"],
      },
      "NestJS REST API": {
        what: "Checks every request against the role map (owner, partner, accountant, clerks, auditor) and validates the data before anything is saved.",
        tools: ["NestJS", "TypeScript", "Zod"],
      },
      "Approval & posting services": {
        what: "Moves each purchase request through Head of Department → CFO → CEO, with reminders and stand-ins, and sends notifications in the app, by email and on WhatsApp.",
        tools: ["Brevo API", "WhatsApp"],
      },
      "PostgreSQL (RLS)": {
        what: "Stores money in integer paise, with organisation_id on every table and row-level security keeping each company's data apart.",
        tools: ["PostgreSQL", "Prisma"],
      },
    },
    decisions: [
      {
        title: "Store money as integer paise",
        why: "Floating-point numbers cannot hold values like 0.1 exactly, so sums and GST drift by fractions of a rupee. Whole paise keep every total exact.",
        tradeoff: "Every form and report has to convert between rupees and paise, so that logic lives in one shared place used by both the web app and the API.",
      },
      {
        title: "Isolate companies in the database with row-level security",
        why: "Built multi-tenant from day one: PostgreSQL itself refuses rows from another organisation, so one forgotten filter in a query cannot leak another company's data.",
        tradeoff: "Every request must set the organisation context first, and the security policies have to be written and tested alongside each new table.",
      },
      {
        title: "One role map shared by the API and the web app",
        why: "The screens and the server cannot disagree about who may approve, see or edit something. The API still enforces it; the web app only uses it to show the right buttons.",
        tradeoff: "The two apps share code, so a role change has to be released to both together.",
      },
    ],
    shortTitle: "Accounting Management System",
    tagline: "Expenses, purchase approvals, partner capital and the books in one system, running in production.",
    tier: "flagship",
    status: "In production",
    title: "Accounting Management System",
    category: "Business Software",
    featured: true,
    icon: Calculator,
    tone: "var(--brand-emerald)",
    overview:
      "An in-house accounts and finance system, live in production: expenses, revenue, partner capital, purchase requests with approval chains, and a double-entry chart of accounts, with role-based access for founders and staff.",
    problem:
      "Expenses, purchase approvals, partner money and the books were tracked across spreadsheets and chats, with no approval trail, no clear view of who owes whom, and no control over who sees what.",
    solution:
      "A Next.js web app over a NestJS REST API and PostgreSQL. Every purchase request moves through a Head of Department → CFO → CEO approval chain with email reminders and stand-ins, partner current accounts track capital and reimbursements, and money is stored in integer paise with GST rules shared by the web and the API. Built multi-tenant from day one, with each company's data isolated by PostgreSQL row-level security.",
    tech: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "NestJS",
      "PostgreSQL",
      "Prisma",
      "Firebase Auth",
      "Zod",
      "Vitest",
      "Docker",
      "Railway",
    ],
    aiFeatures: [
      "Google and email/password sign-in with Firebase; the CEO's first sign-in becomes the owner",
      "Role-based access (owner, partner, accountant, clerks, auditor) with per-person rights, one role map shared by the API and the web",
      "Purchase requests with a multi-level approval chain, reminders, stand-ins, vendors, department budgets and a subscription register",
      "Partner current accounts, profit shares, and reimbursements that need a second partner's approval",
      "Shared expenses with receipts, group summaries and claims to the company",
      "Chart of accounts and financial years with periods, built for a balanced double-entry ledger",
      "Notifications in the app, by email (Brevo API) and on WhatsApp, plus an organisation chart",
      "Multi-tenant SaaS foundation: organisation_id on every table and row-level security in PostgreSQL",
      "Installable on phones as a PWA, with an audit trail of sign-ins and changes",
    ],
    impact: [
      { value: "3-step", label: "approval chain (HoD → CFO → CEO)" },
      { value: "5", label: "access roles" },
      { value: "3", label: "alert channels: app, email, WhatsApp" },
    ],
    architecture: ["Next.js web app", "Firebase Auth", "NestJS REST API", "Approval & posting services", "PostgreSQL (RLS)"],
    cover: { src: "/projects/accounting-dashboard.webp", alt: "Home dashboard with revenue, expenses, profit and insights" },
    screenshots: [
      { src: "/projects/accounting-dashboard.webp", alt: "Home dashboard with revenue, expenses, profit and insights" },
      { src: "/projects/accounting-purchase-requests.webp", alt: "Purchase requests with status filters and the approval chain" },
    ],
    demo: "https://web-production-dc7bf4e2.up.railway.app",
  },
  {
    ...empty,
    id: "gym-management",
    stepDetails: {
      "Web UI": {
        what: "The front desk's screens, with dashboards for attendance, revenue and member trends.",
        tools: ["HTML", "CSS", "JavaScript"],
      },
      "Flask REST API": {
        what: "15+ REST endpoints for members, attendance and payments, organised in an MVC structure.",
        tools: ["Python", "Flask"],
      },
      "Auth & roles": {
        what: "Session authentication on every data route, with separate rights for admins and members.",
      },
      MySQL: {
        what: "Holds members, attendance and payments. Optimised SQL queries cut report generation time by 60%.",
        tools: ["MySQL"],
      },
    },
    shortTitle: "Gym Management System",
    tagline: "Members, attendance and payments for a gym's front desk, with reports 60% faster.",
    tier: "case",
    title: "Gym Management System",
    category: "Business Software",
    featured: true,
    icon: Dumbbell,
    tone: "var(--brand-violet)",
    overview:
      "Flask and MySQL system for member registration, attendance tracking and payments, with role-based access for admins and members.",
    concept: "One system for the gym's front desk: who is a member, who showed up, and who has paid.",
    problem:
      "Gyms that track members, attendance and payments by hand lose staff time, miss overdue payments and wait on slow, unreliable reports before they can make a decision.",
    impact: [
      { value: "60%", label: "faster report generation" },
      { value: "15+", label: "REST API endpoints" },
      { value: "100%", label: "of data routes behind auth" },
    ],
    solution:
      "15+ REST API endpoints on a scalable MVC backend, with optimised SQL that cut report generation time by 60%.",
    tech: ["Python", "Flask", "MySQL", "REST API", "HTML", "CSS", "JavaScript"],
    aiFeatures: [
      "15+ REST endpoints for members, attendance and payments",
      "Attendance, revenue and member-trend dashboards — 60% faster reports",
      "Role-based access control with session authentication on 100% of data routes",
      "MVC architecture ready for a planned AI workout-recommendation engine",
    ],
    architecture: ["Web UI", "Flask REST API", "Auth & roles", "MySQL"],
  },
  {
    ...empty,
    id: "doctor-management",
    title: "Doctor Management Website & Application",
    category: "Business Software",
    icon: Stethoscope,
    tone: "var(--brand-cyan)",
  },
  {
    ...empty,
    id: "product-management",
    title: "Product Management Software",
    category: "Business Software",
    icon: KanbanSquare,
    tone: "var(--brand-emerald)",
  },
  {
    ...empty,
    id: "custom-business-software",
    title: "Custom Software for Different Types of Companies",
    category: "Business Software",
    icon: Building2,
    tone: "var(--brand-blue)",
  },

  /* ───────────── Web & Frontend ───────────── */
  {
    ...empty,
    id: "ai-portfolio",
    stepDetails: {
      "React SPA": {
        what: "This website: light and dark themes, with motion that respects reduced-motion settings.",
        tools: ["React", "Vite", "Framer Motion"],
      },
      FastAPI: {
        what: "Receives contact messages, newsletter sign-ups and visit analytics, and serves the JWT-protected admin dashboard.",
        tools: ["FastAPI", "JWT"],
      },
      PostgreSQL: {
        what: "Stores every contact message, subscriber and visit, so no enquiry is lost in an inbox.",
        tools: ["PostgreSQL", "SQLAlchemy"],
      },
      "Email notifications": {
        what: "Sends an email alert as soon as someone gets in touch.",
      },
    },
    shortTitle: "AI Portfolio & Admin",
    tagline: "This site: a portfolio that captures enquiries, sends alerts and shows what visitors do.",
    tier: "case",
    status: "Live",
    title: "AI Portfolio & Admin Dashboard",
    category: "Web & Frontend",
    featured: true,
    icon: UserRound,
    tone: "var(--brand-blue)",
    overview:
      "This website — a React portfolio with a FastAPI backend, PostgreSQL storage, contact notifications and a protected admin dashboard.",
    concept: "A portfolio that works like a product: it captures enquiries, alerts me, and shows me what visitors do.",
    problem:
      "A static portfolio shows work but cannot capture a lead. Enquiries get lost in an inbox, and there is no record of who visited, subscribed or got in touch.",
    solution:
      "A full-stack site where every contact message is stored in PostgreSQL and triggers an email alert, with newsletter sign-ups, visit analytics and a JWT-protected admin dashboard to manage it all.",
    tech: ["React", "Vite", "Framer Motion", "FastAPI", "SQLAlchemy", "PostgreSQL", "JWT"],
    aiFeatures: [
      "Contact form that stores each message and emails an alert",
      "Newsletter sign-up and visit analytics",
      "Protected admin dashboard with JWT login",
      "Light and dark themes with motion that respects reduced-motion settings",
    ],
    cover: { src: "/projects/ai-portfolio.png", alt: "Home page of the AI portfolio website" },
    screenshots: [{ src: "/projects/ai-portfolio.png", alt: "Home page of the AI portfolio website" }],
    architecture: ["React SPA", "FastAPI", "PostgreSQL", "Email notifications"],
    github: `${GH}/ai-portfolio`,
    demo: "https://ai-portfolio-dusky-zeta.vercel.app",
  },
];

/* ───────────── Draft decisions (local review only) ─────────────
 * Decision-log entries written from the facts above but not yet confirmed. They appear on the local
 * dev server with a "Draft" badge, and the production build compiles this whole block away, so the
 * text never ships. To publish one: check the reasoning, then move it into that project's
 * `decisions` array above.
 */
const DRAFT_DECISIONS = import.meta.env.DEV
  ? {
      // "project-id": [{ title, why, tradeoff }],
    }
  : {};

for (const p of PROJECTS) {
  const extra = DRAFT_DECISIONS[p.id];
  if (extra) p.decisions = [...p.decisions, ...extra.map((d) => ({ ...d, draft: true }))];
}

/* ───────────── Helpers for the section and the project pages ───────────── */

const TIER_ORDER = ["flagship", "case", "archive"];

/** Projects in the order the section shows them: flagship, then case studies, then the archive. */
export const PROJECTS_IN_ORDER = TIER_ORDER.flatMap((t) => PROJECTS.filter((p) => p.tier === t));

/** A project gets its own page only once it has a written problem or solution. */
export const hasProjectPage = (p) => Boolean(p.problem || p.solution);

/** URL of a project's page, e.g. /projects/gym-management */
export const projectPath = (p) => `/projects/${p.id}`;

/** Projects with a page, in display order (drives previous / next links and the sitemap). */
export const PROJECT_PAGES = PROJECTS_IN_ORDER.filter(hasProjectPage);
