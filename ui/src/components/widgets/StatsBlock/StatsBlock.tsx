import React, { useCallback, useMemo } from 'react'
import { Icon, List, Tooltip } from 'antd'
import WidgetTitle from '@components/WidgetTitle/WidgetTitle'
import TemplatedTitle from '@components/TemplatedTitle/TemplatedTitle'
import { isEmptyValue } from '@components/ColumnTitle/components/utils'
import { useAppDispatch, useAppSelector } from '@store'
import { useWidgetCollapse } from '@hooks/useWidgetCollapse'
import { getItemPropertyValue, getItemColor } from './utils'
import { actions } from '@actions'
import { DataItem } from '@cxbox-ui/core'
import { AppWidgetTableMeta, EStatsBcCursor } from '@interfaces/widget'
import styles from './StatsBlock.less'
import cn from 'classnames'
import { hasFieldDrillDown, isFieldDrillDown } from '@features/drillDown'

interface Props {
    meta: AppWidgetTableMeta
}

const StatsBlock: React.FC<Props> = ({ meta }) => {
    const dispatch = useAppDispatch()

    const data = useAppSelector(state => state.data[meta.bcName])
    const cursor = useAppSelector(state => state.screen.bo.bc[meta.bcName]?.cursor)

    const { isMainWidget, isCollapsed } = useWidgetCollapse(meta.name)

    const valueField = useMemo(() => {
        return meta.fields.find(field => field.key === meta.options?.stats?.valueFieldKey || field.key === 'value')
    }, [meta.fields, meta.options?.stats?.valueFieldKey])

    const handleClick = useCallback(
        (item: DataItem) => {
            if (isFieldDrillDown(valueField, item)) {
                dispatch(
                    actions.userDrillDown({ widgetName: meta.name, bcName: meta.bcName, fieldKey: valueField?.key || '', cursor: item.id })
                )
            } else {
                dispatch(actions.bcSelectRecord({ bcName: meta.bcName, cursor: item.id }))
            }
        },
        [dispatch, meta.bcName, meta.name, valueField]
    )

    const isBcCursorShow = !hasFieldDrillDown(valueField) && meta.options?.stats?.bcCursor === EStatsBcCursor.show
    const tagFieldKey = meta.options?.stats?.tagFieldKey

    return (
        <>
            {isMainWidget && <WidgetTitle level={2} widgetName={meta.name} text={meta.title} />}

            {!(isMainWidget && isCollapsed) && (
                <List
                    dataSource={data}
                    itemLayout={'horizontal'}
                    grid={{ gutter: 16, sm: 3, column: 6 }}
                    renderItem={item => (
                        <Tooltip title={getItemPropertyValue(item, meta, 'description')}>
                            <List.Item
                                className={cn(styles.itemContainer, { [styles.itemSelected]: isBcCursorShow && item.id === cursor })}
                                style={{
                                    backgroundColor: getItemColor(item, meta)
                                }}
                                onClick={() => handleClick(item)}
                            >
                                <div className={styles.itemContent}>
                                    <div className={styles.itemValueLine}>
                                        <div style={{ fontSize: 30 }}>{getItemPropertyValue(item, meta, 'value')}</div>
                                        {(() => {
                                            const tag = getItemPropertyValue(item, meta, 'tag')

                                            // TemplatedTitle, not WidgetTitle: WidgetTitle adds the collapse arrow to the main widget of a group.
                                            return tagFieldKey && !isEmptyValue(tag) ? (
                                                <TemplatedTitle widgetName={meta.name} title={`$\{${tagFieldKey}}`} id={item.id} />
                                            ) : null
                                        })()}
                                    </div>

                                    <div>{getItemPropertyValue(item, meta, 'title')}</div>
                                </div>

                                {(() => {
                                    const icon = getItemPropertyValue(item, meta, 'icon')

                                    return typeof icon === 'string' ? <Icon type={icon} className={styles.itemIcon} /> : null
                                })()}
                            </List.Item>
                        </Tooltip>
                    )}
                />
            )}
        </>
    )
}

export default StatsBlock
