import { InternalAxiosRequestConfig } from 'axios'

/**
 * `Authorization` header value of the HTTP Basic scheme. The login and the password are encoded as UTF-8 (RFC 7617),
 * so a non-latin password does not break `btoa`.
 */
export function toBasicAuthHeader(login: string, password = '') {
    const bytes = new TextEncoder().encode(`${login}:${password}`)
    return `Basic ${btoa(String.fromCharCode(...bytes))}`
}

let rememberedHeader: string | undefined

/**
 * The backend with `app.auth-basic.enabled=true` keeps no session for Basic: it wants the `Authorization` header in
 * every request, not only in `login`. So the header of a successful login is kept in memory (not in the storage:
 * after a page reload the user signs in again) until "Log out".
 */
export const basicCredentials = {
    remember(header: string) {
        rememberedHeader = header
    },

    clear() {
        rememberedHeader = undefined
    },

    /** The header of the request itself wins: `login` sends the header of the form, which is not remembered yet */
    authorize(rqConfig: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
        if (rememberedHeader && !rqConfig.headers.Authorization) {
            rqConfig.headers.Authorization = rememberedHeader
        }
        return rqConfig
    }
}
