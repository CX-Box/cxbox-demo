import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnyAction } from '@reduxjs/toolkit'
import { DrillDownType, Route, RouteType, RowMeta } from '@cxbox-ui/core'
import { actions } from '@actions'
import { RootState } from '@store'
import processUserDrillDown from './processUserDrillDown'

// the selectors of the project import the store, which needs the browser: the tests give them only how the store tells the
// state (isStateObject), as useRuntimeErrors.test.ts does
vi.mock('@store', () => ({ isStateObject: (state: unknown) => typeof state === 'object' && state !== null && 'view' in state }))

afterEach(() => {
    vi.restoreAllMocks()
})

const route: Route = { type: RouteType.screen, path: '/screen/myscreen', search: '', params: {}, screenName: 'myscreen' }

/**
 * A view with the list "caseList" of the business component "case": the field "link" takes its address from the record field
 * "keyLink" and the type of the address from the record field "keyType"
 */
const stateWith = (keyLink: string, keyType?: string) =>
    ({
        router: route,
        view: {
            widgets: [
                {
                    name: 'caseList',
                    bcName: 'case',
                    fields: [{ key: 'link', type: 'input', drillDown: true, drillDownKey: 'keyLink', drillDownTypeKey: 'keyType' }]
                }
            ]
        },
        data: { case: [{ id: '1', vstamp: 0, keyLink, keyType }] }
    } as unknown as RootState)

/**
 * The row meta of the record: the field "link" has the type of the backend and its own address
 */
const rowMetaWith = (drillDownType: string) =>
    ({ actions: [], fields: [{ key: 'link', currentValue: null, drillDown: '/screen/rowmeta', drillDownType }] } as unknown as RowMeta)

/**
 * The actions of the click on the field "link" of the record "1"
 */
const clickActions = (
    keyLink: string,
    drillDownType: string,
    { fetchedRowMeta, keyType }: { fetchedRowMeta?: boolean; keyType?: string } = {}
) => {
    const emitted: AnyAction[] = []
    const state = stateWith(keyLink, keyType)

    processUserDrillDown(state, rowMetaWith(drillDownType), 'caseList', 'link', '1', 'case', 'case', fetchedRowMeta).subscribe(action =>
        emitted.push(action)
    )

    return emitted
}

const drillDowns = (emitted: AnyAction[]) => emitted.filter(action => actions.drillDown.match(action))

describe('processUserDrillDown', () => {
    it('opens the link of the record with the type of the row meta', () => {
        expect(drillDowns(clickActions('#/screen/target', DrillDownType.relativeNew))).toEqual([
            actions.drillDown({ url: '#/screen/target', drillDownType: DrillDownType.relativeNew, route })
        ])
        expect(drillDowns(clickActions('https://example.com', DrillDownType.externalNew))).toEqual([
            actions.drillDown({ url: 'https://example.com', drillDownType: DrillDownType.externalNew, route })
        ])
    })

    it('keeps the fetched row meta when the link leaves the view', () => {
        const rowMetaSaved = (emitted: AnyAction[]) => emitted.some(action => actions.bcFetchRowMetaSuccess.match(action))

        // inner: the view changes, the row meta is not kept, as in the core
        expect(rowMetaSaved(clickActions('screen/target', DrillDownType.inner, { fetchedRowMeta: true }))).toBe(false)
        // relativeNew: this view stays, its record keeps the row meta
        expect(rowMetaSaved(clickActions('#/screen/target', DrillDownType.relativeNew, { fetchedRowMeta: true }))).toBe(true)
    })

    it('passes the original record address and type to the core without a warning', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const url = 'data:text/plain,CXBOX-1050'

        expect(drillDowns(clickActions(url, DrillDownType.inner, { keyType: 'external' }))).toEqual([
            actions.drillDown({ url, drillDownType: DrillDownType.external, route })
        ])
        expect(warn).not.toHaveBeenCalled()
    })

    it('opens the link of the record with the type from the record instead of the type of the row meta', () => {
        expect(drillDowns(clickActions('https://example.com', DrillDownType.inner, { keyType: 'externalNew' }))).toEqual([
            actions.drillDown({ url: 'https://example.com', drillDownType: DrillDownType.externalNew, route })
        ])
    })

    it('opens the link of the record with the type of the row meta for an unknown type from the record and warns once', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

        expect(drillDowns(clickActions('https://example.com', DrillDownType.external, { keyType: 'ExternalNew' }))).toEqual([
            actions.drillDown({ url: 'https://example.com', drillDownType: DrillDownType.external, route })
        ])
        expect(warn).toHaveBeenCalledTimes(1)
        expect(warn.mock.calls[0][0]).toContain(
            'the value "ExternalNew" of the record field "keyType" from "drillDownTypeKey" is not a drilldown type'
        )
    })
})
