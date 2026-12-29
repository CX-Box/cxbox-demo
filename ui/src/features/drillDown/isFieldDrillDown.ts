import { DataItem } from '@cxbox-ui/core'

/**
 * The drilldown settings of a widget field that make a field of a record a link
 */
interface FieldDrillDownSettings {
    drillDown?: boolean
    drillDownKey?: string
}

/**
 * An explicit drillDown setting takes precedence over drillDownKey. StatsBlock and the calendar
 * check the whole field here. For a single record, use isFieldDrillDown.
 */
export const hasFieldDrillDown = (widgetField?: FieldDrillDownSettings | null) => widgetField?.drillDown ?? !!widgetField?.drillDownKey

/**
 * Only when drillDown is omitted does the record decide whether the field is a link.
 * In that case an empty drillDownKey value hides the link even if the row meta has a URL.
 */
const isFieldDrillDown = (widgetField?: FieldDrillDownSettings | null, record?: DataItem | null) => {
    if (widgetField?.drillDown != null) {
        return widgetField.drillDown
    }

    const drillDownKey = widgetField?.drillDownKey
    const value = drillDownKey ? record?.[drillDownKey] : undefined

    return value != null && value !== ''
}

export default isFieldDrillDown
