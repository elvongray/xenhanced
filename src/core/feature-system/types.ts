export type FeatureModule = {
  id: string
  name: string
  description?: string
  defaultEnabled: boolean
  content?: {
    init(ctx: ContentFeatureContext): void | Promise<void>
    cleanup(ctx: ContentFeatureContext): void | Promise<void>
  }
  background?: {
    init(ctx: BackgroundFeatureContext): void | Promise<void>
    cleanup(ctx: BackgroundFeatureContext): void | Promise<void>
  }
}

export type ContentFeatureContext = {
  isEnabled(featureId: string): Promise<boolean>
}

export type BackgroundFeatureContext = {
  isEnabled(featureId: string): Promise<boolean>
}
