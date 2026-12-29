import { describe, expect, it } from 'vitest'
import { NumberInputFormat, NumberTypes } from './formaters'

const normalizeSpaces = (text: string) => text.replace(/\s/g, ' ')

describe('NumberInputFormat digitGrouping', () => {
    it('groups digits by default and with digitGrouping true', () => {
        expect(normalizeSpaces(NumberInputFormat[NumberTypes.number](1234567))).toBe('1 234 567')
        expect(normalizeSpaces(NumberInputFormat[NumberTypes.number](1234567, 0, true, true))).toBe('1 234 567')
        expect(normalizeSpaces(NumberInputFormat[NumberTypes.money](1234567.5))).toBe('1 234 567,50')
        expect(normalizeSpaces(NumberInputFormat[NumberTypes.percent](12345))).toBe('12 345 %')
    })

    it('does not group digits with digitGrouping false', () => {
        expect(NumberInputFormat[NumberTypes.number](1234567, 0, true, false)).toBe('1234567')
        expect(NumberInputFormat[NumberTypes.money](1234567.5, 2, true, false)).toBe('1234567,50')
        expect(normalizeSpaces(NumberInputFormat[NumberTypes.percent](12345, 0, true, false))).toBe('12345 %')
    })
})
