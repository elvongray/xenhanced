import { getFeatureEnabledStorageKey } from '../core/settings/settings'
import { debugLog } from '../core/utils/debug'
import { LOCATION_FEATURE_ID } from '../features/location-detection/shared/constants'
import {
  cleanupLocationDetectionContent,
  initLocationDetectionContent,
} from '../features/location-detection/content/location-content'
import {
  MESSAGE_TYPES,
  type SettingsResponse,
} from '../core/messaging/messages'
import { sendMessage } from '../core/messaging/send-message'

debugLog('content', 'Content script loaded')

const locationFeatureStorageKey = getFeatureEnabledStorageKey(LOCATION_FEATURE_ID)

void syncLocationFeatureState()

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !(locationFeatureStorageKey in changes)) {
    return
  }

  if (changes[locationFeatureStorageKey].newValue === false) {
    cleanupLocationDetectionContent()
    return
  }

  initLocationDetectionContent()
})

async function syncLocationFeatureState() {
  const settings = await sendMessage<SettingsResponse>({
    type: MESSAGE_TYPES.settingsGet,
  })

  if (settings.locationDetectionEnabled) {
    initLocationDetectionContent()
  }
}
