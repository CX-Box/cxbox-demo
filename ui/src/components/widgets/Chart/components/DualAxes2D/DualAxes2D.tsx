import React, { useEffect, useMemo } from 'react'
import { DualAxes as AntDualAxes } from '@ant-design/plots'
import { useAppSelector } from '@store'
import { useChart2D } from '../../hooks/useChart2D'
import { getItemDescriptionValue } from '../../utils'
import { getCombinedAxisOptions, getGeometryOption } from './utils'
import { availableWidgetTypesForDualAxes2D, emptyArray } from './constants'
import { DualAxesConfig } from '@ant-design/plots/es/components/dual-axes'
import { Chart2DWidgetMeta, DualAxes2DWidgetMeta } from '@interfaces/widget'
import ChartRowsWrapper from '../ChartRowsWrapper/ChartRowsWrapper'

interface DualAxes2DProps {
    meta: DualAxes2DWidgetMeta
}

const DualAxes2D: React.FC<DualAxes2DProps> = ({ meta }) => {
    const viewWidgets = useAppSelector(state => state.view.widgets)

    const optionsDual2D = meta.options?.dual2D
    const [firstWidgetName, secondWidgetName] = optionsDual2D?.widgets || emptyArray
    const firstChartWidgetMeta = viewWidgets.find(item => item.name === firstWidgetName) as Chart2DWidgetMeta
    const secondChartWidgetMeta = viewWidgets.find(item => item.name === secondWidgetName) as Chart2DWidgetMeta

    const firstChartConfig = useChart2D(firstChartWidgetMeta)
    const secondChartConfig = useChart2D(secondChartWidgetMeta, true)

    const firstYField = firstChartConfig?.yField as string
    const secondYField = secondChartConfig?.yField as string
    const needToHideSecondYAxis = firstYField === secondYField || !!optionsDual2D?.syncYAxes
    const sync = needToHideSecondYAxis ? firstYField : false

    const uniqueDescriptionFieldKeys = useMemo(() => {
        const firstChartDescriptionFieldKey = firstChartWidgetMeta?.options?.chart2D?.descriptionFieldKey
        const secondChartDescriptionFieldKey = secondChartWidgetMeta?.options?.chart2D?.descriptionFieldKey
        const descriptionFieldKeys = [...(firstChartDescriptionFieldKey || emptyArray), ...(secondChartDescriptionFieldKey || emptyArray)]

        return Array.from(new Set(descriptionFieldKeys))
    }, [firstChartWidgetMeta?.options?.chart2D?.descriptionFieldKey, secondChartWidgetMeta?.options?.chart2D?.descriptionFieldKey])

    const dualAxesConfig: DualAxesConfig = useMemo(
        () =>
            firstChartConfig &&
            secondChartConfig && {
                data: [firstChartConfig.data, secondChartConfig.data],
                xField: firstChartConfig.xField as string,
                yField: [firstYField, secondYField],
                geometryOptions: [
                    getGeometryOption(firstChartWidgetMeta, firstChartConfig),
                    getGeometryOption(secondChartWidgetMeta, secondChartConfig)
                ],
                // G2Plot merges options on update. Reset sync when a chart switches back to separate scales.
                meta: {
                    [firstYField]: { sync },
                    [secondYField]: { sync }
                },
                xAxis: getCombinedAxisOptions(firstChartConfig.xAxis, secondChartConfig.xAxis),
                yAxis: needToHideSecondYAxis
                    ? [
                          getCombinedAxisOptions(firstChartConfig.yAxis, secondChartConfig.yAxis),
                          {
                              ...getCombinedAxisOptions(firstChartConfig.yAxis, secondChartConfig.yAxis),
                              title: null,
                              label: null,
                              line: null,
                              tickLine: null,
                              grid: null
                          }
                      ]
                    : [firstChartConfig.yAxis, secondChartConfig.yAxis],
                tooltip: {
                    ...(!!uniqueDescriptionFieldKeys?.length && {
                        showTitle: true,
                        title: (title, datum) => getItemDescriptionValue(datum, uniqueDescriptionFieldKeys) || title,
                        domStyles: { 'g2-tooltip-list': { display: 'none' } }
                    })
                },
                onReady: firstChartConfig.onReady as any
            },
        [
            firstChartConfig,
            firstChartWidgetMeta,
            firstYField,
            needToHideSecondYAxis,
            secondChartConfig,
            secondChartWidgetMeta,
            secondYField,
            sync,
            uniqueDescriptionFieldKeys
        ]
    )

    useEffect(() => {
        if (
            !availableWidgetTypesForDualAxes2D.includes(firstChartWidgetMeta?.type) ||
            !availableWidgetTypesForDualAxes2D.includes(secondChartWidgetMeta?.type)
        ) {
            console.info(`${meta.name} widget: some of widget in 'options.dual2D.widgets' is not 2D chart widget`)
        }
    }, [firstChartWidgetMeta?.type, meta.name, secondChartWidgetMeta?.type])

    useEffect(() => {
        if (!optionsDual2D) {
            console.info(`${meta.name} widget: no 'options.dual2D'`)
        }
    }, [meta.name, optionsDual2D])

    useEffect(() => {
        if (firstChartConfig?.xField !== secondChartConfig?.xField) {
            console.info(`${meta.name} widget: xValueFieldKey must be the same of 'options.dual2D.widgets'`)
        }
    }, [firstChartConfig?.xField, meta.name, secondChartConfig?.xField])

    useEffect(() => {
        if (firstChartWidgetMeta?.bcName !== secondChartWidgetMeta?.bcName) {
            console.info(`${meta.name} widget: widgets in 'options.dual2D' must have the same bc`)
        }
    }, [firstChartWidgetMeta?.bcName, meta.name, secondChartWidgetMeta?.bcName])

    useEffect(() => {
        if ([firstChartWidgetMeta, secondChartWidgetMeta].some(widget => (widget?.options?.chart2D?.mode ?? 'BT') !== 'BT')) {
            console.info(`${meta.name} widget: 'mode' of widgets in 'options.dual2D' is ignored; the columns are vertical`)
        }
    }, [firstChartWidgetMeta, meta.name, secondChartWidgetMeta])

    if (!dualAxesConfig) {
        return null
    }

    return (
        <ChartRowsWrapper widgetName={meta.name} maxRows={optionsDual2D?.maxRows}>
            <AntDualAxes {...dualAxesConfig} />
        </ChartRowsWrapper>
    )
}

export default DualAxes2D
