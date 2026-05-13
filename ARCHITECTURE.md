# Xenhanced Architecture

This document maps the current MVP code paths. It focuses on how the popup,
content script, background service worker, cache, queue, and location feature
work together.

## High-Level Runtime

```txt
Chrome
  |
  | loads extension from dist/
  v
+---------------------+        +------------------------+
| Popup UI            |        | Content Script         |
| src/App.tsx         |        | src/content/index.ts   |
|                     |        |                        |
| - Feature toggle    |        | - Runs on x.com        |
| - Reads settings    |        | - Runs on twitter.com  |
| - Updates storage   |        | - Watches tweet DOM    |
+----------+----------+        +-----------+------------+
           |                               |
           | chrome.runtime.sendMessage    | chrome.runtime.sendMessage
           | chrome.storage.local          |
           v                               v
        +--------------------------------------+
        | Background Service Worker            |
        | src/background/index.ts              |
        |                                      |
        | - Message router                     |
        | - Feature settings                   |
        | - Location detect/retry              |
        | - Fetches /{handle}/about            |
        +------------------+-------------------+
                           |
                           v
        +--------------------------------------+
        | Shared Runtime Infrastructure        |
        |                                      |
        | src/core/cache/session-cache.ts      |
        | src/core/queue/request-queue.ts      |
        | src/core/messaging/messages.ts       |
        +--------------------------------------+
```

## Extension Entry Points

```txt
public/manifest.json
  |
  +--> action.default_popup: index.html
  |       |
  |       +--> src/main.tsx
  |             |
  |             +--> src/App.tsx
  |
  +--> background.service_worker: assets/background.js
  |       |
  |       +--> src/background/index.ts
  |
  +--> content_scripts[].js: assets/content.js
          |
          +--> src/content/index.ts
```

## Popup Toggle Flow

```txt
User opens popup
  |
  v
src/App.tsx
  |
  | sends MESSAGE_TYPES.settingsGet
  v
src/background/index.ts
  |
  | reads chrome.storage.local
  v
returns { locationDetectionEnabled }
  |
  v
Popup renders toggle state


User toggles Location Detection
  |
  v
src/App.tsx
  |
  | sends MESSAGE_TYPES.settingsUpdate
  v
src/background/index.ts
  |
  | writes chrome.storage.local
  | clears queued location requests if disabled
  v
Content scripts hear chrome.storage.onChanged
  |
  +--> enabled: initLocationDetectionContent()
  |
  +--> disabled: cleanupLocationDetectionContent()
```

## Content Script Tweet Flow

```txt
src/content/index.ts
  |
  | asks background for settings
  v
Location Detection enabled?
  |
  +-- no --> stop
  |
  +-- yes
       |
       v
src/features/location-detection/content/location-content.ts
  |
  +--> ensureStylesInjected()
  |
  +--> MutationObserver
  |      watches for newly rendered tweets
  |
  +--> IntersectionObserver
         processes tweets near viewport only
```

Tweet processing:

```txt
New DOM node appears
  |
  v
observeTweetsInNode(node)
  |
  | finds article[data-testid="tweet"]
  v
observeTweet(tweet)
  |
  | extracts handle from div[data-testid="User-Name"]
  | marks tweet with data-xenhanced-location-status="queued"
  v
IntersectionObserver watches tweet
  |
  v
Tweet enters prefetch viewport margin
  |
  v
processTweet(tweet)
  |
  +--> render loading badge
  |
  +--> send MESSAGE_TYPES.locationDetect
```

## Location Detection Message Flow

```txt
Content script
  |
  | MESSAGE_TYPES.locationDetect
  | payload: { handle, baseUrl }
  v
Background message router
src/background/index.ts
  |
  | checks feature is enabled
  v
Location service
src/features/location-detection/background/location-service.ts
  |
  +--> check session cache
  |
  +--> enqueue fetch if cache miss
  |
  v
Shared request queue
src/core/queue/shared-request-queue.ts
  |
  | max 5 active requests
  v
fetch https://x.com/{handle}/about
  |
  v
About page parser
src/features/location-detection/background/about-page-parser.ts
  |
  +--> success: returns location text
  |
  +--> no match: returns not_found
  |
  +--> parser/fetch issue: returns unavailable
  |
  v
Cache result
  |
  +--> success TTL: 60 minutes
  |
  +--> failure TTL: 5 minutes
  |
  v
Return result to content script
  |
  v
Render badge
```

## Badge States

```txt
processTweet()
  |
  +--> loading
  |      "Detecting location..."
  |
  +--> success
  |      "🇳🇬 Nigeria" or exact detected text
  |      click opens /{handle}/about
  |
  +--> not_found
  |      "Unable to detect location ↻"
  |      retry sends MESSAGE_TYPES.locationRetry
  |
  +--> unavailable
         "Location unavailable"
         indicates fetch/parser/system failure
```

## Important Files

```txt
src/App.tsx
  Popup UI and feature toggle.

src/content/index.ts
  Content entrypoint. Starts/stops location detection based on settings.

src/background/index.ts
  Background message router.

src/core/messaging/messages.ts
  Runtime message constants and TypeScript message types.

src/core/settings/settings.ts
  chrome.storage.local helpers for feature enable/disable state.

src/core/cache/session-cache.ts
  In-memory namespaced TTL cache.

src/core/queue/request-queue.ts
  FIFO request queue with concurrency control.

src/features/location-detection/content/location-content.ts
  Tweet observation, viewport processing, and location request trigger.

src/features/location-detection/content/handle-extraction.ts
  Extracts author handle from the tweet user-name container.

src/features/location-detection/content/badge.ts
  Injects scoped CSS and renders badge states.

src/features/location-detection/background/location-service.ts
  Fetches /about pages, uses cache and queue, returns location results.

src/features/location-detection/background/about-page-parser.ts
  Parses returned /about HTML for location text.
```

## Where To Debug

```txt
Content script logs
  |
  v
Open DevTools on x.com/twitter.com page
Filter: Xenhanced
Enable Verbose logs for console.debug


Background logs
  |
  v
chrome://extensions
  -> Xenhanced
  -> service worker Inspect
Filter: Xenhanced
```

## Current Runtime Caveat

The exact `/about` page selector is still an implementation discovery item.
The parser is intentionally isolated so it can be adjusted after inspecting
real authenticated X/Twitter `/about` HTML.
