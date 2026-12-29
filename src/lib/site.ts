export const ORIGIN = "https://alliancescope.app";
/** The site's earlier addresses. next.config.ts sends everything on them to the current one. */
export const OLD_HOSTS = ["scouty-omega.vercel.app", "alliance-scope.vercel.app"];

/** Public contact shown on /privacy. Set CONTACT_EMAIL in .env.local and on Vercel; null when unset. */
export const CONTACT_EMAIL = process.env.CONTACT_EMAIL || null;

// Vercel reports one of the project's addresses. If that's one from before a move, use the current one instead.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** The deployed site's address. Vercel sets this variable; it's null in local development. */
export const SITE_URL = !host ? null : OLD_HOSTS.includes(host) ? ORIGIN : `https://${host}`;
