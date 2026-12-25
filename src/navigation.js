// Use a single Tab stop per control group. Moving the focus does not change the reading.
const groupSelector = '[role="toolbar"], [role="tablist"]'

export function setTabStops() {
  for (const group of document.querySelectorAll(groupSelector)) {
    const buttons = group.querySelectorAll('button')
    const current = group.querySelector('[aria-pressed="true"], [aria-selected="true"]') || buttons[0]
    for (const button of buttons) button.tabIndex = button === current ? 0 : -1
  }
}

function nextButton(buttons, current, key) {
  const index = buttons.indexOf(current)
  const forward = key === 'ArrowRight' || key === 'ArrowDown'
  if (key === 'Home') return buttons[0]
  if (key === 'End') return buttons.at(-1)
  if (current.classList.contains('cell')) {
    // The palace order runs around the perimeter. Skip the non-interactive centre.
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight'
    const fixed = horizontal ? 'gridRow' : 'gridColumn'
    const axis = horizontal ? 'gridColumn' : 'gridRow'
    const line = buttons
      .filter((button) => button.style[fixed] === current.style[fixed])
      .sort((a, b) => a.style[axis] - b.style[axis])
    return line[(line.indexOf(current) + (forward ? 1 : -1) + line.length) % line.length]
  }
  const vertical = key === 'ArrowUp' || key === 'ArrowDown'
  const columns = buttons.filter((button) => button.offsetTop === buttons[0].offsetTop).length
  const step = vertical && columns < buttons.length ? columns : 1
  const next = index + (forward ? step : -step)
  if (step > 1 && (next < 0 || next >= buttons.length)) return current
  return buttons[(next + buttons.length) % buttons.length]
}

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
  const group = event.target.closest(groupSelector)
  if (!group || !event.target.matches('button')) return
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const buttons = [...group.querySelectorAll('button')]
  const target = nextButton(buttons, event.target, event.key)
  for (const button of buttons) button.tabIndex = button === target ? 0 : -1
  target.focus()
})

export function scrollToSection(id) {
  const section = document.getElementById(id)
  if (!section) return
  const target = section.querySelector('[role="tab"][aria-selected="true"]') || section
  if (target === section) target.tabIndex = -1
  target.focus({ preventScroll: true })
  section.scrollIntoView({ block: 'start' })
}

// The reading order changes with the topic. Follow the actual section positions.
export function updateShortcut() {
  const nav = document.querySelector('.shortcut')
  if (!nav) return
  const { top, bottom } = nav.getBoundingClientRect()
  let current
  // The first section's scroll margin can leave the shortcut just below the top.
  if (top <= 24) {
    for (const card of document.querySelectorAll('article > .card[id]')) {
      if (card.getBoundingClientRect().top > bottom + 24) break
      current = card.id
    }
  }
  const previous = nav.querySelector('[aria-current]')
  const next = current ? nav.querySelector(`[data-do="scroll.${current}"]`) : null
  if (previous === next) return
  previous?.removeAttribute('aria-current')
  next?.setAttribute('aria-current', 'location')
}

document.addEventListener('scroll', updateShortcut, { passive: true })
