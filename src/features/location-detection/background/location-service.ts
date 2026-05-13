import { SessionCache } from '../../../core/cache/session-cache';
import { sharedRequestQueue } from '../../../core/queue/shared-request-queue';
import { getAboutPageUrl } from '../../../core/twitter/urls';
import { debugLog, debugWarn } from '../../../core/utils/debug';
import {
  LOCATION_CACHE_MAX_ENTRIES,
  LOCATION_CACHE_TTL_MS,
  LOCATION_FEATURE_ID,
} from '../shared/constants';
import type {
  LocationCacheValue,
  LocationDetectionResult,
} from '../shared/types';
import { parseLocationFromAboutPage } from './about-page-parser';

const locationCache = new SessionCache<LocationCacheValue>({
  namespace: LOCATION_FEATURE_ID,
  maxEntries: LOCATION_CACHE_MAX_ENTRIES,
});

export function clearQueuedLocationRequests() {
  sharedRequestQueue.clear();
}

export async function detectLocation(
  handle: string,
  options: {
    bypassFailedCache?: boolean;
    baseUrl?: string;
  } = {},
) {
  const cachedResult = locationCache.get(handle);

  if (
    cachedResult &&
    (!options.bypassFailedCache || cachedResult.status === 'success')
  ) {
    debugLog('location-background', 'Cache hit', {
      handle,
      status: cachedResult.status,
    });
    return cachedResult;
  }

  // Retry should ignore cached failures, but successful detections stay valid.
  if (options.bypassFailedCache && cachedResult) {
    locationCache.delete(handle);
  }

  debugLog('location-background', 'Queueing location request', {
    handle,
    queued: sharedRequestQueue.size,
    active: sharedRequestQueue.active,
  });

  return sharedRequestQueue.enqueue(() =>
    fetchAndCacheLocation(handle, options.baseUrl),
  );
}

async function fetchAndCacheLocation(handle: string, baseUrl?: string) {
  const aboutUrl = getAboutPageUrl(handle, baseUrl);

  try {
    debugLog('location-background', 'Fetching about page', {
      handle,
      aboutUrl,
    });

    const response = await fetch(aboutUrl, {
      credentials: 'include',
      redirect: 'follow',
    });

    if (!response.ok) {
      const result: LocationDetectionResult = {
        status: 'unavailable',
        handle,
        aboutUrl,
        reason: `About page request failed with ${response.status}.`,
      };
      cacheFailure(handle, result);
      return result;
    }

    const html = await response.text();
    debugLog('location-text', 'Fetched about page HTML', {
      aboutUrl,
      finalUrl: response.url,
      htmlLength: html.length,
      htmlPreview: html.slice(0, 2000),
    });
    const locationText = parseLocationFromAboutPage(html);
    debugLog('location-text', 'Parsed about page location', {
      locationText,
    });

    if (!locationText) {
      const result: LocationDetectionResult = {
        status: 'not_found',
        handle,
        aboutUrl,
      };
      cacheFailure(handle, result);
      return result;
    }

    const result: LocationDetectionResult = {
      status: 'success',
      handle,
      aboutUrl,
      locationText,
    };
    locationCache.set(handle, result, LOCATION_CACHE_TTL_MS.success);
    return result;
  } catch (error) {
    debugWarn('location-background', 'Location fetch or parse failed', {
      handle,
      error,
    });

    const result: LocationDetectionResult = {
      status: 'unavailable',
      handle,
      aboutUrl,
      reason:
        error instanceof Error ? error.message : 'Unknown parser failure.',
    };
    cacheFailure(handle, result);
    return result;
  }
}

function cacheFailure(handle: string, result: LocationDetectionResult) {
  // Failures use a short TTL so transient X/parser issues can recover quickly.
  locationCache.set(handle, result, LOCATION_CACHE_TTL_MS.failure);
}
