import { describe, expect, it } from 'vitest'
import { DrillDownType } from '@cxbox-ui/core'
import { isDrillDownType, resolveDrillDown } from './resolveDrillDown'

describe('resolveDrillDown', () => {
    it('keeps a type of the core and the link as they are', () => {
        expect(resolveDrillDown('#/screen/myscreen', DrillDownType.externalNew)).toEqual({
            url: '#/screen/myscreen',
            type: DrillDownType.externalNew
        })
    })

    it.each(['auto', 'autoNew', 'Inner', 'downloadFile'])(
        'gives no type for a link with the type %j the core does not know, the core opens it inside the application',
        type => {
            expect(resolveDrillDown('/screen/myscreen', type)).toEqual({ url: '/screen/myscreen', type: undefined })
        }
    )

    it('gives no type for a link without a type', () => {
        expect(resolveDrillDown('/screen/myscreen')).toEqual({ url: '/screen/myscreen', type: undefined })
    })

    it('gives nothing without a link', () => {
        expect(resolveDrillDown(undefined, DrillDownType.inner)).toBeNull()
        expect(resolveDrillDown('', DrillDownType.inner)).toBeNull()
    })

    // Only the resolver is tested here. These strings are never used for navigation.
    // eslint-disable-next-line no-script-url
    it.each(['data:text/plain,CXBOX-1050', 'javascript:', 'vbscript:'])('preserves the original address %s', url => {
        expect(resolveDrillDown(url, DrillDownType.external)).toEqual({ url, type: DrillDownType.external })
    })
})

describe('isDrillDownType', () => {
    it.each(['inner', 'relative', 'relativeNew', 'external', 'externalNew'])('recognizes %s', type => {
        expect(isDrillDownType(type)).toBe(true)
    })

    it.each(['auto', 'autoNew', 'Inner', 'downloadFile', '', undefined, null, 1, {}])('does not recognize %j', type => {
        expect(isDrillDownType(type)).toBe(false)
    })
})
