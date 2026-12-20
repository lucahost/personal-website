/**
 * CV / résumé content
 * Source of truth: LinkedIn (most current) + personal CV.
 * Copy is framed around impact, scale and ownership.
 * @module constants/cv
 */

import type { EducationEntry, ExperienceEntry, Highlight, SkillGroup } from '../types/cv'

/** Public path to the downloadable, print-friendly CV (no phone/references) */
export const CV_URL = '/static/media/luca-hostettler-cv.pdf'

/** Hero / intro copy */
export const PROFILE = {
  name: 'Luca Hostettler',
  role: 'Engineering Manager · Framework team in logistics',
  tagline: 'Designing resilient systems at scale — and growing the engineers who build them.',
  summary: 'Engineering manager in Zürich. I lead the framework team of the logistics area at Digitec Galaxus, Switzerland’s largest online retailer. We build the frameworks other product teams build on, clear roadblocks and remove technical debt. I care about pragmatic delivery, resilient architecture and growing the people around me.',
  // Rendered as an editor-style code comment — relaxed, still professional.
  flavor: '// chaotic good — fueled by coffee & code',
  location: 'Zürich, Switzerland',
} as const

/**
 * Impact, shown as cards — each a short statement with its key stat/phrase highlighted.
 * Leads with people leadership, then delivery & scale.
 */
export const HIGHLIGHTS: readonly Highlight[] = [
  {
    id: 'framework-team',
    segments: [
      { text: 'Started the framework team in our logistics area with two people in 2025 and ' },
      { text: 'grew it to six', em: true },
      { text: ', including an apprentice; a seventh joins in March 2027.' },
    ],
  },
  {
    id: 'ai-enabling',
    segments: [
      { text: 'Founded ' },
      { text: 'the area’s AI enabling group', em: true },
      { text: ' in 2026, and with it ran area-wide surveys and three workshops for all logistics feature teams.' },
    ],
  },
  {
    id: 'componentization',
    segments: [
      { text: 'Led the work with five feature teams that met our area’s componentization target and ' },
      { text: 'retired a legacy monolith', em: true },
      { text: '.' },
    ],
  },
  {
    id: 'learning-hour',
    segments: [
      { text: 'Co-organise the Learning Hour, a fortnightly tech talk for all of product development, since 2024: ' },
      { text: 'about 45 sessions', em: true },
      { text: ' so far, with 33 to 52 attendees each in 2024.' },
    ],
  },
  {
    id: 'flash-delivery',
    segments: [
      { text: 'Helped ship the same-day delivery option now reaching ' },
      { text: '55% of Swiss households', em: true },
      { text: '.' },
    ],
  },
  {
    id: 'military',
    segments: [
      { text: 'Planned and led military operations involving ' },
      { text: '300+ personnel', em: true },
      { text: ' as a specialist officer.' },
    ],
  },
]

/** Work experience, most recent first (military service is MILITARY_SERVICE, below) */
export const EXPERIENCE: readonly ExperienceEntry[] = [
  {
    id: 'digitec-galaxus',
    company: 'Digitec Galaxus AG',
    context: 'Switzerland’s largest online retailer',
    location: 'Zürich',
    period: 'Feb 2023 — Present',
    current: true,
    roles: [
      {
        title: 'Engineering Manager',
        period: 'May 2025 — Present',
        points: [
          'Lead the framework team of our logistics area since its start: we build the frameworks and internal APIs the area’s feature teams build on.',
          'Took over components no team owned and turned them into products.',
          'Own hiring, onboarding and each engineer’s development plan.',
          'Set the team’s rhythm: a shared vision and mission, quarterly goals owned by team members, stakeholder reviews about every three weeks and a yearly roadmap.',
          'Own the area’s focus on AI-assisted engineering, and am one of six people drafting how proven AI agent workflows become standard for all teams.',
        ],
      },
      {
        title: 'Senior Software Engineer',
        period: 'Aug 2024 — May 2025',
        points: [
          'Solution architect for an automated pallet buffer in our main logistics centre: wrote the implementation concept, took it through the architecture board and worked with the external suppliers through testing. It went live in August 2025.',
          'Scrum Master of my team alongside.',
          'Product-responsible for the warehouse-transfer domain.',
        ],
      },
      {
        title: 'Software Engineer',
        period: 'Feb 2023 — Aug 2024',
        description: 'Joined a new last-mile team and helped build the same-day delivery option now reaching 55% of Swiss households.',
      },
    ],
  },
  {
    id: 'ise-ag',
    company: 'ISE AG Informatik Solutions',
    context: 'IT solutions & service provider',
    location: 'Einsiedeln',
    period: 'Dec 2014 — Dec 2022',
    roles: [
      {
        title: 'Software Engineer (Full-stack)',
        period: '8 years',
        points: [
          'Designed, built and maintained customer-facing and internal applications across the full stack.',
          'Built ISE IntranetAdmin, a rule-based user and group synchronisation product that began as my HF diploma project. It now runs at 20+ schools and keeps 50,000+ users in sync across school management software and Entra ID or on-prem AD.',
          'Led delivery of a multi-tenant ticketing platform for education-sector clients, with CRM integration.',
          'Mentored apprentices.',
        ],
        link: { label: 'ise-intranetadmin', url: 'https://www.iseag.ch/loesungen/ise-intranetadmin/' },
      },
    ],
  },
  {
    id: 'visary',
    company: 'Visary',
    context: 'Donation-app startup',
    location: 'Zürich - Remote',
    period: 'Apr 2018 — Jul 2019',
    parallel: true,
    roles: [
      {
        title: 'Java Backend Engineer',
        period: '1 yr 3 mos',
        description: 'Helped build the Spring Boot / Java backend for a Swiss startup modernising charitable giving — an app to make donating quick, safe and simple.',
      },
    ],
  },
  {
    id: 'libs',
    company: 'libs — Industrielle Berufslehren Schweiz',
    context: 'Training association of the Swiss industry',
    location: 'apprenticeship, placed at ABB, Zürich',
    period: 'Aug 2011 — Dec 2014',
    roles: [
      {
        title: 'Apprentice Application Developer at ABB',
        period: '3 yrs 4 mos',
        description: 'Four-year apprenticeship as an application developer. Built and maintained the ABB company intranet and supported the global trainee programme. Completed the apprenticeship at ISE AG in 2015.',
      },
    ],
  },
]

/**
 * Military service, shown on its own after education (the PDF's sidebar, the About page's own
 * section), not among the jobs
 */
export const MILITARY_SERVICE: ExperienceEntry = {
  id: 'swiss-armed-forces',
  company: 'Swiss Armed Forces',
  context: 'Militia service',
  location: 'Switzerland',
  period: 'Mar 2016 — Jul 2026',
  roles: [
    {
      title: 'Specialist Officer (Captain), Signal Intelligence',
      period: '2019 — Jul 2026',
      description: 'Deputy operations chief (S3) of a battalion, its chief for one year. Planned training operations and refresher courses for 300+ personnel.',
    },
    {
      title: 'Sergeant Major (Technical)',
      period: '2016 — 2019',
      description: 'Led about 20 signals analysts.',
    },
  ],
}

/**
 * Skills, grouped under monospace keys (icons assigned per group in the Skills component).
 * Leadership first, then architecture, then the technology groups.
 */
export const SKILLS: readonly SkillGroup[] = [
  {
    key: 'leadership',
    items: [
      'Team leadership',
      'Hiring and onboarding',
      'People development',
      'Goals and roadmap planning',
      'Stakeholder management',
      'Cross-team enablement',
      'Workshops and teaching',
      'AI-assisted engineering',
    ],
  },
  {
    key: 'architecture',
    items: [
      'Distributed systems',
      'Microservices',
      'Modular monolith',
      'Vertical slice architecture',
      'Event-driven design',
      'Domain-driven design',
      'Event storming & modeling',
      'Messaging',
    ],
  },
  {
    key: 'backend',
    items: [
      '.NET / C#',
      'ASP.NET Core',
      'Node.js',
      'Java',
      'Go',
    ],
  },
  {
    key: 'data & infra',
    items: [
      'MS SQL Server',
      'PostgreSQL',
      'Redis',
      'Kafka',
      'Azure Service Bus',
      'Kubernetes',
      'Datadog',
    ],
  },
  {
    key: 'frontend',
    items: ['React', 'TypeScript', 'Next.js'],
  },
  {
    key: 'foundations',
    items: ['Data Science', 'Network analysis', 'Testing (ISTQB)'],
  },
]

/** Education, most recent first */
export const EDUCATION: readonly EducationEntry[] = [
  {
    id: 'ffhs',
    school: 'FFHS — Fernfachhochschule Schweiz',
    degree: 'BSc Computer Science',
    period: '2020 — 2023',
    detail: 'Top 5% of cohort · Thesis: "Quantitative Analysis of Graph Metrics"',
  },
  {
    id: 'juventus',
    school: 'Juventus Schulen Zürich',
    degree: 'Dipl. Techniker HF Software Development, Professional Bachelor',
    period: '2017 — 2020',
    detail: 'Graduated top of class · 5.66 / 6 · Diploma project: "Rule-based User & Group Synchronisation" (ISE IntranetAdmin)',
  },
]

/** Compact credentials strip */
export const CREDENTIALS: readonly string[] = [
  'ISTQB Certified Tester',
  'Business English Certificate B2',
  'SVF Team / Group Leadership',
]

/** Languages */
export const LANGUAGES: readonly string[] = [
  'German (native)',
  'English (professional)',
  'French',
]
