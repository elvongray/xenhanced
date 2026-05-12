export type LocationDetectionResult =
  | {
      status: 'success'
      handle: string
      locationText: string
      aboutUrl: string
    }
  | {
      status: 'not_found'
      handle: string
      aboutUrl: string
    }
  | {
      status: 'unavailable'
      handle: string
      aboutUrl: string
      reason: string
    }

export type LocationCacheValue = LocationDetectionResult
