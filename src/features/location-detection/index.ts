import type { FeatureModule } from '../../core/feature-system/types'
import { LOCATION_FEATURE_ID } from './shared/constants'

export const locationDetectionFeature: FeatureModule = {
  id: LOCATION_FEATURE_ID,
  name: 'Location Detection',
  description: 'Display inferred user locations directly inside tweets.',
  defaultEnabled: true,
}
