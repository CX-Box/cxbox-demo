import { isWidgetFieldBlock, WidgetFieldsOrBlocks, WidgetMeta } from '@cxbox-ui/core'
import { WidgetFieldBase } from '@cxbox-ui/schema'
import { RootState } from '@store'
import { selectWidgetByCondition } from '@selectors/selectors'

/**
 * The fields of a widget, the fields of the blocks of a form too
 */
export const getWidgetFields = (widget: Pick<WidgetMeta, 'fields'>) =>
    ((widget.fields ?? []) as WidgetFieldsOrBlocks<WidgetFieldBase>).flatMap(item => (isWidgetFieldBlock(item) ? item.fields : [item]))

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
