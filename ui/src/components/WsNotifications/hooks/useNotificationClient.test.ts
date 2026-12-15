import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    session: { active: true, featureSettings: [] as { key: string; value: string }[] },
    authorizeWebSocketUrl: vi.fn(),
    client: undefined as unknown as { beforeConnect: () => Promise<void>; activate: () => void; deactivate: () => Promise<void> }
}))

vi.mock('@stomp/stompjs', () => ({
    Client: class {
        activate = vi.fn()
        deactivate = vi.fn(async () => {})
        constructor(config: object) {
            Object.assign(this, config)
            mocks.client = this as unknown as typeof mocks.client
        }
    }
}))
vi.mock('@store', () => ({ store: { getState: () => ({ session: mocks.session }), dispatch: () => {} }, useAppSelector: () => undefined }))
vi.mock('@cxbox-ui/core', () => ({ actions: {}, interfaces: { ApplicationErrorType: {} } }))
vi.mock('@actions', () => ({ showAuthErrorPopup: () => ({}) }))
vi.mock('@constants/notification', () => ({
    brokerURL: 'wss://app.test/ws',
    reconnectDelay: 10000,
    maxReconnectDelay: 30000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000
}))
vi.mock('../ShowSocketNotification', () => ({ default: () => {} }))
vi.mock('../../../auth/platformSession', () => ({ platformSession: { authorizeWebSocketUrl: mocks.authorizeWebSocketUrl } }))
vi.mock('../../../reducers/session', () => ({ isAuthErrorSnoozed: () => true }))

beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
})

it('the reconnect timer does not connect after the websocket notifications are switched off', async () => {
    await import('./useNotificationClient')
    mocks.authorizeWebSocketUrl.mockRejectedValue(new Error('no valid token'))
    await mocks.client.beforeConnect() // no token: the client stops and a timer will start it again

    mocks.session.featureSettings = [{ key: 'webSocketNotificationEnabled', value: 'false' }]
    vi.runAllTimers()
    expect(mocks.client.activate).toHaveBeenCalledTimes(1)
    await mocks.client.beforeConnect() // stompjs runs it on activate

    expect(mocks.authorizeWebSocketUrl).toHaveBeenCalledTimes(1)
    expect(mocks.client.deactivate).toHaveBeenCalledTimes(2)
})
