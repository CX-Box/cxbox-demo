import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { DrillDownType } from '@cxbox-ui/core'
import getFullUrl from './getFullUrl'

beforeAll(() => {
    vi.stubGlobal('window', { location: { origin: 'http://app.test' } })
})

afterAll(() => {
    vi.unstubAllGlobals()
})

describe('getFullUrl', () => {
    it('gives the address the core opens for its types', () => {
        expect(getFullUrl('/screen/myscreen', DrillDownType.inner)).toBe('http://app.test/#/screen/myscreen')
        expect(getFullUrl('ui/#/screen/myscreen', DrillDownType.relative)).toBe('http://app.test/ui/#/screen/myscreen')
        // the address the core opens for relativeNew: origin + "/" + link
        expect(getFullUrl('#/screen/myscreen', DrillDownType.relativeNew)).toBe('http://app.test/#/screen/myscreen')
        expect(getFullUrl('https://example.com', DrillDownType.externalNew)).toBe('https://example.com')
    })

    it('gives nothing without a link or a type', () => {
        expect(getFullUrl('/screen/myscreen')).toBeNull()
        expect(getFullUrl(undefined, DrillDownType.inner)).toBeNull()
    })
})
