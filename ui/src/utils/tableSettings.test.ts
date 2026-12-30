import type { WidgetListField } from '@cxbox-ui/schema'
import { describe, expect, it } from 'vitest'
import { appendMissingVisibleFields, calculateFieldsOrder, calculateHiddenFields, pruneFieldOrder } from './tableSettings'

describe('column order after a metadata update (CXBOX-665)', () => {
    const fields = ['input', 'text', 'percent', 'radio', 'newNumber'].map(key => ({ key, title: key, type: 'input' } as WidgetListField))

    it('keeps the saved order and adds new columns in metadata order', () => {
        const order = ['radio', 'percent', 'input']
        const result = calculateFieldsOrder([], fields, order)

        expect(result.map(field => field.key)).toEqual(['radio', 'percent', 'input', 'text', 'newNumber'])
        expect(order).toEqual(['radio', 'percent', 'input'])
    })

    it('keeps hidden columns hidden and skips removed metadata fields', () => {
        const hidden = calculateHiddenFields(['text'], ['radio'])
        const result = calculateFieldsOrder(hidden, fields, ['radio', 'percent', 'retired', 'input'])

        expect(result.map(field => field.key)).toEqual(['percent', 'input', 'newNumber'])
    })

    it('returns the visible metadata order when no custom order is stored', () => {
        const result = calculateFieldsOrder(['text'], fields, [])
        expect(result.map(field => field.key)).toEqual(['input', 'percent', 'radio', 'newNumber'])
    })
})

describe('pruneFieldOrder', () => {
    it('keeps hidden keys in saved order and drops deleted or duplicate keys without mutating the settings', () => {
        const fields = [
            { key: 'input', type: 'input' },
            { key: 'text', type: 'text', hidden: true },
            { key: 'percent', type: 'hidden' }
        ] as WidgetListField[]
        const savedOrder = Object.freeze(['percent', 'removed', 'text', 'input', 'text'])

        expect(pruneFieldOrder(savedOrder, fields)).toEqual(['percent', 'text', 'input'])
    })

    it('does not set a custom order when there is none', () => {
        expect(pruneFieldOrder([], [{ key: 'input', type: 'input' } as WidgetListField])).toEqual([])
    })
})

describe('appendMissingVisibleFields', () => {
    const visibleFields = ['input', 'percent', 'radio', 'newNumber'].map(key => ({ key, type: 'input' } as WidgetListField))

    it('appends missing keys in metadata order, preserving the position of temporarily hidden keys', () => {
        const order = Object.freeze(['radio', 'text', 'input'])
        const result = appendMissingVisibleFields(order, visibleFields)

        expect(result).toEqual(['radio', 'text', 'input', 'percent', 'newNumber'])
        expect(appendMissingVisibleFields(result, visibleFields)).toEqual(result)
    })

    it('starts with the visible metadata order on the first drag', () => {
        expect(appendMissingVisibleFields([], visibleFields)).toEqual(['input', 'percent', 'radio', 'newNumber'])
    })
})
