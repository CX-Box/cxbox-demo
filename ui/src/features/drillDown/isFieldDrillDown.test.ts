import { describe, expect, it } from 'vitest'
import { DataItem } from '@cxbox-ui/core'
import isFieldDrillDown, { hasFieldDrillDown } from './isFieldDrillDown'

const recordWith = (fields: Record<string, unknown>) => ({ id: '1', vstamp: 0, ...fields } as DataItem)

describe('isFieldDrillDown', () => {
    it('makes a link of a field with "drillDown": true, with or without a value of drillDownKey', () => {
        expect(isFieldDrillDown({ drillDown: true }, recordWith({}))).toBe(true)
        expect(isFieldDrillDown({ drillDown: true, drillDownKey: 'keyLink' }, recordWith({ keyLink: '/screen/target' }))).toBe(true)
        expect(isFieldDrillDown({ drillDown: true, drillDownKey: 'keyLink' }, recordWith({ keyLink: null }))).toBe(true)
    })

    it('makes a link of a field with drillDownKey without "drillDown" when the record has a value', () => {
        expect(isFieldDrillDown({ drillDownKey: 'keyLink' }, recordWith({ keyLink: '/screen/target' }))).toBe(true)
    })

    it.each([null, undefined, ''])('makes no link without "drillDown" when the value of drillDownKey is %j', keyLink => {
        expect(isFieldDrillDown({ drillDownKey: 'keyLink' }, recordWith({ keyLink }))).toBe(false)
    })

    it('makes no link without "drillDown" and drillDownKey, without a widget field or a record', () => {
        expect(isFieldDrillDown({}, recordWith({ keyLink: '/screen/target' }))).toBe(false)
        expect(isFieldDrillDown(undefined, recordWith({}))).toBe(false)
        expect(isFieldDrillDown({ drillDownKey: 'keyLink' }, undefined)).toBe(false)
    })

    it.each(['/screen/target', null])('makes no link for "drillDown": false when the value of drillDownKey is %j', keyLink => {
        expect(isFieldDrillDown({ drillDown: false, drillDownKey: 'keyLink' }, recordWith({ keyLink }))).toBe(false)
    })
})

describe('hasFieldDrillDown', () => {
    it('disables the drilldown for the whole field when "drillDown" is false even with drillDownKey', () => {
        expect(hasFieldDrillDown({ drillDown: false, drillDownKey: 'keyLink' })).toBe(false)
    })

    it.each([{ drillDown: true }, { drillDownKey: 'keyLink' }, { drillDown: true, drillDownKey: 'keyLink' }])(
        'gives a drilldown to the field %j',
        field => {
            expect(hasFieldDrillDown(field)).toBe(true)
        }
    )

    it.each([{}, { drillDown: false }, { drillDownKey: '' }, undefined, null])('gives no drilldown to the field %j', field => {
        expect(hasFieldDrillDown(field)).toBe(false)
    })
})
