import { describe, expect, it } from 'vitest'
import { getUrlSearchParams } from './url'

describe('getUrlSearchParams', () => {
    it('gives the query of a relative or an absolute link', () => {
        expect(getUrlSearchParams('/screen/myscreen/view/myview?filters=1').get('filters')).toBe('1')
        expect(getUrlSearchParams('screen/myscreen?sorters=2').get('sorters')).toBe('2')
        expect(getUrlSearchParams('?filters=3').get('filters')).toBe('3')
        expect(getUrlSearchParams('https://example.com/page?id=4').get('id')).toBe('4')
    })

    it('gives no query to a link of only a hash', () => {
        expect(getUrlSearchParams('#/screen/myscreen?filters=1').toString()).toBe('')
    })

    it('throws for a link that cannot be parsed', () => {
        expect(() => getUrlSearchParams('//[')).toThrow(TypeError)
    })
})
