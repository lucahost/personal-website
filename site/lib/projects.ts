/**
 * The project data (src/constants/projects.ts) as the new site's pages use it.
 *
 * `project.image` is an empty string here: no page shows the pictures, so astro.config.mjs keeps
 * their imports out of the build (withoutProjectImages). A page that shows them has to drop that
 * plugin first, and then gets ImageMetadata objects (`.src`, `.width`, …), not the strings the
 * type declares.
 * @module site/lib/projects
 */

import type { Project, ProjectCategory } from '../../src/types'
import { HOME_PROJECT_IDS, PROJECTS_DATA } from '../../src/constants/projects'
import { splitPeriod } from './format'

/** Where a project's row links to: the live site, else the repository, else nowhere */
export function projectUrl(project: Project): string | undefined {
  return project.liveUrl ?? project.githubUrl
}

/** A row's links, in this order: the live site, the PDF, the repository */
export function projectLinks(project: Project): { label: string, url: string }[] {
  const links = [
    { label: 'Live', url: project.liveUrl },
    { label: 'PDF', url: project.pdfUrl },
    { label: 'GitHub', url: project.githubUrl },
  ]
  return links.filter((link): link is { label: string, url: string } => Boolean(link.url))
}

/** The home page's projects, in HOME_PROJECT_IDS order. An unknown id fails the build. */
export const HOME_PROJECTS: readonly Project[] = HOME_PROJECT_IDS.map((id) => {
  const project = PROJECTS_DATA.find(p => p.id === id)
  if (!project)
    throw new Error(`HOME_PROJECT_IDS: no project with the id "${id}" in PROJECTS_DATA`)
  return project
})

/**
 * A project's first and last year, from "2026", "2021-2022" or "2025-present" (with a hyphen, an en
 * dash or an em dash, as formatPeriod reads them). A project still running ends in the current
 * year. A year the site can't read fails the build.
 */
function yearSpan(project: Project, currentYear: number): { start: number, end: number } {
  const parts = splitPeriod(project.year.trim())
  const [from, to = from] = parts
  const start = Number(from)
  const end = to.toLowerCase() === 'present'
    ? currentYear
    : Number(to)
  if (parts.length > 2 || !Number.isInteger(start) || !Number.isInteger(end))
    throw new TypeError(`Project "${project.id}": can't read the year "${project.year}"`)
  return { start, end }
}

/**
 * The projects page's order: running and newest first. By the last year, then the first year,
 * both descending; projects that tie keep the data's order.
 */
export function sortProjects(projects: readonly Project[], currentYear: number): Project[] {
  return projects
    .map((project, index) => ({
      project,
      index,
      span: yearSpan(project, currentYear),
    }))
    .sort((a, b) => b.span.end - a.span.end || b.span.start - a.span.start || a.index - b.index)
    .map(item => item.project)
}

const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  web: 'Web',
  mobile: 'Mobile',
  research: 'Research',
  game: 'Game',
}

/** The filter's categories with their counts, the largest first; empty categories are left out */
export function projectCategories(projects: readonly Project[]): { category: ProjectCategory, label: string, count: number }[] {
  return (Object.keys(CATEGORY_LABELS) as ProjectCategory[])
    .map(category => ({
      category,
      label: CATEGORY_LABELS[category],
      count: projects.filter(p => p.category === category).length,
    }))
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count)
}
