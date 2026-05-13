import { useEffect, useState } from 'react'
import { sendMessage } from './core/messaging/send-message'
import {
  MESSAGE_TYPES,
  type SettingsResponse,
} from './core/messaging/messages'
import { LOCATION_FEATURE_ID } from './features/location-detection/shared/constants'

function App() {
  const [isExtensionContext] = useState(
    () => typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id),
  )
  const [enabled, setEnabled] = useState(true)
  const [loading, setLoading] = useState(isExtensionContext)

  useEffect(() => {
    if (!isExtensionContext) {
      return
    }

    void sendMessage<SettingsResponse>({ type: MESSAGE_TYPES.settingsGet })
      .then((settings) => {
        setEnabled(settings.locationDetectionEnabled)
      })
      .finally(() => setLoading(false))
  }, [isExtensionContext])

  async function updateLocationDetection(nextEnabled: boolean) {
    setEnabled(nextEnabled)

    if (!isExtensionContext) {
      return
    }

    await sendMessage({
      type: MESSAGE_TYPES.settingsUpdate,
      payload: {
        featureId: LOCATION_FEATURE_ID,
        enabled: nextEnabled,
      },
    })
  }

  return (
    <main className="box-border w-80 bg-white p-4 text-[#0f1419]">
      <header className="flex items-center gap-3 border-b border-[#eff3f4] pb-4">
        <div
          className="grid size-9 place-items-center rounded-lg bg-[#0f1419] font-bold text-white"
          aria-hidden="true"
        >
          X
        </div>
        <div>
          <h1 className="m-0 text-[15px] font-bold text-[#0f1419]">
            Xenhanced
          </h1>
          <p className="mt-0.5 mb-0 text-[13px] text-[#536471]">
            Twitter/X enhancement modules
          </p>
        </div>
      </header>

      <section
        className="flex items-center justify-between gap-4 pt-4"
        aria-busy={loading}
      >
        <div>
          <h2 className="m-0 text-[15px] font-bold text-[#0f1419]">
            Location Detection
          </h2>
          <p className="mt-0.5 mb-0 text-[13px] text-[#536471]">
            Show inferred user locations inside tweets.
          </p>
        </div>
        <label className="inline-flex cursor-pointer">
          <input
            className="peer sr-only"
            type="checkbox"
            checked={enabled}
            disabled={loading}
            onChange={(event) =>
              void updateLocationDetection(event.target.checked)
            }
          />
          <span className="flex h-6 w-11 items-center rounded-full bg-[#cfd9de] p-0.5 transition after:block after:size-5 after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(15,20,25,0.24)] after:transition-transform peer-checked:bg-[#1d9bf0] peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1d9bf0] peer-disabled:opacity-60" />
        </label>
      </section>

      {!isExtensionContext && (
        <p className="mt-4 border-t border-[#eff3f4] pt-3 text-[13px] text-[#536471]">
          Popup preview mode. Load the built extension in Chrome to use storage.
        </p>
      )}
    </main>
  )
}

export default App
