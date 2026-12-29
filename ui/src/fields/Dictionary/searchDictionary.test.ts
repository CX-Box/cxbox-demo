import { describe, expect, it } from 'vitest'
import { parseSearchSettings, searchDictionary as search } from './searchDictionary'

const settings = {
    enabled: true,
    typoEnabled: true,
    typoThreshold: 0.35,
    typoMaxDistance: 2,
    typoFallbackBelow: 1,
    minTypoTokenLength: 3,
    maxTokens: 10,
    maxTokenLength: 64
}

function searchDictionary<T extends { value: string }>(values: T[], query: string) {
    return search(values, query, settings)
}

const fedorov = { value: 'Фёдоров Пётр Сергеевич', icon: 'user' }
const fedor = { value: 'Фёдор Смирнов' }
const ivan = { value: 'Иван Петров' }
const entries = [fedor, ivan, fedorov]

describe('searchDictionary', () => {
    it('keeps standard dropdown behavior without an enabled project setting', () => {
        expect(parseSearchSettings()).toBeUndefined()
        expect(parseSearchSettings('{"enabled":false}')).toBeUndefined()
        expect(parseSearchSettings(JSON.stringify(settings))).toEqual(settings)
    })

    it('honors the server typo switch and fallback threshold', () => {
        const exact = { value: 'Федров' }
        expect(search(entries, 'федров', { ...settings, typoEnabled: false })).toEqual([])
        expect(search(entries, 'петр', { ...settings, typoEnabled: false })).toContain(fedorov)
        expect(search([exact, fedorov], 'федров', { ...settings, typoFallbackBelow: 5 })).toEqual([exact, fedorov])
        expect(search([exact], 'фе', { ...settings, typoFallbackBelow: 5 })).toEqual([exact])
    })

    it('returns the full list for empty input and separators', () => {
        expect(searchDictionary(entries, '')).toBe(entries)
        expect(searchDictionary(entries, '   , — ')).toBe(entries)
    })

    it('preserves the original option, including its icon, for reordered and repeated tokens', () => {
        const results = searchDictionary(entries, '  ПЕТР, «фёдор» — Пётр ')
        expect(results).toHaveLength(1)
        expect(results[0]).toBe(fedorov)
    })

    it('suppresses typo matches when any exact result exists', () => {
        const exact = { value: 'Федров' }
        expect(searchDictionary([...entries, exact], 'федров')).toEqual([exact])
    })

    it('sorts by edit distance without reordering the input, preserving ties', () => {
        const other = { value: 'Павел Федоров' }
        const options = [fedor, other, fedorov]
        expect(searchDictionary(options, 'федров')).toEqual([other, fedorov, fedor])
        expect(options).toEqual([fedor, other, fedorov])
    })

    it('keeps the input order at equal edit distance even when Fuse scores differ', () => {
        const options = [{ value: 'abcdxx' }, { value: 'abcdegx' }]
        expect(searchDictionary(options, 'abcdef')).toEqual(options)
        expect(searchDictionary(options.slice().reverse(), 'abcdef')).toEqual(options.slice().reverse())
    })

    it.each(['федров серг', 'федоррв', 'федороов', 'фдеоров', 'федоров петор', 'федарев'])('allows %s in the fallback', query => {
        expect(searchDictionary(entries, query)).toContain(fedorov)
    })

    it.each(['федрв', 'федоровпетр', 'пр', 'ивна', 'федров иван', 'atljhjd', 'fedorov'])('rejects %s', query => {
        expect(searchDictionary(entries, query)).toEqual([])
    })

    it('requires exact substrings for short tokens and codes with digits', () => {
        const item = { value: 'ООО Альфа 246 A123' }
        expect(searchDictionary([item], 'ал 24 A12')).toEqual([item])
        expect(searchDictionary([item], 'альфа 247')).toEqual([])
        expect(searchDictionary([item], 'альфа A124')).toEqual([])
    })

    it('uses the trigram threshold even at an edit distance of one', () => {
        expect(searchDictionary([{ value: 'Кот' }], 'кит')).toEqual([])
        expect(searchDictionary([ivan], 'ивн')).toEqual([ivan])
        expect(search([ivan], 'ивн', { ...settings, typoThreshold: 0.9 })).toEqual([])
    })

    it('uses the separate Fuse threshold received from the server', () => {
        const strict = parseSearchSettings(JSON.stringify({ ...settings, dictionaryFuseThreshold: 0.3 }))!
        expect(search([ivan], 'ивн', strict)).toEqual([])
        expect(search([ivan], 'иван', strict)).toEqual([ivan])
        expect(search([ivan], 'ивн', { ...strict, dictionaryFuseThreshold: 0.35 })).toEqual([ivan])
    })

    it('admits zero trigram similarity at a zero server threshold', () => {
        const item = { value: 'xbcx' }
        const permissive = { ...settings, minTypoTokenLength: 1, dictionaryFuseThreshold: 0.7 }
        expect(search([item], 'abc', permissive)).toEqual([])
        expect(search([item], 'abc', { ...permissive, typoThreshold: 0 })).toEqual([item])
    })

    it('enforces the server edit limit even with a permissive Fuse threshold', () => {
        const permissive = { ...settings, dictionaryFuseThreshold: 1 }
        expect(search([fedorov], 'фдеоров', permissive)).toEqual([fedorov])
        expect(search([fedorov], 'фдеоров', { ...permissive, typoMaxDistance: 1 })).toEqual([])
        expect(search([ivan], 'ивн', { ...permissive, minTypoTokenLength: 4 })).toEqual([])
    })

    it('counts a supplementary letter as one edit', () => {
        const item = { value: 'abcd' }
        expect(searchDictionary([item], 'abc𐐨d')).toEqual([item])
    })

    it('limits normalized queries to 10 unique tokens and 64 characters per token', () => {
        const item = { value: 'a b c d e f g h i ' + 'x'.repeat(64) }
        expect(searchDictionary([item], 'a a b c d e f g h i ' + 'x'.repeat(72) + ' ignored')).toEqual([item])
        expect(searchDictionary([item], 'Ａ ｂ')).toEqual([item])
    })

    it.each([
        ['midle', 'Middle'],
        ['hih', 'High'],
        ['inactve', 'Inactive'],
        ['prgoress in', 'In progress'],
        ['medcine', 'Medicine'],
        ['educaton', 'Education']
    ])('matches the client dictionary query %s', (query, value) => {
        const options = ['Low', 'Middle', 'High', 'New', 'In progress', 'Inactive', 'IT', 'Medicine', 'Education'].map(value => ({ value }))
        expect(searchDictionary(options, query)).toEqual([{ value }])
    })
})
