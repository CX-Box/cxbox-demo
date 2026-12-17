/**
 * Drilldown of a field: the link is shown by "drillDown": true of the widget field or by a value of the record field from
 * "drillDownKey" (isFieldDrillDown); the address is the value of the record field from "drillDownKey" of the clicked widget or,
 * without it, the drilldown of the row meta; the type of the address from "drillDownKey" is the value of the record field from
 * "drillDownTypeKey" of the widget field, otherwise the type is the one of the row meta.
 * The click and the tooltip buttons (open in a new tab, copy the link) take the address the same way.
 *
 * @module features/drillDown
 */
export { EDrillDownTooltipValue } from './constants'
export { warnDrillDownSettingCase, warnDrillDownType } from './drillDownKeyWarning'
export { default as getDrillDownWidgetField, getWidgetFields } from './getDrillDownWidgetField'
export type { DrillDownWidgetField } from './getDrillDownWidgetField'
export { default as getFieldDrillDown } from './getFieldDrillDown'
export { default as isFieldDrillDown, hasFieldDrillDown } from './isFieldDrillDown'
export { resolveFieldDrillDown, warnFieldDrillDown } from './resolveFieldDrillDown'
export type { FieldDrillDown, FieldDrillDownSource } from './resolveFieldDrillDown'
export { default as getFullUrl } from './getFullUrl'
export { default as isInnerLinkWithFiltersOrSorters } from './isInnerLinkWithFiltersOrSorters'
export { drillDownTypes, isDrillDownType, resolveDrillDown } from './resolveDrillDown'
export { useFieldDrilldown } from './hooks/useFieldDrilldown'
export { default as openInNewTab } from './openInNewTab'
export { default as processDrillDownInNewTab } from './processDrillDownInNewTab'
export { default as processUserDrillDown } from './processUserDrillDown'
