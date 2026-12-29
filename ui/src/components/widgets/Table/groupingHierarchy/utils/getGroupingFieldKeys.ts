import { FieldType } from '@cxbox-ui/schema'
import { CustomFieldTypes } from '@interfaces/widget'

const groupingFieldTypes = new Set<string>([
    FieldType.multivalueHover,
    FieldType.hint,
    FieldType.multivalue,
    CustomFieldTypes.MultipleSelect,
    FieldType.inlinePickList,
    FieldType.pickList,
    FieldType.radio,
    FieldType.money,
    FieldType.number,
    FieldType.dictionary,
    FieldType.dateTimeWithSeconds,
    FieldType.date,
    FieldType.checkbox,
    FieldType.dateTime,
    FieldType.text,
    FieldType.fileUpload
])

export const getGroupingFieldKeys = (fields: readonly { key: string; type: string }[], configuredKeys: readonly string[] = []) =>
    fields.filter(field => configuredKeys.includes(field.key) && groupingFieldTypes.has(field.type)).map(field => field.key)
