import { afterEach, describe, expect, it, vi } from 'vitest'

describe('notification WebSocket URL', () => {
    afterEach(() => {
        vi.unstubAllEnvs()
        vi.unstubAllGlobals()
        vi.resetModules()
    })

    it.each([
        [undefined, 'ws://localhost:8080'],
        ['', 'ws://localhost:8080'],
        ['http://localhost:8180', 'ws://localhost:8180'],
        ['https://backend.test:8443/', 'wss://backend.test:8443']
    ])('connects directly to the dev backend for proxy target %s', async (target, origin) => {
        vi.stubEnv('NODE_ENV', 'development')
        vi.stubEnv('REACT_APP_CXBOX_API_URL_DEV', '/api/v1/')
        vi.stubEnv('REACT_APP_CXBOX_PROXY_TARGET', target)
        vi.stubGlobal('window', { location: new URL('http://localhost:3200/ui/') })

        const { brokerURL } = await import('./notification')

        expect(brokerURL).toBe(`${origin}/api/v1/websocketnotification`)
    })

    it('keeps the production API path and uses wss on HTTPS', async () => {
        vi.stubEnv('NODE_ENV', 'production')
        vi.stubEnv('REACT_APP_CXBOX_API_URL', '/app/api/v1/')
        vi.stubEnv('REACT_APP_CXBOX_PROXY_TARGET', 'http://localhost:8180')
        vi.stubGlobal('window', { location: new URL('https://example.test:8443/ui/') })

        const { brokerURL } = await import('./notification')

        expect(brokerURL).toBe('wss://example.test:8443/app/api/v1/websocketnotification')
    })
})
