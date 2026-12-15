import React, { useCallback } from 'react'
import { useDispatch } from 'react-redux'
import { actions } from '@actions'
import { useAppSelector } from '@store'
import ExpandIcon from './ExpandIcon'

interface InlineEditIconProps {
    widgetName: string
    bcName: string
    rowId: string
}

/**
 * Pencil of a row: puts the row into the inline edit mode, the icon of the edited row is a cross that drops the changes.
 * It is used by the widgets which row click has its own meaning (PickListPopup picks the value), so the click cannot start the edit.
 */
function InlineEditIcon({ widgetName, bcName, rowId }: InlineEditIconProps) {
    const dispatch = useDispatch()
    const editing = useAppSelector(state => state.view.selectedRow?.widgetName === widgetName && state.view.selectedRow?.rowId === rowId)

    const onClick = useCallback(
        (event: React.MouseEvent) => {
            event.stopPropagation()
            if (editing) {
                dispatch(actions.bcCancelPendingChanges({ bcNames: [bcName] }))
                dispatch(actions.deselectTableRow())
            } else {
                dispatch(actions.selectTableRowInit({ widgetName, rowId }))
            }
        },
        [bcName, dispatch, editing, rowId, widgetName]
    )

    return <ExpandIcon expanded={editing} openIcon="edit" closeIcon="close" onClick={onClick} />
}

export default React.memo(InlineEditIcon)
