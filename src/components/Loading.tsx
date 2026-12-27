"use client";

import { useEffect, useState } from "react";

/**
 * While this is on the page, the whole site shows that something is loading: globals.css looks for
 * `data-loading`, then dims the page and shows the bar and spinner below. Render it while waiting.
 */
export function Loading() {
  return <span data-loading hidden />;
}

/** The bar across the top, and the spinner that joins it if the wait is long. Hidden until something is loading. */
export function LoadingBar() {
  // Search boxes load a whole new page, so there's no link or filter to say it's loading.
  const [sending, setSending] = useState(false);
  useEffect(() => {
    let giveUp: ReturnType<typeof setTimeout>;
    const stop = () => {
      clearTimeout(giveUp);
      setSending(false);
    };
    const sent = (e: SubmitEvent) => {
      if (e.defaultPrevented) return; // handled on the page itself
      setSending(true);
      clearTimeout(giveUp);
      giveUp = setTimeout(stop, 20_000); // the visitor may have cancelled it
    };
    window.addEventListener("submit", sent);
    // Going back can bring this page back just as it was left.
    window.addEventListener("pageshow", stop);
    return () => {
      clearTimeout(giveUp);
      window.removeEventListener("submit", sent);
      window.removeEventListener("pageshow", stop);
    };
  }, []);
  return (
    <>
      {sending && <Loading />}
      <div aria-hidden className="load-bar" />
      <div aria-hidden className="load-pill">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="h-4 w-4 animate-spin text-sky-400">
          <path d="M21 12a9 9 0 1 1-6.2-8.56" />
        </svg>
        Loading…
      </div>
    </>
  );
}
