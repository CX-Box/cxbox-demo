/**
 * Drilldown of a field: the link is shown by "drillDown": true of the widget field; the address is the value of the record
 * field from "drillDownKey" of the clicked widget or, without it, the drilldown of the row meta; the type is the one of the row meta.
 * The click and the tooltip buttons (open in a new tab, copy the link) take the address the same way.
 *
 * @module features/drillDown
 */
export { EDrillDownTooltipValue } from './constants'
export { default as getDrillDownWidgetField } from './getDrillDownWidgetField'
export { default as getFullUrl } from './getFullUrl'
export { useFieldDrilldown } from './hooks/useFieldDrilldown'
export { default as openInNewTab } from './openInNewTab'
export { default as processDrillDownInNewTab } from './processDrillDownInNewTab'
export { default as processUserDrillDown } from './processUserDrillDown'
