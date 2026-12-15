import { afterEach, expect, test } from 'vitest'
import { InternalAxiosRequestConfig } from 'axios'
import { basicCredentials, toBasicAuthHeader } from './basicCredentials'

const request = (headers: Record<string, string> = {}) => ({ headers }) as unknown as InternalAxiosRequestConfig

afterEach(() => basicCredentials.clear())

test('toBasicAuthHeader encodes a latin login and password as base64', () => {
    expect(toBasicAuthHeader('vanilla', 'vanilla')).toBe('Basic dmFuaWxsYTp2YW5pbGxh')
})

test('toBasicAuthHeader encodes a non-latin password as UTF-8 instead of throwing', () => {
    // "user:пароль" in UTF-8
    expect(toBasicAuthHeader('user', 'пароль')).toBe('Basic dXNlcjrQv9Cw0YDQvtC70Yw=')
})

test('a request goes without the header until a login is remembered', () => {
    expect(basicCredentials.authorize(request()).headers.Authorization).toBeUndefined()
})

test('a request after the login carries the header of the login', () => {
    basicCredentials.remember(toBasicAuthHeader('vanilla', 'vanilla'))

    expect(basicCredentials.authorize(request()).headers.Authorization).toBe('Basic dmFuaWxsYTp2YW5pbGxh')
})

test('the header of the request itself is not replaced: the login of another user', () => {
    basicCredentials.remember(toBasicAuthHeader('vanilla', 'vanilla'))

    const rq = basicCredentials.authorize(request({ Authorization: 'Basic other' }))

    expect(rq.headers.Authorization).toBe('Basic other')
})

test('after the logout a request goes without the header again', () => {
    basicCredentials.remember(toBasicAuthHeader('vanilla', 'vanilla'))
    basicCredentials.clear()

    expect(basicCredentials.authorize(request()).headers.Authorization).toBeUndefined()
})
