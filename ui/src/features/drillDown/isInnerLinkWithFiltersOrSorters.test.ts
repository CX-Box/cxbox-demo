import { describe, expect, it } from 'vitest'
import { DrillDownType } from '@cxbox-ui/core'
import isInnerLinkWithFiltersOrSorters from './isInnerLinkWithFiltersOrSorters'

describe('isInnerLinkWithFiltersOrSorters', () => {
    it('finds filters and sorters of a link inside the application', () => {
        expect(isInnerLinkWithFiltersOrSorters('/screen/myscreen/view/myview?filters={"mybc":"id.equals=1"}', DrillDownType.inner)).toBe(
            true
        )
        expect(isInnerLinkWithFiltersOrSorters('/screen/myscreen/view/myview?sorters={"mybc":"id.asc"}', DrillDownType.inner)).toBe(true)
    })

    it('ignores other parameters of a link inside the application', () => {
        expect(isInnerLinkWithFiltersOrSorters('/screen/myscreen/view/myview?tab=1', DrillDownType.inner)).toBe(false)
    })

    it('ignores the parameters of an external or a relative link', () => {
        expect(isInnerLinkWithFiltersOrSorters('https://example.com/page?id=1', DrillDownType.external)).toBe(false)
        expect(isInnerLinkWithFiltersOrSorters('https://example.com/page?filters=1', DrillDownType.externalNew)).toBe(false)
        expect(isInnerLinkWithFiltersOrSorters('files/report.pdf?filters=1', DrillDownType.relative)).toBe(false)
    })
})
