type PackageInfo = {
  id: string
  name: string
  price: number | string
}

type OptimizelyEvent = {
  type: 'event'
  eventName: string
  properties: Record<string, string | number>
}

declare global {
  interface Window {
    optimizely?: OptimizelyEvent[]
  }
}

export function trackOptimizelyPackageSelection(
  pkg: PackageInfo,
  buttonText: string,
) {
  if (typeof window === 'undefined') return

  window.optimizely = window.optimizely || []

  window.optimizely.push({
    type: 'event',
    eventName: 'package_selection_click',
    properties: {
      URL: window.location.href,
      Text: buttonText,
      package_name: pkg.name,
      package_price: Number(pkg.price),
      package_id: String(pkg.id),
    },
  })
}
