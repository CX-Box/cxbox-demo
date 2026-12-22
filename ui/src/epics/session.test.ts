import { actions } from '@cxbox-ui/core'
import { loginDone } from '@actions'
import type { LoginResponse } from '@interfaces/session'
import type { RootEpic, RootState } from '@store'
import { StateObservable } from 'redux-observable'
import { firstValueFrom, of, Subject } from 'rxjs'
import { describe, expect, it, vi } from 'vitest'
import { sessionEpics } from './session'

vi.mock('@cxbox-ui/core', async () => {
    const { createAction } = await import('@reduxjs/toolkit')
    return {
        actions: { login: createAction('login') },
        utils: {
            getDefaultViewForPrimary: () => undefined,
            getDefaultViewFromPrimaries: () => undefined
        }
    }
})

vi.mock('@actions', async () => {
    const { createAction } = await import('@reduxjs/toolkit')
    return {
        loginDone: createAction('loginDone'),
        showAuthErrorPopup: createAction('showAuthErrorPopup'),
        SSO_AUTH: createAction('SSO_AUTH')
    }
})

vi.mock('./utils/processScreensOnLogin', () => ({
    processScreensOnLogin: (screens: LoginResponse['screens']) => screens
}))
vi.mock('../auth/platformSession', () => ({ platformSession: {} }))
vi.mock('../reducers/session', () => ({ isAuthErrorSnoozed: () => false }))
vi.mock('@utils/requestErrorInfo', () => ({ toRequestErrorInfo: () => ({}) }))

describe('role order in loginDone (CXBOX-416)', () => {
    const roles = [
        { key: 'writer', value: 'Writer' },
        { key: 'admin', value: 'Admin' },
        { key: 'reader', value: 'Reader' }
    ]
    Object.freeze(roles)

    const response = {
        activeRole: 'admin',
        roles,
        screens: [{ defaultScreen: true, meta: { views: [{ url: '/screen/admin/view/admin' }] } }],
        metaValidation: []
    } as unknown as LoginResponse
    const state$ = new StateObservable<RootState>(
        new Subject<RootState>(),
        { session: { activeRole: 'writer' } } as RootState
    )

    it('passes sorted roles to loginDone without mutating the response', async () => {
        const getBasicAuthRequest = vi.fn(() => of(response))
        const dependencies = { api: { getBasicAuthRequest } } as unknown as Parameters<RootEpic>[2]
        const result = await firstValueFrom(
            sessionEpics.loginEpic(of(actions.login({ login: 'demo', password: '' })), state$, dependencies)
        )

        expect(loginDone.match(result)).toBe(true)
        expect(result.payload.roles.map(({ key }: { key: string }) => key)).toEqual(['admin', 'reader', 'writer'])
        expect(roles.map(({ key }) => key)).toEqual(['writer', 'admin', 'reader'])
    })

    it('keeps the same role order after a switch and retains the target view', async () => {
        const loginByRoleRequest = vi.fn(() => of(response))
        const dependencies = { api: { loginByRoleRequest } } as unknown as Parameters<RootEpic>[2]
        const result = await firstValueFrom(
            sessionEpics.loginByAnotherRoleEpic(of(actions.login({ login: '', password: '', role: 'admin' })), state$, dependencies)
        )

        expect(loginByRoleRequest).toHaveBeenCalledWith('admin')
        expect(loginDone.match(result)).toBe(true)
        expect(result.payload).toMatchObject({
            activeRole: 'admin',
            roles: [roles[1], roles[2], roles[0]],
            defaultUrl: '/screen/admin/view/admin'
        })
        expect(roles.map(({ key }) => key)).toEqual(['writer', 'admin', 'reader'])
    })
})
