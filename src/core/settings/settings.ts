const FEATURE_KEY_PREFIX = 'features.'

export function getFeatureEnabledStorageKey(featureId: string) {
  return `${FEATURE_KEY_PREFIX}${featureId}.enabled`
}

export async function isFeatureEnabled(
  featureId: string,
  defaultEnabled: boolean,
) {
  const key = getFeatureEnabledStorageKey(featureId)
  const result = await chrome.storage.local.get<Record<string, unknown>>({
    [key]: defaultEnabled,
  })

  return result[key] === true
}

export async function setFeatureEnabled(featureId: string, enabled: boolean) {
  await chrome.storage.local.set({
    [getFeatureEnabledStorageKey(featureId)]: enabled,
  })
}
