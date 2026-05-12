const FEATURE_KEY_PREFIX = 'features.'

export async function isFeatureEnabled(
  featureId: string,
  defaultEnabled: boolean,
) {
  const key = `${FEATURE_KEY_PREFIX}${featureId}.enabled`
  const result = await chrome.storage.local.get<Record<string, unknown>>({
    [key]: defaultEnabled,
  })

  return result[key] === true
}

export async function setFeatureEnabled(featureId: string, enabled: boolean) {
  await chrome.storage.local.set({
    [`${FEATURE_KEY_PREFIX}${featureId}.enabled`]: enabled,
  })
}
