let countryNameToFlag: Map<string, string> | undefined

export function formatLocationText(locationText: string) {
  const flag = getFlagForCountryName(locationText)
  return flag ? `${flag} ${locationText}` : locationText
}

function getFlagForCountryName(countryName: string) {
  const countries = getCountryNameToFlagMap()
  return countries.get(countryName)
}

function getCountryNameToFlagMap() {
  if (countryNameToFlag) {
    return countryNameToFlag
  }

  countryNameToFlag = new Map()

  if (!('DisplayNames' in Intl) || !('supportedValuesOf' in Intl)) {
    return countryNameToFlag
  }

  const displayNames = new Intl.DisplayNames(['en'], { type: 'region' })
  const supportedValuesOf = Intl.supportedValuesOf as (key: string) => string[]
  const regionCodes = supportedValuesOf('region')

  for (const regionCode of regionCodes) {
    const countryName = displayNames.of(regionCode)

    if (!countryName || regionCode.length !== 2) {
      continue
    }

    countryNameToFlag.set(countryName, getFlagEmoji(regionCode))
  }

  return countryNameToFlag
}

function getFlagEmoji(regionCode: string) {
  return [...regionCode.toUpperCase()]
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join('')
}
