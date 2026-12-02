'use client';

import { useEffect, useRef } from 'react';
import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import { analyticsEnabled, posthogConfig } from './config';

/** Only these hostnames may send analytics; previews, localhost and aliases never do. */
const PROD_HOSTS = ['our-ai-web.vercel.app'];

/** `?ph_internal=1` marks this browser as internal, `?ph_internal=0` clears it. */
function readInternalFlag(): string | null {
  try {
    const param = new URLSearchParams(window.location.search).get('ph_internal');
    if (param === '1') window.localStorage.setItem('ph_internal', '1');
    else if (param === '0') window.localStorage.removeItem('ph_internal');
    return window.localStorage.getItem('ph_internal');
  } catch {
    return null;
  }
}

/**
 * Initializes PostHog on the client: privacy-light pageviews only, through the
 * same-origin /ingest proxy. The key is read at build time from
 * NEXT_PUBLIC_POSTHOG_KEY; with no key, or off the production hostname, nothing
 * is initialized and no request is made.
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const initialized = useRef(false);
  useEffect(() => {
    if (!analyticsEnabled || initialized.current) return;
    if (!PROD_HOSTS.includes(window.location.hostname)) return;
    initialized.current = true;
    const flag = readInternalFlag();
    posthog.init(posthogConfig.key, {
      api_host: '/ingest',
      ui_host: 'https://us.posthog.com',
      capture_pageview: 'history_change',
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
      disable_surveys: true,
      capture_performance: false,
      opt_out_useragent_filter: true,
      persistence: 'localStorage+cookie',
    });
    posthog.register({ is_internal: flag === '1', site: 'our-ai-web' });
  }, []);

  if (!analyticsEnabled) return <>{children}</>;

  return <PHProvider client={posthog}>{children}</PHProvider>;
}
