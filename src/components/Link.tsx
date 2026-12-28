"use client";

import NextLink, { useLinkStatus } from "next/link";
import { useState, type ComponentProps } from "react";
import { Loading } from "./Loading";

/**
 * Next.js' Link, but it never loads a page before it's opened. Our pages hold dozens of links, and
 * each page loaded early costs a request and cache reads, even if nobody opens it.
 *
 * Until the next page starts to show, it marks the site as loading.
 */
export default function Link({ children, ...props }: Omit<ComponentProps<typeof NextLink>, "prefetch" | "onPointerEnter" | "onFocus">) {
  const [likely, setLikely] = useState(false);
  const watch = likely ? undefined : () => setLikely(true);
  return (
    <NextLink {...props} prefetch={false} onPointerEnter={watch} onFocus={watch}>
      {children}
      {/* A link is always pointed at, touched or tabbed to before it's followed, so the others needn't watch. */}
      {likely && <Status />}
    </NextLink>
  );
}

function Status() {
  return useLinkStatus().pending && <Loading />;
}
