import { concat, EMPTY, of } from 'rxjs'
import { DrillDownType, RowMeta } from '@cxbox-ui/core'
import { actions } from '@actions'
import { RootState } from '@store'
import getFieldDrillDown from './getFieldDrillDown'
import { warnFieldDrillDown } from './resolveFieldDrillDown'

/**
 * processUserDrillDown of the core, but drillDownKey and drillDownTypeKey come from the clicked widget (see getFieldDrillDown).
 * The console warns when the record specifies an unknown drilldown type.
 */
const processUserDrillDown = (
    state: RootState,
    rowMeta: RowMeta,
    widgetName: string,
    fieldKey: string,
    cursor: string,
    bcName: string,
    bcUrl: string,
    fetchedRowMeta?: boolean
) => {
    const route = state.router
    const drillDown = getFieldDrillDown(state, rowMeta, widgetName, fieldKey, cursor, bcName)
    const { url, type, rowMetaUrl } = drillDown

    warnFieldDrillDown(widgetName, fieldKey, drillDown)

    return url || rowMetaUrl !== route.path
        ? concat(
              fetchedRowMeta && type !== DrillDownType.inner
                  ? of(actions.bcFetchRowMetaSuccess({ bcName, rowMeta, bcUrl, cursor }))
                  : EMPTY,
              of(actions.userDrillDownSuccess({ bcName, bcUrl, cursor })),
              // A record without a link (a chart point the meta gives no drilldown) opens nothing
              url ? of(actions.drillDown({ url, drillDownType: type, route })) : EMPTY
          )
        : EMPTY
}

export default processUserDrillDown
