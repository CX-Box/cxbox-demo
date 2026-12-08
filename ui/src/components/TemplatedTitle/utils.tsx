import { DataItem, DataValue, WidgetField, WidgetFieldBase } from '@cxbox-ui/schema'
import React, { ReactNode } from 'react'
import styles from './TemplatedTitle.less'
import cn from 'classnames'
import moment from 'moment'
import { getFormat as getDateFormat } from '@utils/date'
import { FieldType } from '@cxbox-ui/core'
import { NumberInputFormat } from '@components/ui/NumberInput/formaters'
import { DateFieldMeta, DateTimeFieldMeta, DateTimeWithSecondsFieldMeta } from '@cxbox-ui/core'
import { ITimePickerFieldMeta } from '../../fields/TimePicker/TimePickerField'
import { AppNumberFieldMeta, CustomFieldTypes } from '@interfaces/widget'
import { addAlphaToHex } from '@utils/color'

// Token format: '${fieldName:defaultValue}'
const TAG_PLACEHOLDER_VALUE = /\${([^{}]+)}/
const TAG_PLACEHOLDER_FULL = /(\${[^{}]+})/g

function getFieldMeta<T extends WidgetFieldBase>(key: string, fields?: T[]) {
    return fields?.find(field => field.key === key)
}

function getPlaceholderText(token: string, item?: Omit<DataItem, 'vstamp'>, fields?: WidgetField[]): string {
    const [key, defaultValue] = token.split(':')
    return String(normalizeFieldValue(item?.[key], getFieldMeta(key, fields)) || defaultValue || '')
}

export function normalizeFieldValue(value: DataValue | undefined, fieldMeta?: WidgetField) {
    if (Array.isArray(value)) {
        return Array.isArray(value) ? value.map(item => item.value).join(', ') : undefined
    }

    const dateFieldMeta = fieldMeta as DateFieldMeta | DateTimeWithSecondsFieldMeta | DateTimeFieldMeta
    const isDateField = [FieldType.date, FieldType.dateTime, FieldType.dateTimeWithSeconds].includes(dateFieldMeta?.type)
    if (isDateField) {
        return value
            ? moment(value as moment.MomentInput, moment.ISO_8601)?.format(
                  getDateFormat(dateFieldMeta?.type === FieldType.dateTime, dateFieldMeta?.type === FieldType.dateTimeWithSeconds, false)
              )
            : null
    }

    const { type, digits, nullable, currency, digitGrouping } = (fieldMeta as AppNumberFieldMeta) || {}

    const isNumberField = [FieldType.number, FieldType.money, FieldType.percent].includes(type)
    if (isNumberField) {
        return (
            NumberInputFormat[type](value as number, digits, nullable, digitGrouping) +
            (type === FieldType.money && currency ? ` ${currency}` : '')
        )
    }

    const timeFieldMeta = fieldMeta as ITimePickerFieldMeta
    const isTimeField = (timeFieldMeta?.type as string) === CustomFieldTypes.Time
    if (isTimeField) {
        return moment.parseZone(value as string | null)?.format(timeFieldMeta.format ?? 'HH:mm:ss')
    }

    return value
}

/**
 * Replaces tokens in a template string with object field values.
 *
 * Example:
 * const item = { color1: 'Green', color2: 'Blue' }
 * const templatedString = 'Color is ${color1} ${color2:Purple} ${color3:Purple}'
 * format(templateString, item) // => 'Green Blue Purple'
 *
 * @param templatedString Patterned string
 * @param item An object in the fields of which tokens should be searched
 * @param fields
 * @param options
 */
const convertTemplatedString = (
    templatedString: string,
    item: Omit<DataItem, 'vstamp'> | undefined,
    fields?: WidgetField[],
    options?: { opacity?: number }
): ReactNode => {
    if (!templatedString) {
        return ''
    }

    // If the regular expression contains capturing parentheses, then each time separator is matched the results (including any undefined results) of the capturing parentheses are spliced into the output array.
    return (
        <>
            {templatedString.split(TAG_PLACEHOLDER_FULL).reduce<ReactNode[]>((acc, str, index) => {
                const value = str.match(TAG_PLACEHOLDER_VALUE)

                if (value !== null) {
                    const [key] = value[1].split(':')
                    const field = getFieldMeta(key, fields)
                    const staticBgColor = field?.bgColor
                    const bgColorKey = field?.bgColorKey
                    const dynamicBgColor = bgColorKey ? (item?.[bgColorKey] as string) : undefined
                    const normalizedValue = getPlaceholderText(value[1], item, fields)
                    const bgColor = dynamicBgColor || staticBgColor

                    acc.push(
                        bgColor ? (
                            <span
                                key={index}
                                className={cn({ [styles.tag]: bgColor })}
                                style={{
                                    display: 'inline-block',
                                    backgroundColor: bgColor && options?.opacity ? addAlphaToHex(bgColor, options?.opacity) : bgColor
                                }}
                            >
                                {normalizedValue}
                            </span>
                        ) : (
                            normalizedValue
                        )
                    )
                } else if (str?.length) {
                    acc.push(str)
                }

                return acc
            }, [])}
        </>
    )
}

const isTemplate = (templatedString: string): boolean => {
    if (!templatedString) {
        return false
    }

    return templatedString.match(TAG_PLACEHOLDER_FULL) !== null
}

export function getWidgetTitle(str: string, record?: Omit<DataItem, 'vstamp'>, fields?: WidgetField[], options?: { opacity?: number }) {
    if (isTemplate(str)) {
        return convertTemplatedString(str, record, fields, options)
    } else {
        return <>{str}</>
    }
}

/**
 * The title as text with the values of the record, as getWidgetTitle shows them, for the Excel export.
 * Not utils.getFieldTitle of @cxbox-ui/core: it puts the raw value, the screen formats it by the field type.
 */
export function getWidgetTitleText(str: string, record?: Omit<DataItem, 'vstamp'>, fields?: WidgetField[]) {
    if (!str) {
        return str
    }

    return str.replace(TAG_PLACEHOLDER_FULL, token => getPlaceholderText(token.slice(2, -1), record, fields))
}
