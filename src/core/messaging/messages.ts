export type LocationDetectMessage = {
  type: 'location.detect'
  payload: {
    handle: string
    bypassFailedCache?: boolean
  }
}

export type LocationRetryMessage = {
  type: 'location.retry'
  payload: {
    handle: string
  }
}

export type SettingsGetMessage = {
  type: 'settings.get'
}

export type SettingsUpdateMessage = {
  type: 'settings.update'
  payload: {
    featureId: string
    enabled: boolean
  }
}

export type FeatureEnableMessage = {
  type: 'feature.enable'
  payload: {
    featureId: string
  }
}

export type FeatureDisableMessage = {
  type: 'feature.disable'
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

export type MessageResponse =
  | SettingsResponse
  | {
      ok: boolean
      error?: string
    }
