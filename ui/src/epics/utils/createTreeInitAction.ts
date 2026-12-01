import { RootState } from '@store'
import { treeActions } from '@slices/tree'
import { AppWidgetMeta } from '@interfaces/widget'
import { getTreeFieldKeys } from '@utils/tree'
import { normalizeTreeSearchModes } from '@constants/tree'
import { getWidgetPaginationType } from '@features/pagination/utils/common'

export const createTreeInitAction = (state: RootState, treeWidget: AppWidgetMeta, reset = false) => {
    const treeFieldKeys = getTreeFieldKeys(treeWidget)
    return treeActions.initTree({
        bcName: treeWidget.bcName,
        reset,
        searchMode: normalizeTreeSearchModes(treeWidget.options?.tree?.searchModes)[0],
        paginationType: state.screen.alternativePagination?.[treeWidget.name] ?? getWidgetPaginationType(treeWidget),
        ...treeFieldKeys
    })
}
