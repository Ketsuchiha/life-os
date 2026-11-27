import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { getTodayISO } from '../../utils/dates';

interface QuoteData {
  text: string;
  author: string;
  fetchedDate: string;
}

const QUOTE_CACHE_KEY = 'lifeos_daily_quote_v1';

function readCachedTodayQuote(): QuoteData | null {
  try {
    const raw = localStorage.getItem(QUOTE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuoteData>;
    if (
      parsed &&
      typeof parsed.text === 'string' &&
      typeof parsed.author === 'string' &&
      parsed.fetchedDate === getTodayISO()
    ) {
      return {
        text: parsed.text,
        author: parsed.author,
        fetchedDate: parsed.fetchedDate,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchPublicQuote(signal?: AbortSignal): Promise<QuoteData> {
  const today = getTodayISO();

  // Primary public quotes API (CORS-enabled)
  try {
    const res = await fetch('https://dummyjson.com/quotes/random', { signal });
    if (res.ok) {
      const json = (await res.json()) as { quote?: string; author?: string };
      if (json.quote && json.author) {
        return {
          text: json.quote.trim(),
          author: json.author.trim(),
          fetchedDate: today,
        };
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  // Secondary public quotes API fallback
  const fallbackRes = await fetch('https://api.quotable.io/random?tags=inspirational|wisdom|success', {
    signal,
  });
  if (!fallbackRes.ok) {
    throw new Error('Unable to reach public quotes service.');
  }
  const fallbackJson = (await fallbackRes.json()) as { content?: string; author?: string };
  if (!fallbackJson.content) {
    throw new Error('Unexpected response format from quotes API.');
  }
  return {
    text: fallbackJson.content.trim(),
    author: (fallbackJson.author || 'Unknown').trim(),
    fetchedDate: today,
  };
}

export function DailyQuoteWidget() {
  const [quote, setQuote] = useState<QuoteData | null>(() => readCachedTodayQuote());
  const [loading, setLoading] = useState<boolean>(() => readCachedTodayQuote() === null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadQuote = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const fresh = await fetchPublicQuote(signal);
      if (signal?.aborted) return;
      setQuote(fresh);
      try {
        localStorage.setItem(QUOTE_CACHE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore storage quota errors
      }
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Could not fetch a quote right now.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (quote) return;
    const controller = new AbortController();
    loadQuote(controller.signal);
    return () => controller.abort();
  }, [quote, loadQuote]);

  const handleCopy = async () => {
    if (!quote) return;
    try {
      await navigator.clipboard.writeText(`“${quote.text}” — ${quote.author}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="flex flex-col justify-between gap-5 h-full">
      {loading && !quote ? (
        <div className="space-y-2.5 py-2" aria-busy="true" aria-label="Loading daily quote">
          <div
            className="h-5 w-11/12 rounded animate-pulse"
            style={{ backgroundColor: 'var(--los-surface-muted)' }}
          />
          <div
            className="h-5 w-4/5 rounded animate-pulse"
            style={{ backgroundColor: 'var(--los-surface-muted)' }}
          />
          <div
            className="h-3.5 w-32 rounded mt-4 animate-pulse"
            style={{ backgroundColor: 'var(--los-surface-muted)' }}
          />
        </div>
      ) : error && !quote ? (
        <div className="py-4 flex flex-col items-start gap-2.5">
          <p className="text-sm font-medium" style={{ color: 'var(--los-text)' }}>
            Unable to load today’s quote
          </p>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--los-text-muted)' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={() => loadQuote()}
            className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : (
        quote && (
          <>
            <figure className="m-0 flex flex-col gap-3">
              <blockquote
                className={`m-0 font-display text-lg sm:text-xl leading-relaxed tracking-tight transition-opacity ${
                  loading ? 'opacity-50' : 'opacity-100'
                }`}
                style={{ color: 'var(--los-text)' }}
              >
                “{quote.text}”
              </blockquote>
              <figcaption className="text-xs font-medium" style={{ color: 'var(--los-text-muted)' }}>
                — {quote.author}
              </figcaption>
            </figure>

            {error && (
              <p className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                Could not refresh quote right now. Showing saved quote.
              </p>
            )}
          </>
        )
      )}

      <div
        className="pt-3 border-t flex items-center justify-between gap-3"
        style={{ borderColor: 'var(--los-border)' }}
      >
        <span className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
          Daily reflection
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {quote && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--los-surface-muted)',
                color: 'var(--los-text)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" style={{ color: 'var(--los-accent)' }} aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => loadQuote()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: 'var(--los-surface-muted)',
              color: 'var(--los-text)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>New quote</span>
          </button>
        </div>
      </div>
    </div>
  );
}
