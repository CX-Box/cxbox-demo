import { DataItem, DrillDownType, RowMetaField } from '@cxbox-ui/core'
import { DrillDownWidgetField } from './getDrillDownWidgetField'
import { drillDownTypes, isDrillDownType, resolveDrillDown } from './resolveDrillDown'

/**
 * Drilldown of a field of a record
 */
export interface FieldDrillDown {
    /**
     * The link: the value of the record field from drillDownKey of the widget field or, without it, the link of the row meta
     */
    url?: string
    /**
     * The type the link is opened with: for the link from drillDownKey — the value of the record field from drillDownTypeKey
     * of the widget field, then the type of the row meta; for the link of the row meta — the type of the row meta; without a type or with a type the core does not know — undefined, the core opens the link
     * inside the application (see resolveDrillDown)
     */
    type?: DrillDownType
    /**
     * The type as the record or the row meta gives it, also a type the core does not know
     */
    declaredType?: string
    /**
     * The link of the row meta
     */
    rowMetaUrl?: string
    /**
     * The value of the record field from drillDownTypeKey that is not a drilldown type: the link from drillDownKey is opened
     * with the next type (see warnFieldDrillDown)
     */
    unknownRecordType?: { typeKey: string; value: string }
}

/**
 * Where the drilldown of a field takes its link and its type
 */
export interface FieldDrillDownSource {
    /**
     * The field of the widget meta: drillDownKey, drillDownTypeKey
     */
    widgetField?: DrillDownWidgetField
    /**
     * The field of the row meta of the record: the link (drillDown) and the type (drillDownType) of the backend
     */
    rowMetaField?: RowMetaField
    /**
     * The record: the link and the type are in its fields named by drillDownKey and drillDownTypeKey
     */
    record?: DataItem
}

/**
 * The link and the type of the drilldown of a field from the widget meta, the row meta and the record; the state of the
 * application is not read (getFieldDrillDown takes the sources from it).
 *
 * The link is the record field of drillDownKey, if it is not empty, otherwise the link of the row meta. The link from the record
 * is opened with the type from the record field of drillDownTypeKey, if it is a drilldown type, otherwise with the type of the row
 * meta. A row meta link always keeps the type of the row meta.
 */
export const resolveFieldDrillDown = ({ widgetField, rowMetaField, record }: FieldDrillDownSource): FieldDrillDown => {
    const drillDownKey = widgetField?.drillDownKey
    const typeKey = widgetField?.drillDownTypeKey
    const recordUrl = drillDownKey ? (record?.[drillDownKey] as string | undefined) : undefined
    // the type of the record is only for the link from the record: the link of the row meta goes with the type of the row meta
    const recordType = recordUrl && typeKey ? record?.[typeKey] : undefined
    const knownRecordType = isDrillDownType(recordType) ? recordType : undefined
    const declaredType: string | undefined = knownRecordType ?? rowMetaField?.drillDownType
    const url = recordUrl || rowMetaField?.drillDown
    const link = resolveDrillDown(url, declaredType)

    return {
        url: link?.url,
        type: link?.type,
        declaredType,
        rowMetaUrl: rowMetaField?.drillDown,
        unknownRecordType:
            typeKey && recordType != null && recordType !== '' && !knownRecordType ? { typeKey, value: String(recordType) } : undefined
    }
}

/**
 * Warns on click or tooltip action when the record specifies an unknown drilldown type.
 */
export const warnFieldDrillDown = (widgetName: string, fieldKey: string, drillDown: FieldDrillDown) => {
    const { unknownRecordType } = drillDown

    if (unknownRecordType) {
        console.warn(
            `Widget "${widgetName}", field "${fieldKey}": the value "${unknownRecordType.value}" of the record field ` +
                `"${unknownRecordType.typeKey}" from "drillDownTypeKey" is not a drilldown type ` +
                `(the values: ${drillDownTypes.join(', ')}), the link from "drillDownKey" is opened with the type of the row meta`
        )
    }
}
