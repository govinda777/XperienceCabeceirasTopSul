'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { Cookie, ShieldCheck } from 'lucide-react';

export interface ConsentPreferences {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = 'cts_cookie_consent_v1';
const ATTRIBUTION_STORAGE_KEY = 'cts_utm_attribution_v1';
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || '';
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || '';
const OPENAI_PIXEL_ID = process.env.NEXT_PUBLIC_OPENAI_PIXEL_ID || '';
const PRIVATE_ROUTE_PREFIXES = ['/interno', '/admin', '/studio'];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    oaiq?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

function readStoredConsent(): ConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ConsentPreferences;
  } catch {
    return null;
  }
}

function updateGtagConsent(prefs: ConsentPreferences) {
  if (typeof window === 'undefined' || !window.gtag) return;
  window.gtag('consent', 'update', {
    ad_storage: prefs.marketing ? 'granted' : 'denied',
    ad_user_data: prefs.marketing ? 'granted' : 'denied',
    ad_personalization: prefs.marketing ? 'granted' : 'denied',
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
  });
}

export interface AttributionParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  gclid?: string;
  fbclid?: string;
  oppref?: string;
}

export function getStoredAttribution(): AttributionParams {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AttributionParams) : {};
  } catch {
    return {};
  }
}

export function trackFunnelEvent(
  stage: 'begin_checkout' | 'view_item',
  label?: string
) {
  if (typeof window === 'undefined') return;
  const prefs = readStoredConsent();
  if (!prefs) return;

  if ((prefs.analytics || prefs.marketing) && window.gtag && (GA_ID || GOOGLE_ADS_ID)) {
    window.gtag('event', stage, { item_name: label });
  }

  if (prefs.marketing && window.fbq && META_PIXEL_ID) {
    const metaEvent = stage === 'begin_checkout' ? 'InitiateCheckout' : 'ViewContent';
    window.fbq('track', metaEvent, { content_name: label });
  }
}

export function trackLeadConversion(params: {
  eventId: string;
  regionZone?: string;
  value?: number;
}) {
  if (typeof window === 'undefined') return;
  const prefs = readStoredConsent();
  if (!prefs) return;

  if (prefs.analytics || prefs.marketing) {
    if (window.gtag && (GA_ID || GOOGLE_ADS_ID)) {
      window.gtag('event', 'generate_lead', {
        event_id: params.eventId,
        currency: 'BRL',
        value: params.value ?? 0,
        region_zone: params.regionZone,
      });
    }
  }

  if (prefs.marketing && window.fbq && META_PIXEL_ID) {
    window.fbq(
      'track',
      'Lead',
      { currency: 'BRL', value: params.value ?? 0, content_category: params.regionZone },
      { eventID: params.eventId }
    );
  }

  if (prefs.marketing && window.oaiq && OPENAI_PIXEL_ID) {
    window.oaiq('measure', 'lead_created', {
      type: 'customer_action',
      event_id: params.eventId,
      currency: 'BRL',
      value: params.value ?? 0,
      content_category: params.regionZone,
    });
  }
}

export function openCookiePreferencesModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('cts:open-cookie-settings'));
  }
}

export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      onClick={openCookiePreferencesModal}
      className="text-areia-suave/80 underline-offset-4 transition hover:text-white hover:underline"
    >
      Preferências de Cookies
    </button>
  );
}

export function ConsentAndTracking() {
  const pathname = usePathname();
  const isPrivateRoute = PRIVATE_ROUTE_PREFIXES.some((p) => pathname?.startsWith(p));
  const [consent, setConsent] = useState<ConsentPreferences | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsDraft, setAnalyticsDraft] = useState(true);
  const [marketingDraft, setMarketingDraft] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const search = new URLSearchParams(window.location.search);
      const keys: (keyof AttributionParams)[] = [
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_content',
        'utm_term',
        'gclid',
        'fbclid',
        'oppref',
      ];
      const captured: AttributionParams = {};
      for (const k of keys) {
        const val = search.get(k);
        if (val) captured[k] = val;
      }
      if (Object.keys(captured).length > 0) {
        const merged = { ...getStoredAttribution(), ...captured };
        window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(merged));
      }
    }

    const stored = readStoredConsent();
    if (stored) {
      setConsent(stored);
      setAnalyticsDraft(stored.analytics);
      setMarketingDraft(stored.marketing);
      updateGtagConsent(stored);
    } else if (!isPrivateRoute) {
      setShowBanner(true);
    }

    const handleOpen = () => {
      const current = readStoredConsent();
      if (current) {
        setAnalyticsDraft(current.analytics);
        setMarketingDraft(current.marketing);
      }
      setShowCustomize(true);
      setShowBanner(true);
    };
    window.addEventListener('cts:open-cookie-settings', handleOpen);
    return () => window.removeEventListener('cts:open-cookie-settings', handleOpen);
  }, [isPrivateRoute]);

  function savePreferences(analytics: boolean, marketing: boolean) {
    const next: ConsentPreferences = {
      essential: true,
      analytics,
      marketing,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    setConsent(next);
    setShowBanner(false);
    setShowCustomize(false);
    updateGtagConsent(next);
  }

  const primaryGtagId = GA_ID || GOOGLE_ADS_ID;
  const shouldLoadGoogle = Boolean(
    !isPrivateRoute && primaryGtagId && (consent?.analytics || consent?.marketing)
  );
  const shouldLoadMetaPixel = Boolean(!isPrivateRoute && META_PIXEL_ID && consent?.marketing);
  const shouldLoadOpenAiPixel = Boolean(!isPrivateRoute && OPENAI_PIXEL_ID && consent?.marketing);

  return (
    <>
      {!isPrivateRoute && primaryGtagId && (
        <Script id="google-consent-default" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = window.gtag || gtag;
            gtag('consent', 'default', {
              ad_storage: 'denied',
              ad_user_data: 'denied',
              ad_personalization: 'denied',
              analytics_storage: 'denied'
            });
          `}
        </Script>
      )}

      {shouldLoadGoogle && primaryGtagId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${primaryGtagId}`}
            strategy="afterInteractive"
          />
          <Script id="google-gtag-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              ${GA_ID ? `gtag('config', '${GA_ID}');` : ''}
              ${GOOGLE_ADS_ID ? `gtag('config', '${GOOGLE_ADS_ID}');` : ''}
            `}
          </Script>
        </>
      )}

      {shouldLoadMetaPixel && META_PIXEL_ID && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${META_PIXEL_ID}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}

      {shouldLoadOpenAiPixel && OPENAI_PIXEL_ID && (
        <Script id="openai-pixel-init" strategy="afterInteractive">
          {`
            (function (w, d, s, u) {
              if (w.oaiq) return;
              var q = function () { q.q.push(arguments); };
              q.q = []; w.oaiq = q;
              var f = d.getElementsByTagName(s)[0], j = d.createElement(s);
              j.async = true; j.src = u;
              f.parentNode.insertBefore(j, f);
            })(window, document, 'script', 'https://cdn.openai.com/ads/pixel.js');
            oaiq('init', '${OPENAI_PIXEL_ID}');
            oaiq('measure', 'page_view');
          `}
        </Script>
      )}

      {showBanner && !isPrivateRoute && (
        <div
          role="dialog"
          aria-label="Preferências de Cookies e Privacidade"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-2xl border border-areia-borda bg-white p-4 shadow-xl sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-grafite-noturno">
                <Cookie className="h-4 w-4 text-madeira" />
                Privacidade e Cookies (LGPD)
              </p>
              <p className="text-xs leading-relaxed text-grafite-suave">
                Usamos armazenamento essencial para manter seu login seguro e, somente com sua
                autorização, cookies de medição e anúncios (Google Ads e Meta Pixel). Consulte nossa{' '}
                <Link href="/politica-de-privacidade" className="font-medium text-esmeralda underline">
                  Política de Privacidade
                </Link>
                .
              </p>
            </div>
          </div>

          {showCustomize && (
            <div className="mt-3 grid gap-2 rounded-xl border border-areia-borda bg-areia-linho/50 p-3 text-xs sm:grid-cols-3">
              <label className="flex items-center gap-2 text-grafite-noturno">
                <input type="checkbox" checked disabled className="h-3.5 w-3.5" />
                <span>
                  <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-esmeralda" />
                  Essenciais (sempre ativo)
                </span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-grafite-noturno">
                <input
                  type="checkbox"
                  checked={analyticsDraft}
                  onChange={(e) => setAnalyticsDraft(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-areia-borda text-esmeralda"
                />
                <span>Medição (GA4)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-grafite-noturno">
                <input
                  type="checkbox"
                  checked={marketingDraft}
                  onChange={(e) => setMarketingDraft(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-areia-borda text-esmeralda"
                />
                <span>Anúncios (Google Ads / Meta)</span>
              </label>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => savePreferences(false, false)}
              className="rounded-full border border-areia-borda px-3.5 py-1.5 text-xs font-medium text-grafite-suave hover:bg-areia-linho"
            >
              Somente essenciais
            </button>
            {showCustomize ? (
              <button
                type="button"
                onClick={() => savePreferences(analyticsDraft, marketingDraft)}
                className="rounded-full bg-grafite-noturno px-4 py-1.5 text-xs font-semibold text-white hover:bg-grafite-suave"
              >
                Salvar preferências
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowCustomize(true)}
                className="rounded-full border border-areia-borda px-3.5 py-1.5 text-xs font-medium text-grafite-noturno hover:bg-areia-linho"
              >
                Personalizar
              </button>
            )}
            <button
              type="button"
              onClick={() => savePreferences(true, true)}
              className="rounded-full bg-esmeralda px-4 py-1.5 text-xs font-semibold text-white hover:bg-esmeralda-hover"
            >
              Aceitar todos
            </button>
          </div>
        </div>
      )}
    </>
  );
}
