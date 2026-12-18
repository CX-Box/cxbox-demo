import { t } from 'i18next'
import copyTextToClipboard from '@utils/copyTextToClipboard'
import getFullUrl from './getFullUrl'
import openInNewTab from './openInNewTab'
import { openNotification } from '@components/NotificationsContainer/utils'
import { RootState } from '@store'
import { DrillDownType, RowMeta } from '@cxbox-ui/core'
import getFieldDrillDown from './getFieldDrillDown'
import { warnFieldDrillDown } from './resolveFieldDrillDown'
import isInnerLinkWithFiltersOrSorters from './isInnerLinkWithFiltersOrSorters'

const processDrillDownInNewTab = (
    state: RootState,
    rowMeta: RowMeta,
    widgetName: string,
    fieldKey: string,
    cursor: string,
    bcName: string,
    copyLink?: boolean
) => {
    const drillDown = getFieldDrillDown(state, rowMeta, widgetName, fieldKey, cursor, bcName)
    const { url: drillDownUrl, type } = drillDown

    warnFieldDrillDown(widgetName, fieldKey, drillDown)

    const drillDownType = type || DrillDownType.inner

    if (drillDownUrl && isInnerLinkWithFiltersOrSorters(drillDownUrl, drillDownType)) {
        openNotification({
            type: 'warning',
            message: t(
                'Opening drill-downs with non-ID-based filtering in a new tab is currently not supported. Please contact your administrator'
            )
        })
        return
    }

    const drillDownFullUrl = getFullUrl(drillDownUrl, drillDownType)

    if (drillDownFullUrl) {
        if (copyLink) {
            copyTextToClipboard(drillDownFullUrl, t('Link copied successfully'))
        } else {
            openInNewTab(drillDownFullUrl)
        }
    }
}

export default processDrillDownInNewTab
