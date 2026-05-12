import { isFeatureEnabled, setFeatureEnabled } from '../core/settings/settings'
import { debugLog, debugWarn } from '../core/utils/debug'
import { locationDetectionFeature } from '../features/location-detection'
import type { ExtensionMessage } from '../core/messaging/messages'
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
    case 'settings.get':
      return {
        locationDetectionEnabled: await isFeatureEnabled(
          locationDetectionFeature.id,
          locationDetectionFeature.defaultEnabled,
        ),
      }
    case 'settings.update':
      await setFeatureEnabled(message.payload.featureId, message.payload.enabled)
      if (
        message.payload.featureId === locationDetectionFeature.id &&
        !message.payload.enabled
      ) {
        clearQueuedLocationRequests()
      }
      return { ok: true }
    case 'feature.enable':
      await setFeatureEnabled(message.payload.featureId, true)
      return { ok: true }
    case 'feature.disable':
      await setFeatureEnabled(message.payload.featureId, false)
      if (message.payload.featureId === locationDetectionFeature.id) {
        clearQueuedLocationRequests()
      }
      return { ok: true }
    case 'location.detect': {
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
    case 'location.retry':
      return {
        ok: true,
        result: await detectLocation(message.payload.handle, {
          baseUrl: message.payload.baseUrl,
          bypassFailedCache: true,
        }),
      }
  }
}
