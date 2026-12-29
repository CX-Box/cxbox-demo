import { FieldType, WidgetMeta } from '@cxbox-ui/core'
import { getWidgetFieldsWithMultifields } from './getDrillDownWidgetField'

type WidgetFields = Pick<WidgetMeta, 'name' | 'fields'>

/**
 * The drilldown settings of a widget field as the front reads them: the names are case-sensitive
 */
const drillDownSettings = ['drillDown', 'drillDownKey', 'drillDownTypeKey', 'drillDownTitle', 'drillDownTitleKey']

const drillDownSettingByLowerCase = new Map(drillDownSettings.map(name => [name.toLowerCase(), name]))

/** Warn once when the view opens about settings that cannot be used. */
export const warnDrillDownSettings = (widgets: WidgetFields[]) => {
    widgets.forEach(widget => {
        getWidgetFieldsWithMultifields(widget).forEach(field => {
            const fieldName = `Widget "${widget.name}", field "${field.key}"`

            Object.keys(field).forEach(name => {
                const setting = drillDownSettingByLowerCase.get(name.toLowerCase())

                if (setting && setting !== name) {
                    console.warn(`${fieldName}: "${name}" is not read, the drilldown setting is "${setting}"`)
                }
            })

            if (field.type === FieldType.multifield) {
                if (field.drillDown || field.drillDownKey || field.drillDownTypeKey) {
                    console.warn(`${fieldName}: drilldown is not supported on the multifield itself. Configure it on individual fields.`)
                }
                return
            }

            if (field.drillDownTypeKey && !field.drillDownKey) {
                console.warn(`${fieldName}: "drillDownTypeKey" works only with "drillDownKey", it is not used`)
            }
        })
    })
}
