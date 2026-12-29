import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataItem, DrillDownType, RowMetaField } from '@cxbox-ui/core'
import { DrillDownWidgetField } from './getDrillDownWidgetField'
import { FieldDrillDownSource, resolveFieldDrillDown, warnFieldDrillDown } from './resolveFieldDrillDown'

afterEach(() => {
    vi.restoreAllMocks()
})

interface FieldSettings {
    drillDownKey?: string
    drillDownTypeKey?: string
    // not read by the front: a test checks it is ignored
    drillDownType?: string
}

/**
 * The widget field "link" with the settings and the record "1" with the fields
 */
const sourceWith = (settings: FieldSettings, record: Record<string, unknown>): FieldDrillDownSource => ({
    widgetField: { key: 'link', type: 'input', drillDown: true, ...settings } as DrillDownWidgetField,
    record: { id: '1', vstamp: 0, ...record } as DataItem
})

/**
 * The field "link" of the row meta: the address and the type of the backend
 */
const rowMetaWith = (drillDown?: string, drillDownType?: string) =>
    ({ key: 'link', currentValue: null, drillDown, drillDownType } as unknown as RowMetaField)

const resolved = (source: FieldDrillDownSource, rowMetaField: RowMetaField) => resolveFieldDrillDown({ ...source, rowMetaField })

/**
 * The field takes the link from the record field "keyLink" and its type from the record field "keyType"
 */
const typeKeyField: FieldSettings = { drillDownKey: 'keyLink', drillDownTypeKey: 'keyType' }

describe('resolveFieldDrillDown', () => {
    it('opens the link from drillDownKey with the type from the record field of drillDownTypeKey, not with the type of the row meta', () => {
        const source = sourceWith(typeKeyField, { keyLink: 'https://example.com', keyType: 'externalNew' })

        expect(resolved(source, rowMetaWith('/screen/rowmeta', DrillDownType.inner))).toEqual({
            url: 'https://example.com',
            type: DrillDownType.externalNew,
            declaredType: 'externalNew',
            rowMetaUrl: '/screen/rowmeta',
            unknownRecordType: undefined
        })
    })

    it.each([
        ['inner', '/screen/target', '/screen/target', DrillDownType.inner],
        ['relative', 'files/report.pdf', 'files/report.pdf', DrillDownType.relative],
        ['relativeNew', '#/screen/target', '#/screen/target', DrillDownType.relativeNew],
        ['external', 'https://example.com', 'https://example.com', DrillDownType.external],
        ['externalNew', 'https://example.com', 'https://example.com', DrillDownType.externalNew]
    ])('opens the link from drillDownKey with the type "%s" from the record: %s', (keyType, keyLink, url, type) => {
        const source = sourceWith(typeKeyField, { keyLink, keyType })

        // the row meta without a type: each type of the result comes from the record
        expect(resolved(source, rowMetaWith())).toMatchObject({ url, type, declaredType: keyType })
    })

    it('opens the link and the type of the row meta when the record field of drillDownKey is empty', () => {
        const source = sourceWith(typeKeyField, { keyLink: '', keyType: 'externalNew' })

        expect(resolved(source, rowMetaWith('/screen/rowmeta', DrillDownType.inner))).toMatchObject({
            url: '/screen/rowmeta',
            type: DrillDownType.inner,
            declaredType: DrillDownType.inner,
            unknownRecordType: undefined
        })
    })

    it('opens the link from drillDownKey with the type of the row meta without drillDownTypeKey', () => {
        const source = sourceWith({ drillDownKey: 'keyLink' }, { keyLink: 'https://example.com', keyType: 'inner' })

        expect(resolved(source, rowMetaWith(undefined, DrillDownType.external))).toMatchObject({
            url: 'https://example.com',
            type: DrillDownType.external,
            declaredType: DrillDownType.external
        })
    })

    it.each([undefined, null, ''])('opens the link from drillDownKey with the type of the row meta for the empty type %j', keyType => {
        const source = sourceWith(typeKeyField, { keyLink: 'files/report.pdf', keyType })

        expect(resolved(source, rowMetaWith(undefined, DrillDownType.relativeNew))).toMatchObject({
            url: 'files/report.pdf',
            type: DrillDownType.relativeNew,
            declaredType: DrillDownType.relativeNew,
            unknownRecordType: undefined
        })
    })

    it.each(['Inner', 'auto', 'autoNew', 'downloadFile'])(
        'opens the link from drillDownKey with the type of the row meta for the unknown type %j from the record',
        keyType => {
            const source = sourceWith(typeKeyField, { keyLink: 'files/report.pdf', keyType })

            expect(resolved(source, rowMetaWith(undefined, DrillDownType.relativeNew))).toMatchObject({
                url: 'files/report.pdf',
                type: DrillDownType.relativeNew,
                declaredType: DrillDownType.relativeNew,
                unknownRecordType: { typeKey: 'keyType', value: keyType }
            })
        }
    )

    it('gives no type to the link from drillDownKey without drillDownTypeKey and without the type of the row meta', () => {
        const source = sourceWith({ drillDownKey: 'keyLink' }, { keyLink: '/screen/target' })

        expect(resolved(source, rowMetaWith())).toEqual({
            url: '/screen/target',
            type: undefined,
            declaredType: undefined,
            rowMetaUrl: undefined,
            unknownRecordType: undefined
        })
    })

    it('does not use drillDownTypeKey without drillDownKey', () => {
        const source = sourceWith({ drillDownTypeKey: 'keyType' }, { keyType: 'externalNew' })

        expect(resolved(source, rowMetaWith('/screen/rowmeta', DrillDownType.inner))).toMatchObject({
            url: '/screen/rowmeta',
            type: DrillDownType.inner,
            unknownRecordType: undefined
        })
    })

    it('keeps the original address and type of rowMeta when the link in the record is empty', () => {
        const source = sourceWith(typeKeyField, { keyLink: '', keyType: 'inner' })
        const url = 'data:text/plain,CXBOX-1050'

        expect(resolved(source, rowMetaWith(url, DrillDownType.external))).toMatchObject({ url, type: DrillDownType.external })
    })

    it('does not read drillDownType of the widget field: the link from drillDownKey goes with the type of the row meta', () => {
        const source = sourceWith({ drillDownKey: 'keyLink', drillDownType: DrillDownType.externalNew }, { keyLink: 'files/report.pdf' })

        expect(resolved(source, rowMetaWith(undefined, DrillDownType.relative))).toMatchObject({
            url: 'files/report.pdf',
            type: DrillDownType.relative,
            declaredType: DrillDownType.relative
        })
    })

    it('gives no link without a widget field, a row meta field and a record', () => {
        expect(resolveFieldDrillDown({})).toEqual({
            url: undefined,
            type: undefined,
            declaredType: undefined,
            rowMetaUrl: undefined,
            unknownRecordType: undefined
        })
    })
})

describe('warnFieldDrillDown', () => {
    it('warns about the type from the record that is not a drilldown type', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

        warnFieldDrillDown('caseList', 'link', { unknownRecordType: { typeKey: 'keyType', value: 'Inner' } })

        expect(warn.mock.calls).toEqual([
            [
                'Widget "caseList", field "link": the value "Inner" of the record field "keyType" from "drillDownTypeKey" is not a drilldown type ' +
                    '(the values: inner, relative, relativeNew, external, externalNew), ' +
                    'the link from "drillDownKey" is opened with the type of the row meta'
            ]
        ])
    })

    it('does not warn about a drilldown with a known type', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

        warnFieldDrillDown('caseList', 'link', { url: '/screen/target', type: DrillDownType.inner, declaredType: 'inner' })

        expect(warn).not.toHaveBeenCalled()
    })
})
