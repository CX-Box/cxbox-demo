import { AxiosHeaders, InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'

// `@utils/api` loads the API instance with the core; these cases do not need the route of the page
vi.mock('@utils/api', () => ({ getNormalizedAppRouteFromUrl: () => '/' }))

afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
})

/** `platformSession` is chosen when its module loads, so every case loads it again */
async function platformSessionOfBuild(noSso: string) {
    vi.stubEnv('REACT_APP_NO_SSO', noSso)
    // `@constants` reads the address of the page when it loads
    vi.stubGlobal('window', { location: { protocol: 'https:', host: 'app.test' } })
    return (await import('./platformSession')).platformSession
}

const requestConfig = (): InternalAxiosRequestConfig => ({ headers: new AxiosHeaders() })

describe('platformSession', () => {
    it.each(['false', ''])('REACT_APP_NO_SSO=%s is the build with SSO: a request without a signed in user gets 401', async noSso => {
        const platformSession = await platformSessionOfBuild(noSso)
        await expect(platformSession.authorizeRequest(requestConfig())).rejects.toMatchObject({ response: { status: 401 } })
    })

    it('REACT_APP_NO_SSO=true is the build without SSO: a request goes as it is', async () => {
        const platformSession = await platformSessionOfBuild('true')
        const config = requestConfig()
        await expect(platformSession.authorizeRequest(config)).resolves.toBe(config)
        expect(config.headers.Authorization).toBeUndefined()
    })
})
