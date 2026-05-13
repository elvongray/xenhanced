# Xenhanced

Xenhanced is an open-source Chrome extension for Twitter/X. The MVP is focused
on detecting a tweet author's inferred location from their Twitter/X `/about`
page and displaying that location inline inside tweets.

The extension currently targets desktop Chrome only and only runs on:

```txt
https://x.com/*
https://twitter.com/*
```

## Current Status

Implemented so far:

- Chrome Extension Manifest V3 scaffold
- React + TypeScript popup
- TailwindCSS styling for the popup
- Plain scoped CSS for injected Twitter/X badges
- Feature toggle stored in `chrome.storage.local`
- Background service worker message router
- Typed message constants and response types
- Shared in-memory session cache with TTL and size limit
- Shared FIFO request queue with 5 concurrent requests
- Content script tweet detection with `MutationObserver`
- Viewport-gated tweet processing with `IntersectionObserver`
- Author handle extraction from `div[data-testid="User-Name"]`
- Location badge loading, success, unavailable, and retry states
- Background `/about` page fetch and isolated parser
- Debug logging controlled by `VITE_DEBUG=true`
- i18n message structure under `_locales/en/messages.json`

Still needs live validation:

- Exact Twitter/X `/about` HTML selector for detected location
- Badge placement across all Twitter/X surfaces
- Manual testing on authenticated X/Twitter pages

## Requirements

- Bun
- Node 20+ recommended
- Chrome desktop

This repo has been verified with Node 24 via nvm:

```bash
PATH=/Users/elvongray/.nvm/versions/node/v24.15.0/bin:$PATH bun run build
```

If your default `node` is old, TypeScript/Vite may fail before the project code
runs.

## Setup

Install dependencies:

```bash
bun install
```

Build the extension:

```bash
bun run build
```

Run lint:

```bash
bun run lint
```

## Load Unpacked In Chrome

1. Build the project with `bun run build`.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Click `Load unpacked`.
5. Select the `dist/` directory.
6. Visit `https://x.com` or `https://twitter.com`.

After every rebuild, reload the unpacked extension from `chrome://extensions`.

## Debugging

Debug mode is controlled at build time:

```env
VITE_DEBUG=true
```

Content script logs appear in the Twitter/X page DevTools console.

Background service worker logs appear here:

```txt
chrome://extensions
  -> Xenhanced
  -> service worker
  -> Inspect
```

Useful console filter:

```txt
Xenhanced
```

The `/about` fetch logs are emitted from the background service worker with the
scope:

```txt
[Xenhanced:location-text]
```

## Project Structure

```txt
public/
  manifest.json
  _locales/en/messages.json

src/
  background/
    index.ts

  content/
    index.ts

  core/
    cache/
    feature-system/
    messaging/
    queue/
    settings/
    twitter/
    utils/

  features/
    location-detection/
      background/
      content/
      shared/

  App.tsx
  main.tsx
  index.css
```

For a visual walkthrough of the runtime flow, see
[ARCHITECTURE.md](./ARCHITECTURE.md).

## Architecture Summary

The popup manages the feature toggle and writes to `chrome.storage.local`.

The content script runs only on Twitter/X pages. It watches for tweet DOM nodes,
extracts the author handle, waits until tweets are near the viewport, then sends
a `location.detect` message to the background service worker.

The background service worker handles shared state, request queuing, cache
lookups, `/about` page fetching, and parsing. Results are returned to the
content script, which renders the location badge.

## Badge States

```txt
Detecting location...
```

Shown while the content script waits for the background result.

```txt
🇳🇬 Nigeria
```

Shown when a location is detected. Country flags are added only for known
country names.

```txt
Unable to detect location ↻
```

Shown when no location is found. The retry button bypasses failed-cache results.

```txt
Location unavailable
```

Shown when fetching or parsing fails.

## Notes

- TailwindCSS is used only for the popup UI.
- Injected Twitter/X UI uses plain scoped CSS.
- The cache is memory-only and resets when the background service worker session
  ends.
- No backend, analytics, accounts, hidden tabs, iframes, or external APIs are
  used.
