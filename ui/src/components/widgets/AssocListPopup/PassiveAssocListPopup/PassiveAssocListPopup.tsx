import React, { memo, useCallback } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Spin } from 'antd'
import cn from 'classnames'
import Popup from '@components/Popup/Popup'
import Pagination from '../../../ui/Pagination/Pagination'
import Button from '../../../ui/Button/Button'
import SelectionTable from './SelectionTable'
import Title from './Title'
import { useAppSelector } from '@store'
import { useWidgetLoading } from '@hooks/useWidgetLoading'
// import { selectBcMetaInProgress } from '@selectors/selectors'
import { actions } from '@cxbox-ui/core'
import { AppWidgetTableMeta } from '@interfaces/widget'
import styles from '../AssocListPopup.less'

interface PassiveAssocListPopupProps {
    meta: AppWidgetTableMeta
}

function PassiveAssocListPopup({ meta }: PassiveAssocListPopupProps) {
    const assocValueKey = useAppSelector(state => state.view.popupData?.assocValueKey ?? '')
    const { showSpinner } = useWidgetLoading(meta.bcName)
    // FIXME: lock for primary is disabled. Click on the primary checkbox no longer selects the row (stopPropagation in SelectionTable),
    //  so row-meta is not requested and metaInProgress is not needed. Restore if the race comes back.
    // const metaInProgress = useAppSelector(selectBcMetaInProgress(meta.bcName))
    // const loading = showSpinner || (!!meta.options?.primary?.enabled && !!metaInProgress)
    const loading = showSpinner

    const dispatch = useDispatch()

    const onClose = useCallback(() => {
        dispatch(actions.closeViewPopup({ bcName: meta.bcName }))
    }, [meta.bcName, dispatch])

    const { t } = useTranslation()

    return (
        <Popup
            className={cn(styles.container)}
            title={<Title title={meta.title} widgetName={meta.name} assocValueKey={assocValueKey} />}
            showed
            onCancelHandler={onClose}
            bcName={meta.bcName}
            widgetName={meta.name}
            footer={
                <>
                    <Pagination meta={meta} disabled={loading} />
                    <div className={styles.actions}>
                        <Button data-test-widget-list-close={true} onClick={onClose}>
                            {t('Close')}
                        </Button>
                    </div>
                </>
            }
        >
            <Spin spinning={loading}>
                <SelectionTable meta={meta} disablePagination={true} />
            </Spin>
        </Popup>
    )
}

export default memo(PassiveAssocListPopup)
