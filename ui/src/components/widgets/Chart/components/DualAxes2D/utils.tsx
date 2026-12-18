import { LineConfig } from '@ant-design/plots/es/components/line'
import { ColumnConfig } from '@ant-design/plots/es/components/column'
import { DualAxesConfig } from '@ant-design/plots/es/components/dual-axes'
import { Axis } from '@antv/g2plot/src/types/axis'
import { Chart2DWidgetMeta, CustomWidgetTypes } from '@interfaces/widget'
import { getValueLabel } from '../../utils'

export const getGeometryOption = (widgetMeta: Chart2DWidgetMeta, chartConfig: ColumnConfig | LineConfig) => ({
    geometry: widgetMeta?.type === CustomWidgetTypes.Column2D ? 'column' : 'line',
    ...(widgetMeta?.type === CustomWidgetTypes.Column2D
        ? {
              columnStyle: (chartConfig as ColumnConfig).columnStyle,
              isGroup: (chartConfig as ColumnConfig).isGroup,
              // The label is built here and not in useChart2D: the columns in DualAxes2D are always vertical (BT),
              // whatever mode the widget has on its own.
              label: getValueLabel(
                  widgetMeta.fields.find(field => field.key === widgetMeta.options.chart2D.yValueFieldKey),
                  widgetMeta.options.chart2D.valuePosition,
                  'BT'
              )
          }
        : {
              point: (chartConfig as LineConfig).point
          }),
    seriesField: chartConfig.seriesField,
    isStack: chartConfig.isStack,
    color: chartConfig.color
})

export const getCombinedAxisOptions = (firstChartAxis?: Axis, secondChartAxis?: Axis) => {
    return firstChartAxis && secondChartAxis
        ? {
              max: firstChartAxis.max ?? secondChartAxis.max,
              min: firstChartAxis.min ?? secondChartAxis.min,
              tickInterval: firstChartAxis.tickInterval ?? secondChartAxis.tickInterval,
              title: firstChartAxis.title || secondChartAxis.title
          }
        : {}
}

export const getYAxesOptions = (left: Axis | undefined, right: Axis | undefined, sync: boolean): DualAxesConfig['yAxis'] => {
    if (!sync || !left || !right) {
        return [left, right]
    }

    // Draw each part of the shared scale once. Only the parts hidden on the left can appear on the right.
    const shared = getCombinedAxisOptions(left, right)
    return [
        { ...left, ...shared },
        {
            ...shared,
            title: null,
            tickLine: null,
            line: left.line === null ? right.line : null,
            grid: left.grid === null ? right.grid : null,
            label: left.label === null ? right.label : null
        }
    ]
}
