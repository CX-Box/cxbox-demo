import { DrillDownType } from '@cxbox-ui/core'
import { getUrlSearchParams } from '@utils/url'

/**
 * A link inside the application with filters or sorters of business components: the core applies them on the drilldown
 * in this tab only, a new tab would open the view without them
 */
const isInnerLinkWithFiltersOrSorters = (url: string, type: DrillDownType) => {
    if (type !== DrillDownType.inner) {
        return false
    }

    const params = getUrlSearchParams(url)

    return params.has('filters') || params.has('sorters')
}

export default isInnerLinkWithFiltersOrSorters
