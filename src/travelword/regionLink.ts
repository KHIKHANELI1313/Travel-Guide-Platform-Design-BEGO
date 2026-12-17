import { REGIONS, type RegionId } from "./regions"

// Every region has its own page address (#region=adjara), so the browser's Back button, a reload and a shared link
// all lead to that region.

export const regionHash = (id: RegionId) => `#region=${id}`

/** the region the address points at, if it points at one */
export function regionFromHash(): RegionId | null {
  const id = window.location.hash.replace("#region=", "")
  return window.location.hash.startsWith("#region=") ? REGIONS.find((r) => r.id === id)?.id ?? null : null
}

/** leaving a region's page: the address loses the region, and Back still returns to it */
export function dropRegionHash() {
  if (regionFromHash()) window.history.pushState(null, "", window.location.pathname + window.location.search)
}
