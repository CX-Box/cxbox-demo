/**
 * The link comes from drillDownKey of the clicked widget or from rowMeta.
 * A record link can take its type from drillDownTypeKey before falling back to rowMeta.
 * The click and the tooltip buttons (open in a new tab, copy the link) take the address the same way.
 *
 * @module features/drillDown
 */
export { EDrillDownTooltipValue } from './constants'
export { warnDrillDownSettingCase, warnDrillDownType } from './drillDownKeyWarning'
export { default as getDrillDownWidgetField, getWidgetFields } from './getDrillDownWidgetField'
export type { DrillDownWidgetField } from './getDrillDownWidgetField'
export { default as getFieldDrillDown } from './getFieldDrillDown'
export { resolveFieldDrillDown, warnFieldDrillDown } from './resolveFieldDrillDown'
export type { FieldDrillDown, FieldDrillDownSource } from './resolveFieldDrillDown'
export { default as getFullUrl } from './getFullUrl'
export { default as isInnerLinkWithFiltersOrSorters } from './isInnerLinkWithFiltersOrSorters'
export { drillDownTypes, isDrillDownType, resolveDrillDown } from './resolveDrillDown'
export { useFieldDrilldown } from './hooks/useFieldDrilldown'
export { default as openInNewTab } from './openInNewTab'
export { default as processDrillDownInNewTab } from './processDrillDownInNewTab'
export { default as processUserDrillDown } from './processUserDrillDown'
