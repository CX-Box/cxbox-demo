import { FieldType, isWidgetFieldBlock, WidgetFieldsOrBlocks, WidgetMeta } from '@cxbox-ui/core'
import { WidgetFieldBase } from '@cxbox-ui/schema'
import { RootState } from '@store'
import { selectWidgetByCondition } from '@selectors/selectors'

/**
 * A field of a widget with the drilldown settings of the front
 */
export interface DrillDownWidgetField extends WidgetFieldBase {
    /**
     * The record field with the type of the link from drillDownKey (the backend sends it with the data, as the field of
     * drillDownKey): its value is a type of the core, case-sensitive. Without it, with an empty or unknown value — the type
     * of the row meta; the link of the row meta (an empty link of the record) keeps the type of the row meta
     */
    drillDownTypeKey?: string
}

/**
 * The fields of a widget, the fields of the blocks of a form too
 */
export const getWidgetFields = (widget: Pick<WidgetMeta, 'fields'>) =>
    ((widget.fields ?? []) as WidgetFieldsOrBlocks<DrillDownWidgetField>).flatMap(item => (isWidgetFieldBlock(item) ? item.fields : [item]))

/**
 * The fields of a widget with the fields of the blocks of a form and the fields of a multifield: each of them is a field
 * of the meta with its own drilldown settings
 */
export const getWidgetFieldsWithMultifields = (widget: Pick<WidgetMeta, 'fields'>) =>
    getWidgetFields(widget).flatMap(field => {
        const multifieldFields = (field as { fields?: unknown }).fields

        return field.type === FieldType.multifield && Array.isArray(multifieldFields)
            ? [field, ...(multifieldFields as DrillDownWidgetField[])]
            : [field]
    })

/**
 * Field description in the clicked widget: widgets of one business component may have their own drillDownKey.
 * Without such a widget (no widget name, a nested business component of a hierarchy) the first widget
 * of the business component is used, as before. A field in a block of a form (Info, Form) is found too.
 */
const getDrillDownWidgetField = (state: RootState, widgetName: string, bcName: string, fieldKey: string) => {
    const widget =
        selectWidgetByCondition(state, item => item.name === widgetName && item.bcName === bcName) ??
        selectWidgetByCondition(state, item => item.bcName === bcName)

    if (!widget) {
        return undefined
    }

    // Only the children render links. A container or another column can share their key.
    const fields = getWidgetFieldsWithMultifields(widget).filter(field => field.key === fieldKey && field.type !== FieldType.multifield)
    return fields.find(field => field.drillDownKey) ?? fields[0]
}

export default getDrillDownWidgetField
