import type { LocationDetectionResult } from '../../features/location-detection/shared/types'

export const MESSAGE_TYPES = {
  locationDetect: 'location.detect',
  locationRetry: 'location.retry',
  settingsGet: 'settings.get',
  settingsUpdate: 'settings.update',
  featureEnable: 'feature.enable',
  featureDisable: 'feature.disable',
} as const

export type LocationDetectMessage = {
  type: typeof MESSAGE_TYPES.locationDetect
  payload: {
    handle: string
    bypassFailedCache?: boolean
    baseUrl?: string
  }
}

export type LocationRetryMessage = {
  type: typeof MESSAGE_TYPES.locationRetry
  payload: {
    handle: string
    baseUrl?: string
  }
}

export type SettingsGetMessage = {
  type: typeof MESSAGE_TYPES.settingsGet
}

export type SettingsUpdateMessage = {
  type: typeof MESSAGE_TYPES.settingsUpdate
  payload: {
    featureId: string
    enabled: boolean
  }
}

export type FeatureEnableMessage = {
  type: typeof MESSAGE_TYPES.featureEnable
  payload: {
    featureId: string
  }
}

export type FeatureDisableMessage = {
  type: typeof MESSAGE_TYPES.featureDisable
  payload: {
    featureId: string
  }
}

export type ExtensionMessage =
  | LocationDetectMessage
  | LocationRetryMessage
  | SettingsGetMessage
  | SettingsUpdateMessage
  | FeatureEnableMessage
  | FeatureDisableMessage

export type SettingsResponse = {
  locationDetectionEnabled: boolean
}

export type LocationDetectionResponse = {
  ok: true
  result: LocationDetectionResult
}

export type ErrorResponse = {
  ok: false
  error: string
}

export type MessageResponse =
  | SettingsResponse
  | LocationDetectionResponse
  | ErrorResponse
  | {
      ok: true
    }
