import { useCallback, useMemo } from 'react'
import { actions } from '@cxbox-ui/core'
import { useDispatch } from 'react-redux'
import { DataItem } from '@cxbox-ui/core'
import { AppWidgetMeta, WidgetField } from '@interfaces/widget'
import isFieldDrillDown, { hasFieldDrillDown } from '../isFieldDrillDown'

/**
 * The drilldown of a widget field for a widget that draws the records itself (a calendar): drilldown — only if the field has
 * a drilldown (hasFieldDrillDown); isDrillDown — whether the field of the record is a link (isFieldDrillDown);
 * the calendar gives the record of the event, it is in extendedProps (useEventDataTransform)
 */
export const useFieldDrilldown = (widget: AppWidgetMeta, fieldKey: string) => {
    const fieldMeta = useMemo(() => {
        return (widget.fields as WidgetField[] | undefined)?.find(field => field.key === fieldKey)
    }, [widget.fields, fieldKey])

    const dispatch = useDispatch()

    const drilldown = useCallback(
        (recordId: string) => {
            dispatch(
                actions.userDrillDown({
                    widgetName: widget.name,
                    cursor: recordId,
                    bcName: widget.bcName,
                    fieldKey: fieldKey
                })
            )
        },
        [dispatch, widget.name, widget.bcName, fieldKey]
    )

    const isDrillDown = useCallback((record?: DataItem | null) => isFieldDrillDown(fieldMeta, record), [fieldMeta])

    if (hasFieldDrillDown(fieldMeta)) {
        return { fieldMeta, drilldown, isDrillDown }
    }

    return { fieldMeta, isDrillDown }
}
