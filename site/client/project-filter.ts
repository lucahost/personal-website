/**
 * The projects page's category filter. The buttons are hidden in the HTML and shown here, so
 * without JavaScript there is no filter that can't work and every row shows.
 * @module site/client/project-filter
 */

const group = document.querySelector<HTMLElement>('[data-project-filter]')

if (group) {
  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button[data-filter]'))
  const rows = Array.from(document.querySelectorAll<HTMLElement>('li[data-category]'))

  group.addEventListener('click', (event) => {
    if (!(event.target instanceof Element))
      return
    const pressed = event.target.closest<HTMLButtonElement>('button[data-filter]')
    const category = pressed?.dataset.filter
    if (!category)
      return
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button === pressed))
    for (const row of rows)
      row.hidden = category !== 'all' && row.dataset.category !== category
    // The wide layout shows a year once per run of rows: redo the runs for the rows now showing
    let previous: string | undefined
    for (const row of rows.filter(item => !item.hidden)) {
      row.toggleAttribute('data-year-repeat', row.dataset.year === previous)
      previous = row.dataset.year
    }
  })

  group.hidden = false
}
