import { FieldType, WidgetMeta } from '@cxbox-ui/core'
import { DrillDownWidgetField, getWidgetFields } from './getDrillDownWidgetField'

type WidgetFields = Pick<WidgetMeta, 'name' | 'fields'>

/**
 * The drilldown settings of a widget field as the front reads them: the names are case-sensitive
 */
const drillDownSettings = ['drillDown', 'drillDownKey', 'drillDownTypeKey', 'drillDownTitle', 'drillDownTitleKey']

const drillDownSettingByLowerCase = new Map(drillDownSettings.map(name => [name.toLowerCase(), name]))

/**
 * The fields of a widget with the fields of the blocks of a form and the fields of a multifield: each of them is a field
 * of the meta with its own drilldown settings
 */
const getWidgetFieldsWithMultifields = (widget: WidgetFields) =>
    getWidgetFields(widget).flatMap(field => {
        const multifieldFields = (field as { fields?: unknown }).fields

        return field.type === FieldType.multifield && Array.isArray(multifieldFields)
            ? [field, ...(multifieldFields as DrillDownWidgetField[])]
            : [field]
    })

/**
 * Warns in the console about each drillDownTypeKey without drillDownKey, once when the view is opened: the type is only for
 * the link from the record. The value of drillDownTypeKey is in the data, the drilldown warns about an unknown one
 * (warnFieldDrillDown)
 */
export const warnDrillDownType = (widgets: WidgetFields[]) => {
    widgets.forEach(widget => {
        getWidgetFields(widget).forEach(field => {
            const fieldName = `Widget "${widget.name}", field "${field.key}"`

            if (field.drillDownTypeKey && !field.drillDownKey) {
                console.warn(`${fieldName}: "drillDownTypeKey" works only with "drillDownKey", it is not used`)
            }
        })
    })
}

/**
 * Warns in the console about each drilldown setting of a field written in another case ("drilldown" instead of "drillDown"),
 * once when the view is opened: the front and the backend read only the exact name, such a setting does nothing.
 * The fields of the blocks of a form and of a multifield are checked too
 */
export const warnDrillDownSettingCase = (widgets: WidgetFields[]) => {
    widgets.forEach(widget => {
        getWidgetFieldsWithMultifields(widget).forEach(field => {
            Object.keys(field).forEach(name => {
                const setting = drillDownSettingByLowerCase.get(name.toLowerCase())

                if (setting && setting !== name) {
                    console.warn(
                        `Widget "${widget.name}", field "${field.key}": "${name}" is not read, the drilldown setting is "${setting}"`
                    )
                }
            })
        })
    })
}
