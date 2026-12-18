import { DrillDownType } from '@cxbox-ui/core'

/**
 * The values of a drilldown type: the types of the core, case-sensitive
 */
export const drillDownTypes: string[] = Object.values(DrillDownType)

/**
 * A value of the meta or of the record that is a drilldown type of the core (see drillDownTypes)
 */
export const isDrillDownType = (type?: unknown): type is DrillDownType => typeof type === 'string' && drillDownTypes.includes(type)

/**
 * The link and the type the drilldown of a field follows: a type of the core — as it is; without a type or with a type the core
 * does not know — undefined, the core opens such a link inside the application.
 *
 * Keep the original URL. The project supplying the link is responsible for validating it.
 */
export const resolveDrillDown = (url?: string | null, type?: string | null): { url: string; type?: DrillDownType } | null => {
    if (!url) {
        return null
    }

    return { url, type: isDrillDownType(type) ? type : undefined }
}
