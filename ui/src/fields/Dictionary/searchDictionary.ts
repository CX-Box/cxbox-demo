import Fuse from 'fuse.js'
import leven from 'leven'

export interface SearchSettings {
    enabled: boolean
    typoEnabled: boolean
    typoThreshold: number
    dictionaryFuseThreshold?: number
    typoMaxDistance: number
    typoFallbackBelow: number
    minTypoTokenLength: number
    maxTokens: number
    maxTokenLength: number
}

export function parseSearchSettings(value?: string | null): SearchSettings | undefined {
    if (!value) {
        return undefined
    }
    try {
        const settings = JSON.parse(value)
        return settings?.enabled === true ? settings : undefined
    } catch {
        return undefined
    }
}

const wordsPattern = /[\p{L}\p{N}]+/gu
const lettersOnly = /^\p{L}+$/u
const defaultFuseThreshold = 0.35

function normalize(text: string) {
    return text.normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
}

function queryTokens(query: string, settings: SearchSettings) {
    const maxTokens = Math.max(1, settings.maxTokens)
    const maxTokenLength = Math.max(1, settings.maxTokenLength)
    const tokens = new Set<string>()
    for (const word of normalize(query).match(wordsPattern) ?? []) {
        tokens.add(Array.from(word).slice(0, maxTokenLength).join(''))
        if (tokens.size === maxTokens) {
            break
        }
    }
    return Array.from(tokens)
}

function trigrams(word: string) {
    const chars = [' ', ' ', ...word, ' ']
    const result: string[] = []
    for (let i = 2; i < chars.length; i++) {
        result.push(chars[i - 2] + chars[i - 1] + chars[i])
    }
    return result
}

// Apply the same candidate rule as PostgreSQL <% to the Fuse candidates.
function passesSimilarity(query: Set<string>, value: string[], threshold: number) {
    if (threshold === 0) {
        return true
    }
    for (let start = 0; start < value.length; start++) {
        if (!query.has(value[start])) {
            continue
        }
        const seen = new Set<string>()
        let common = 0
        for (let end = start; end < value.length; end++) {
            const gram = value[end]
            if (seen.has(gram)) {
                continue
            }
            seen.add(gram)
            if (query.has(gram)) {
                common++
                if (common / (query.size + seen.size - common) >= threshold) {
                    return true
                }
            }
            if (query.size / seen.size < threshold) {
                break
            }
        }
    }
    return false
}

function prepareToken(text: string, settings: SearchSettings) {
    const length = Array.from(text).length
    const min = Math.max(1, settings.minTypoTokenLength)
    const max = Math.max(0, settings.typoMaxDistance)
    const limit = length >= 2 * min ? max : Math.min(1, max)
    const fuzzy = length >= min && length <= 255 && limit > 0 && lettersOnly.test(text)
    return { text, length, limit, grams: fuzzy ? new Set(trigrams(text)) : undefined }
}

function wordDistance(left: string, right: string) {
    // leven counts UTF-16 units. Give each supplementary letter a single private-use code unit for this comparison.
    const supplementary = /[\u{10000}-\u{10ffff}]/gu
    if (!supplementary.test(left + right)) {
        return leven(left, right)
    }
    const symbols = new Map<string, string>()
    const encode = (letter: string) => {
        if (!symbols.has(letter)) {
            symbols.set(letter, String.fromCharCode(0xe000 + symbols.size))
        }
        return symbols.get(letter)!
    }
    return leven(left.replace(supplementary, encode), right.replace(supplementary, encode))
}

function tokenDistance(token: ReturnType<typeof prepareToken>, words: { text: string; length: number }[]) {
    let best = Infinity
    for (const word of words) {
        if (word.length <= 255 && Math.abs(word.length - token.length) <= token.limit) {
            best = Math.min(best, wordDistance(token.text, word.text))
            // The caller already checked for an exact substring.
            if (best === 1) {
                break
            }
        }
    }
    return best
}

export function createDictionarySearch<T extends { value: string }>(values: T[], settings: SearchSettings) {
    const texts = values.map(item => normalize(item.value))
    const configuredThreshold = settings.dictionaryFuseThreshold ?? defaultFuseThreshold
    const fuseThreshold = Math.max(0, Math.min(1, configuredThreshold))
    const fuseOptions = { threshold: fuseThreshold, ignoreLocation: true }
    const similarityThreshold = Math.max(0, Math.min(1, settings.typoThreshold))

    return (query: string): T[] => {
        const tokens = queryTokens(query, settings)
        if (!tokens.length) {
            return values
        }

        const exact = values.filter((_, index) => tokens.every(token => texts[index].includes(token)))
        if (!settings.typoEnabled || exact.length >= Math.max(1, settings.typoFallbackBelow)) {
            return exact
        }

        const prepared = tokens.map(token => prepareToken(token, settings))
        if (!prepared.some(token => token.grams)) {
            return exact
        }
        const matches: { item: T; distance: number }[] = []
        for (const [index, text] of texts.entries()) {
            let words: { text: string; length: number }[] | undefined
            let grams: string[] | undefined
            let distance = 0
            const matchesAll = prepared.every(token => {
                if (text.includes(token.text)) {
                    return true
                }
                if (!token.grams) {
                    return false
                }
                words ??= (text.match(wordsPattern) ?? []).map(word => ({ text: word, length: Array.from(word).length }))
                const edits = tokenDistance(token, words)
                if (edits > token.limit) {
                    return false
                }
                grams ??= words.flatMap(word => trigrams(word.text))
                if (!passesSimilarity(token.grams, grams, similarityThreshold)) {
                    return false
                }
                if (!Fuse.match(token.text, text, fuseOptions).isMatch) {
                    return false
                }
                distance += edits
                return true
            })
            if (matchesAll) {
                matches.push({ item: values[index], distance })
            }
        }
        return matches.sort((a, b) => a.distance - b.distance).map(match => match.item)
    }
}

export function searchDictionary<T extends { value: string }>(values: T[], query: string, settings: SearchSettings): T[] {
    return createDictionarySearch(values, settings)(query)
}
