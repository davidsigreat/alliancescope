"use client";

import NextLink, { useLinkStatus } from "next/link";
import { useState, type ComponentProps } from "react";
import { Loading } from "./Loading";

/**
 * Next.js' Link, but it preloads a page when someone points at, touches or tabs to the link instead
 * of as soon as the link is on screen. Our pages hold dozens of links, and each preload counts
 * toward Vercel's monthly request limit.
 *
 * Until the next page starts to show, it marks the site as loading.
 */
export default function Link({ children, ...props }: Omit<ComponentProps<typeof NextLink>, "prefetch" | "onPointerEnter" | "onFocus">) {
  const [likely, setLikely] = useState(false);
  const preload = likely ? undefined : () => setLikely(true);
  return (
    <NextLink {...props} prefetch={likely ? null : false} onPointerEnter={preload} onFocus={preload}>
      {children}
      {/* A link is always pointed at, touched or tabbed to before it's followed, so the others needn't watch. */}
      {likely && <Status />}
    </NextLink>
  );
}

function Status() {
  return useLinkStatus().pending && <Loading />;
}
