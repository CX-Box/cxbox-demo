import type { WidgetListField } from '@cxbox-ui/schema'
import { describe, expect, it } from 'vitest'
import { calculateFieldsOrder, calculateHiddenFields } from './tableSettings'

describe('column order after a metadata update (CXBOX-665)', () => {
    const fields = ['input', 'text', 'percent', 'radio', 'newNumber'].map(
        key => ({ key, title: key, type: 'input' }) as WidgetListField
    )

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
