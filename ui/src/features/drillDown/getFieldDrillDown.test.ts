import { describe, expect, it, vi } from 'vitest'
import { DrillDownType, RowMeta } from '@cxbox-ui/core'
import { RootState } from '@store'
import getFieldDrillDown from './getFieldDrillDown'

// the selectors of the project import the store, which needs the browser: the tests give them only how the store tells the
// state (isStateObject), as useRuntimeErrors.test.ts does
vi.mock('@store', () => ({ isStateObject: (state: unknown) => typeof state === 'object' && state !== null && 'view' in state }))

interface FieldSettings {
    drillDownKey?: string
    drillDownTypeKey?: string
}

const widgetWith = (name: string, settings: FieldSettings) => ({
    name,
    bcName: 'case',
    fields: [{ key: 'link', type: 'input', drillDown: true, ...settings }]
})

/**
 * A view with the list "caseList" (and the form "caseForm", if given) of the business component "case" and its record "1"
 */
const stateWith = (list: FieldSettings, record: Record<string, unknown>, form?: FieldSettings) =>
    ({
        view: { widgets: [widgetWith('caseList', list), ...(form ? [widgetWith('caseForm', form)] : [])] },
        data: { case: [{ id: '1', vstamp: 0, ...record }] }
    } as unknown as RootState)

/**
 * The row meta of the record: the address and the type of the field "link"
 */
const rowMetaWith = (drillDown?: string, drillDownType?: string) =>
    ({ actions: [], fields: [{ key: 'link', currentValue: null, drillDown, drillDownType }] } as unknown as RowMeta)

const fieldDrillDown = (state: RootState, rowMeta: RowMeta, widgetName = 'caseList') =>
    getFieldDrillDown(state, rowMeta, widgetName, 'link', '1', 'case')

describe('getFieldDrillDown', () => {
    it('takes the record of the cursor and the field of the row meta by the key', () => {
        const state = {
            view: { widgets: [widgetWith('caseList', { drillDownKey: 'keyLink' })] },
            data: {
                case: [
                    { id: '2', vstamp: 0, keyLink: '/screen/other' },
                    { id: '1', vstamp: 0, keyLink: '/screen/target' }
                ]
            }
        } as unknown as RootState
        const rowMeta = {
            actions: [],
            fields: [
                { key: 'other', currentValue: null, drillDown: '/screen/other', drillDownType: DrillDownType.external },
                { key: 'link', currentValue: null, drillDown: '/screen/rowmeta', drillDownType: DrillDownType.inner }
            ]
        } as unknown as RowMeta

        expect(fieldDrillDown(state, rowMeta)).toMatchObject({
            url: '/screen/target',
            type: DrillDownType.inner,
            rowMetaUrl: '/screen/rowmeta'
        })
    })

    it('resolves both fields of a multifield even when the first key matches the container', () => {
        const fields = [
            { key: 'radio', type: 'radio', drillDown: true, drillDownKey: 'radioLink' },
            { key: 'money', type: 'money', drillDown: true, drillDownKey: 'moneyLink' }
        ]
        const group = { key: 'radio', type: 'multifield', fields }
        const state = {
            view: { widgets: [{ name: 'caseList', bcName: 'case', fields: [group] }] },
            data: { case: [{ id: '1', vstamp: 0, radioLink: '#/screen/radio', moneyLink: '#/screen/money' }] }
        } as unknown as RootState

        expect(getFieldDrillDown(state, rowMetaWith(), 'caseList', 'radio', '1', 'case').url).toBe('#/screen/radio')
        expect(getFieldDrillDown(state, rowMetaWith(), 'caseList', 'money', '1', 'case').url).toBe('#/screen/money')
    })

    it('keeps the link of a column when a multifield also displays its value without a link', () => {
        const group = { key: 'group', type: 'multifield', fields: [{ key: 'link', type: 'input' }] }
        const list = widgetWith('caseList', { drillDownKey: 'keyLink' })
        const state = {
            view: { widgets: [{ ...list, fields: [group, ...list.fields] }] },
            data: { case: [{ id: '1', vstamp: 0, keyLink: '#/screen/column' }] }
        } as unknown as RootState

        expect(fieldDrillDown(state, rowMetaWith()).url).toBe('#/screen/column')
    })

    it('takes drillDownKey of a field in a block of a form', () => {
        const state = {
            view: {
                widgets: [
                    {
                        name: 'caseForm',
                        bcName: 'case',
                        fields: [
                            {
                                blockId: 1,
                                name: 'Links',
                                fields: [{ key: 'link', type: 'input', drillDown: true, drillDownKey: 'keyLink' }]
                            }
                        ]
                    }
                ]
            },
            data: { case: [{ id: '1', vstamp: 0, keyLink: '/screen/target' }] }
        } as unknown as RootState

        expect(fieldDrillDown(state, rowMetaWith('/screen/rowmeta', DrillDownType.inner), 'caseForm')).toMatchObject({
            url: '/screen/target',
            type: DrillDownType.inner
        })
    })

    it('takes drillDownTypeKey of the clicked widget', () => {
        const state = stateWith(
            { drillDownKey: 'keyLink', drillDownTypeKey: 'listType' },
            { keyLink: '#/screen/target', listType: 'relativeNew', formType: 'inner' },
            { drillDownKey: 'keyLink', drillDownTypeKey: 'formType' }
        )
        const rowMeta = rowMetaWith(undefined, DrillDownType.inner)

        expect(fieldDrillDown(state, rowMeta, 'caseList')).toMatchObject({ url: '#/screen/target', type: DrillDownType.relativeNew })
        expect(fieldDrillDown(state, rowMeta, 'caseForm')).toMatchObject({ url: '#/screen/target', type: DrillDownType.inner })
    })
})
