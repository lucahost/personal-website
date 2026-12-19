/**
 * The project data (src/constants/projects.ts) as the new site's pages use it.
 *
 * Beware `project.image`: typed as a string for the SPA, but under Astro an image import is an
 * ImageMetadata object (`.src`, `.width`, …). The rows don't show images; whatever page does
 * should settle the type first.
 * @module site/lib/projects
 */

import type { Project } from '../../src/types'
import { HOME_PROJECT_IDS, PROJECTS_DATA } from '../../src/constants/projects'

/** Where a project's row links to: the live site, else the repository, else nowhere */
export function projectUrl(project: Project): string | undefined {
  return project.liveUrl ?? project.githubUrl
}

/** The home page's projects, in HOME_PROJECT_IDS order. An unknown id fails the build. */
export const HOME_PROJECTS: readonly Project[] = HOME_PROJECT_IDS.map((id) => {
  const project = PROJECTS_DATA.find(p => p.id === id)
  if (!project)
    throw new Error(`HOME_PROJECT_IDS: no project with the id "${id}" in PROJECTS_DATA`)
  return project
})
