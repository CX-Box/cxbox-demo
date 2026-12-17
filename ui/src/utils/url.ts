/**
 * The base a relative link is parsed against. It has no query, so the parameters are always those of the link itself;
 * the core reads them the same way against the origin of the application.
 */
const RELATIVE_URL_BASE = 'http://localhost'

/**
 * The query parameters of a link, also of a relative one ("/screen/…?filters=…", "screen/…", "?filters=…").
 * A link of only "#…" has none. Throws as new URL does for a link that cannot be parsed.
 */
export const getUrlSearchParams = (url: string) => new URL(url, RELATIVE_URL_BASE).searchParams
