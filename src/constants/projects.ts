import type { Project, ProjectCategory } from '../types'
import biergit from '../common/img/biergit.png'
import drugstore from '../common/img/drugstore.png'
import fantasyBrrr from '../common/img/fantasyBrrr.png'
import go from '../common/img/go.png'
import loore from '../common/img/loore.svg'
import lunaEats from '../common/img/lunaEats.png'
import move from '../common/img/move.png'
import muuvy from '../common/img/muuvy.png'
import network from '../common/img/network.jpg'
import orcaLogiDeck from '../common/img/orcaLogiDeck.png'
import planningTool from '../common/img/planningTool.png'
import portal from '../common/img/portal.png'
import smartContracts from '../common/img/smartContracts.png'
import thesis from '../common/img/thesis.png'
import uno from '../common/img/uno.png'
import zueriRadar from '../common/img/zueriRadar.png'

export const PROJECTS_DATA: readonly Project[] = [
  {
    id: 'orca-logi-deck',
    title: 'Orca Logi Deck',
    year: '2026',
    description: 'Logi Actions SDK plugin bringing Agent Deck for Orca, including Orca Bots and structured chats, to the Logitech MX Creative Keypad, with live agent states on its LCD keys and bot decisions answered from the keypad.',
    summary: 'Plugin that puts coding agents on the keys of a Logitech keypad',
    image: orcaLogiDeck,
    technologies: [
      'TypeScript',
      'C#',
      'Logi Actions SDK',
      'Node.js',
    ],
    category: 'web',
    githubUrl: 'https://github.com/lucahost/orca-logi-deck',
    featured: true,
  },
  {
    id: 'luna-eats',
    title: 'LuNa Eats',
    year: '2026',
    description: 'Private meal-planning PWA that plans the week, turns cookbooks into a searchable recipe library read by Claude over MCP, and keeps a shopping list split by store that works offline.',
    summary: 'Meal-planning app that reads cookbooks into a searchable recipe library',
    image: lunaEats,
    technologies: [
      'Next.js',
      'ASP.NET Core',
      'PostgreSQL',
      'PWA',
      'MCP',
    ],
    category: 'web',
    liveUrl: 'https://luna-eats.hostettler.io',
    featured: true,
  },
  {
    id: 'zueri-radar',
    title: 'ZüriRadar',
    year: '2026',
    description: 'Interactive open-data explorer for the canton of Zurich, mapping housing market, vacancy rates, building land, climate data, and federal housing policy.',
    summary: 'Open-data explorer for housing, building land and climate in the canton of Zurich',
    image: zueriRadar,
    technologies: [
      'Next.js',
      'TypeScript',
      'MapLibre GL',
      'Open Data',
    ],
    category: 'web',
    liveUrl: 'https://zueri.hostettler.io',
    featured: true,
  },
  {
    id: 'move',
    title: 'Move',
    year: '2026',
    description: 'Minimalist 25-minute guided bodyweight workout timer with warm-up, circuit, and cool-down phases, five difficulty levels, and English/German support.',
    summary: 'A 25-minute guided bodyweight workout timer',
    image: move,
    technologies: ['JavaScript', 'CSS', 'i18n'],
    category: 'web',
    liveUrl: 'https://move.hostettler.io',
    featured: true,
  },
  {
    id: 'loore-8053',
    title: 'LOORE — 8053',
    year: '2026',
    description: 'Pitch and business plan site for LOORE, a pop-up neighborhood bar in the former Voi store at Loorenstrasse 35 in Zürich-Witikon.',
    summary: 'Pitch and business plan for a pop-up bar in Zürich-Witikon',
    image: loore,
    technologies: ['HTML', 'CSS', 'Static Site'],
    category: 'web',
    liveUrl: 'https://8053.hostettler.io',
    featured: true,
  },
  {
    id: 'fantasy-brrr',
    title: 'Fantasy Brrr',
    year: '2025-present',
    description: 'Hyper-realistic fantasy trading platform with time travel engine for practicing complex financial instruments using historical market data.',
    summary: 'Practice trading on historical market data, with a time-travel engine',
    image: fantasyBrrr,
    technologies: [
      'ASP.NET Core',
      'PostgreSQL',
      'Next.js',
      'TypeScript',
      'Event Sourcing',
    ],
    category: 'web',
    liveUrl: 'https://fantasy-brrr.hostettler.io',
    featured: true,
  },
  {
    id: 'planning-tool',
    title: 'Military Planning Tool',
    year: '2024-present',
    description: 'Web application for Swiss military service planning with synchromatrix, daily orders, and weekly planning features.',
    summary: 'Planning tool for Swiss military service, with a synchromatrix, daily orders and weekly plans',
    image: planningTool,
    technologies: [
      'Next.js',
      'TypeScript',
      'Node.js',
      'PostgreSQL',
      'Azure AD',
    ],
    category: 'web',
    featured: true,
  },
  {
    id: 'thesis',
    title: 'Quantitative Analysis of Graph Metrics',
    year: '2023',
    description: 'Bachelor thesis exploring network analysis and data science methodologies for graph metric evaluation.',
    summary: 'Bachelor thesis on network analysis',
    image: thesis,
    technologies: [
      'Network Analysis',
      'Data Science',
      'Research',
      'Python',
    ],
    category: 'research',
    githubUrl: 'https://github.com/lucahost/bachelor-thesis',
    pdfUrl: 'https://hostettler.io/static/media/thesis-hostettler.pdf',
    featured: true,
  },
  {
    id: 'smart-contracts',
    title: 'Ethereum Smart Contracts',
    year: '2022',
    description: 'Development and deployment of smart contracts on the Ethereum blockchain with a React frontend.',
    summary: 'Ethereum smart contracts with a React front end',
    image: smartContracts,
    technologies: [
      'Solidity',
      'React',
      'Web3',
      'Ethereum',
    ],
    category: 'web',
    githubUrl: 'https://github.com/lucahost/eth-smart-contracts',
    pdfUrl: 'https://hostettler.io/static/media/smart-contracts.pdf',
    featured: false,
  },
  {
    id: 'portal-vr',
    title: 'Portal VR',
    year: '2021-2022',
    description: 'Virtual reality puzzle game inspired by Portal, built with Unity and C#.',
    summary: 'Virtual reality puzzle game inspired by Portal',
    image: portal,
    technologies: [
      'Unity',
      'C#',
      'VR',
      'Game Development',
    ],
    category: 'game',
    githubUrl: 'https://github.com/lucahost/portal-vr',
    featured: false,
  },
  {
    id: 'network-analysis',
    title: 'Network Analysis',
    year: '2021-2022',
    description: 'Academic research project analyzing complex network structures and their properties.',
    summary: 'Research project on the structure of complex networks',
    image: network,
    technologies: [
      'Python',
      'NetworkX',
      'Data Analysis',
      'Research',
    ],
    category: 'research',
    githubUrl: 'https://github.com/lucahost/ffhs-na',
    pdfUrl: 'https://hostettler.io/static/media/network-analysis.pdf',
    featured: false,
  },
  {
    id: 'drugstore',
    title: 'Drugstore App',
    year: '2021-2022',
    description: 'Android application for pharmacy management and medication tracking.',
    summary: 'Android app for pharmacy management and medication tracking',
    image: drugstore,
    technologies: [
      'Java',
      'Android',
      'SQLite',
      'Material Design',
    ],
    category: 'mobile',
    githubUrl: 'https://github.com/lucahost/drugstore',
    featured: false,
  },
  {
    id: 'go',
    title: 'GO Game',
    year: '2021',
    description: 'Web-based implementation of the ancient board game GO with WebWorkers for AI opponents.',
    summary: 'The board game Go in the browser, with computer opponents',
    image: go,
    technologies: [
      'Next.js',
      'TypeScript',
      'WebWorkers',
      'Game AI',
    ],
    category: 'game',
    liveUrl: 'https://go.hostettler.io',
    githubUrl: 'https://github.com/lucahost/go-web',
    featured: true,
  },
  {
    id: 'biergit',
    title: 'BierGit',
    year: '2019-present',
    description: 'Social platform for groups to track beer rounds and share/manage debts.',
    summary: 'Groups track beer rounds and settle who owes whom',
    image: biergit,
    technologies: [
      '.NET 10',
      'React',
      'PostgreSQL',
      'Spring Boot (v1)',
    ],
    category: 'web',
    liveUrl: 'https://biergit.hostettler.io',
    featured: true,
  },
  {
    id: 'uno',
    title: 'UNO Game',
    year: '2019',
    description: 'Desktop implementation of the classic UNO card game with multiplayer support.',
    summary: 'The card game UNO as a desktop app, with multiplayer',
    image: uno,
    technologies: [
      'JavaFX',
      'Game Logic',
      'Multiplayer',
      'UI/UX',
    ],
    category: 'game',
    githubUrl: 'https://github.com/booooza/swe2-uno',
  },
  {
    id: 'muuvy',
    title: 'Muuvy',
    year: '2019',
    description: 'Movie discovery and tracking application built with Vaadin framework.',
    summary: 'Discover and keep track of movies',
    image: muuvy,
    technologies: [
      'Vaadin',
      'Java',
      'TMDb API',
      'Material Design',
    ],
    category: 'web',
    githubUrl: 'https://github.com/muuvy',
  },
]

/**
 * The projects on the home page of the new site (site/), in this order: the six newest, as the
 * list above orders them. The live SPA's home keeps its own selection (FEATURED_IDS in
 * components/home/FeaturedProjects.tsx) until the new site replaces it.
 */
export const HOME_PROJECT_IDS: readonly string[] = [
  'orca-logi-deck',
  'luna-eats',
  'zueri-radar',
  'move',
  'loore-8053',
  'fantasy-brrr',
]

export const CATEGORY_COLORS: Record<ProjectCategory, string> = {
  web: '#2196F3',
  mobile: '#4CAF50',
  research: '#FF9800',
  game: '#9C27B0',
} as const
