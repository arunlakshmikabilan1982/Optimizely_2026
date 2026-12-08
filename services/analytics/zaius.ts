type ZaiusEventProperties = Record<string, string | number | boolean>

export function trackZaiusEvent(
  eventType: string,
  properties?: ZaiusEventProperties
) {
  if (typeof window === 'undefined') return

  if (typeof window.zaius?.event !== 'function') {
    console.warn('The Zaius event API is unavailable.')
    return
  }

  window.zaius.event(eventType, properties)
}


