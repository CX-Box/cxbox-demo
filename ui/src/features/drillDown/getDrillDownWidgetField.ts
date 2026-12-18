import { isWidgetFieldBlock, WidgetFieldsOrBlocks, WidgetMeta } from '@cxbox-ui/core'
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
 * Field description in the clicked widget: widgets of one business component may have their own drillDownKey.
 * Without such a widget (no widget name, a nested business component of a hierarchy) the first widget
 * of the business component is used, as before. A field in a block of a form (Info, Form) is found too.
 */
const getDrillDownWidgetField = (state: RootState, widgetName: string, bcName: string, fieldKey: string) => {
    const widget =
        selectWidgetByCondition(state, item => item.name === widgetName && item.bcName === bcName) ??
        selectWidgetByCondition(state, item => item.bcName === bcName)

    return widget ? getWidgetFields(widget).find(field => field.key === fieldKey) : undefined
}

export default getDrillDownWidgetField
