const prefix = 'purple:birth:v1:'
const keys = ['name', 'gender', 'calendar', 'y', 'm', 'd', 'leap', 'format', 'slot', 'hr', 'min']

export function profilesOnDevice() {
  const profiles = []
  try {
    for (const id of Object.keys(localStorage).filter((key) => key.startsWith(prefix)).sort().reverse()) {
      try {
        const data = JSON.parse(localStorage.getItem(id))
        if (typeof data?.name === 'string') profiles.push({ id, data })
      } catch {
        // Ignore an unreadable entry without hiding the other profiles.
      }
    }
  } catch {
    // Storage may be disabled. Unsaved charts still work.
  }
  return profiles
}

export function storeBirth(data, id = prefix + Date.now()) {
  localStorage.setItem(id, JSON.stringify(data, keys))
  return id
}

export function fillBirth(form, data) {
  for (const key of keys) {
    const field = form.elements.namedItem(key)
    if (key === 'leap') field.checked = data.leap === 'on'
    else field.value = data[key] ?? ''
  }
}
