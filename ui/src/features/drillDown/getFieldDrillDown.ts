import { RowMeta } from '@cxbox-ui/core'
import { RootState } from '@store'
import { selectBcDataItem } from '@selectors/selectors'
import getDrillDownWidgetField from './getDrillDownWidgetField'
import { FieldDrillDown, resolveFieldDrillDown } from './resolveFieldDrillDown'

/**
 * The link and the type of the drilldown of a field of a record (see resolveFieldDrillDown) with the sources from the state:
 * the field of the clicked widget, the field of the row meta, the record of the cursor. The click (processUserDrillDown) and
 * the tooltip buttons (processDrillDownInNewTab) take them here, so both follow the same link.
 */
const getFieldDrillDown = (
    state: RootState,
    rowMeta: RowMeta,
    widgetName: string,
    fieldKey: string,
    cursor: string,
    bcName: string
): FieldDrillDown =>
    resolveFieldDrillDown({
        widgetField: getDrillDownWidgetField(state, widgetName, bcName, fieldKey),
        rowMetaField: rowMeta.fields.find(field => field.key === fieldKey),
        record: selectBcDataItem(state, bcName, cursor)
    })

export default getFieldDrillDown
