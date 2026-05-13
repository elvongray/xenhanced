import { isFeatureEnabled, setFeatureEnabled } from '../core/settings/settings'
import { debugLog, debugWarn } from '../core/utils/debug'
import { locationDetectionFeature } from '../features/location-detection'
import {
  MESSAGE_TYPES,
  type ExtensionMessage,
} from '../core/messaging/messages'
import {
  clearQueuedLocationRequests,
  detectLocation,
} from '../features/location-detection/background/location-service'

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  void handleMessage(message as ExtensionMessage)
    .then(sendResponse)
    .catch((error: unknown) => {
      debugWarn('background', 'Message handler failed', error)
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    })

  return true
})

async function handleMessage(message: ExtensionMessage) {
  debugLog('background', 'Received message', message)

  switch (message.type) {
    case MESSAGE_TYPES.settingsGet:
      return {
        locationDetectionEnabled: await isFeatureEnabled(
          locationDetectionFeature.id,
          locationDetectionFeature.defaultEnabled,
        ),
      }
    case MESSAGE_TYPES.settingsUpdate:
      await setFeatureEnabled(message.payload.featureId, message.payload.enabled)
      if (
        message.payload.featureId === locationDetectionFeature.id &&
        !message.payload.enabled
      ) {
        clearQueuedLocationRequests()
      }
      return { ok: true }
    case MESSAGE_TYPES.featureEnable:
      await setFeatureEnabled(message.payload.featureId, true)
      return { ok: true }
    case MESSAGE_TYPES.featureDisable:
      await setFeatureEnabled(message.payload.featureId, false)
      if (message.payload.featureId === locationDetectionFeature.id) {
        clearQueuedLocationRequests()
      }
      return { ok: true }
    case MESSAGE_TYPES.locationDetect: {
      const enabled = await isFeatureEnabled(
        locationDetectionFeature.id,
        locationDetectionFeature.defaultEnabled,
      )

      if (!enabled) {
        return {
          ok: false,
          error: 'Location detection is disabled.',
        }
      }

      return {
        ok: true,
        result: await detectLocation(message.payload.handle, {
          baseUrl: message.payload.baseUrl,
          bypassFailedCache: message.payload.bypassFailedCache,
        }),
      }
    }
    case MESSAGE_TYPES.locationRetry:
      return {
        ok: true,
        result: await detectLocation(message.payload.handle, {
          baseUrl: message.payload.baseUrl,
          bypassFailedCache: true,
        }),
      }
  }
}
