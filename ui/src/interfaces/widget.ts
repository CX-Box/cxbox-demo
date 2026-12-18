import { EAggFunction } from '@constants/aggregation'
import {
    RadioButtonFieldMeta,
    DictionaryFieldMeta,
    FieldType,
    MultivalueFieldMeta,
    NumberFieldMeta,
    PickListFieldMeta,
    WidgetFormMeta,
    WidgetInfoMeta,
    WidgetListFieldBase,
    WidgetMeta,
    WidgetOptions,
    WidgetTableMeta,
    WidgetTypes
} from '@cxbox-ui/core'
import { FileUploadFieldMeta as CoreFileUploadFieldMeta, WidgetField as CoreWidgetField } from '@cxbox-ui/schema'
import { TableSettingsItem } from '@interfaces/tableSettings'
import { IAggField, IAggLevel } from '@interfaces/groupingHierarchy'
import { PaginationMode } from '@constants/pagination'
import { SignaturePackage, SignatureType } from '@constants/cadesPlugin'
import { TREE_CONFIRM_MODES, TREE_EXPANDED_STATE_AFTER_FILTERS, TREE_SEARCH_MODES } from '@constants/tree'

export enum CustomFieldTypes {
    MultipleSelect = 'multipleSelect',
    Time = 'time',
    SuggestionPickList = 'suggestionPickList',
    RichText = 'richText',
    multivalueTree = 'multivalueTree',
    pickTree = 'pickTree',
    inlinePickTree = 'inline-pickTree'
}

export type AppMultivalueFieldMeta = Omit<MultivalueFieldMeta, 'type'> & {
    type: FieldType.multivalue | CustomFieldTypes.multivalueTree
}

export type AppPickFieldMeta = Omit<PickListFieldMeta, 'type'> & {
    type: FieldType.pickList | FieldType.inlinePickList | CustomFieldTypes.pickTree | CustomFieldTypes.inlinePickTree
    searchSpec?: string
}

export enum CustomWidgetTypes {
    FormPopup = 'FormPopup',
    Steps = 'Steps',
    Funnel = 'Funnel',
    RingProgress = 'RingProgress',
    DashboardList = 'DashboardList',
    AdditionalInfo = 'AdditionalInfo',
    AdditionalList = 'AdditionalList',
    SuggestionPickList = 'SuggestionPickList',
    StatsBlock = 'StatsBlock',
    GroupingHierarchy = 'GroupingHierarchy',
    Pie1D = 'Pie1D',
    Column2D = 'Column2D',
    Line2D = 'Line2D',
    DualAxes2D = 'DualAxes2D',
    RelationGraph = 'RelationGraph',
    FilePreview = 'FilePreview',
    CalendarList = 'CalendarList',
    CalendarYearList = 'CalendarYearList',
    CardList = 'CardList',
    CardCarouselList = 'CardCarouselList',
    Tree = 'Tree',
    AssocTreePopup = 'AssocTreePopup',
    PickTreePopup = 'PickTreePopup'
}

export const removeRecordOperationWidgets: Array<WidgetTypes | string> = [
    WidgetTypes.List,
    CustomWidgetTypes.Tree,
    CustomWidgetTypes.GroupingHierarchy,
    WidgetTypes.PickListPopup,
    CustomWidgetTypes.PickTreePopup,
    WidgetTypes.AssocListPopup,
    CustomWidgetTypes.AssocTreePopup,
    CustomWidgetTypes.CalendarList,
    CustomWidgetTypes.CalendarYearList,
    CustomWidgetTypes.CardList,
    CustomWidgetTypes.CardCarouselList,
    CustomWidgetTypes.RelationGraph
]

export interface StepsWidgetMeta extends WidgetMeta {
    type: CustomWidgetTypes.Steps
    options: WidgetOptions & {
        stepsOptions: {
            stepsDictionaryKey: string
            descriptionFieldKey?: string
        }
    }
}

export interface FunnelWidgetMeta extends WidgetMeta {
    type: CustomWidgetTypes.Funnel
    options?: WidgetOptions & { funnelOptions?: ChartRowsConfig & { dataKey?: string } }
}

export interface RingProgressWidgetMeta extends WidgetMeta {
    type: CustomWidgetTypes.RingProgress
    options: WidgetOptions & {
        ringProgressOptions: ChartRowsConfig & { text: string; numberField: string; descriptionField: string; percentField: string }
    }
}

export type TableWidgetField = WidgetListFieldBase & {
    /**
     * Width (px) to be set for the field when exporting to Excel
     */
    excelWidth?: number
}

export type InternalWidgetStyle = 'inlineForm' | 'popup' | 'inline' | 'none'

export type InternalWidgetOption = {
    widget: string
    style: InternalWidgetStyle
}

export type OperationCustomMode = 'default' | 'file-upload-dnd' | 'default-and-file-upload-dnd'

export type OperationInfo = {
    actionKey: string
    fieldKey?: string
    mode?: OperationCustomMode | string
}

export enum EStatsBcCursor {
    show = 'show',
    none = 'none'
}

export type MassOperationOption = {
    pickMapFieldKey?: string | null
}
export type CalendarOption = {
    valueFieldKey?: string
    startFieldKey?: string
    endFieldKey?: string
    descriptionFieldKey?: string
}

export type CryptoGeneratorTypes = 'signAndEncrypt' | 'encryptAndSign' | 'sign' | 'encrypt'

export type CryptoGeneratorItem = {
    actionName: string
    type?: CryptoGeneratorTypes
    documentFileIdKey?: string
    documentFileNameKey?: string
    signatureFileIdKey?: string
    signatureFileNameKey?: string
    signatureFileBaseNameKey?: string
    signatureType?: SignatureType
    signaturePackage?: SignaturePackage | 'any'
    encryptedFileIdKey?: string
    encryptedFileNameKey?: string
    encryptedFileBaseNameKey?: string
}

export type TreeSearchModes = ValueOf<typeof TREE_SEARCH_MODES> | string
export type TreeExpandedStateAfterFilter = ValueOf<typeof TREE_EXPANDED_STATE_AFTER_FILTERS>

export interface AppWidgetMeta extends WidgetMeta {
    personalFields?: TableSettingsItem | null // TODO make mandatory
    options?: WidgetOptions & {
        title?: {
            bgColor?: string
        }

        primary?: {
            enabled: boolean
            title?: string
        }

        read?: Pick<InternalWidgetOption, 'widget'>
        create?: InternalWidgetOption
        edit?: InternalWidgetOption

        export?: {
            // Part of the file name, by default taken from the widget title
            title?: string
            enabled: boolean
        }

        fullTextSearch?: {
            enabled?: boolean
            placeholder?: string
            highLight?: {
                fieldKeys?: string[]
            }
        }

        additional?: {
            enabled: boolean
            fields: string[]
        }

        filterSetting?: {
            enabled: boolean
        }

        stats?: {
            bcCursor?: EStatsBcCursor
            valueFieldKey?: string
            titleFieldKey?: string
            iconFieldKey?: string
            descriptionFieldKey?: string
            /** Field shown as a colored tag right after the value, like `${field}` in a widget title. */
            tagFieldKey?: string
        }
        card?: { valueFieldKey?: string; titleFieldKey?: string; descriptionFieldKey?: string }
        buttons?: OperationInfo[]
        pagination?: {
            enabled?: boolean
            hideLimitOptions?: boolean
            availableLimitsList?: number[]
            type?: PaginationMode
            alternativeType?: PaginationMode
        }
        groupingHierarchy?: {
            counterMode?: 'none' | 'always' | 'collapsed'
            fields: string[]
            aggFields?: IAggField[]
            aggLevels?: IAggLevel[]
        }
        dual2D?: Dual2DConfig

        massOp?: MassOperationOption

        calendar?: CalendarOption
        cryptoGenerator?: CryptoGeneratorItem[]
        tree?: {
            parentIdFieldKey?: string // default: parentId
            isLeafFieldKey?: string // default: isLeaf
            searchModes?: TreeSearchModes[]
            onFilterApplyNestLevel?: number
            insertPosition?: 'start' | 'end'
            selection?: 'node' | 'nodeAndLeaf' | 'leaf'
            confirms?: (keyof typeof TREE_CONFIRM_MODES)[]
        }
    }
}

export interface AppWidgetTableMeta extends WidgetTableMeta {
    options?: AppWidgetMeta['options']
}

export interface AppWidgetGroupingHierarchyMeta extends Omit<AppWidgetTableMeta, 'type'> {
    type: CustomWidgetTypes.GroupingHierarchy
    options?: AppWidgetTableMeta['options']
}

export interface WidgetFormPopupMeta extends Omit<WidgetFormMeta, 'type'> {
    type: CustomWidgetTypes.FormPopup
}

export interface SuggestionPickListWidgetMeta extends WidgetMeta {
    type: CustomWidgetTypes.SuggestionPickList
    fields: Array<{
        title: string
        key: string
    }>
}

export interface SuggestionPickListField extends Omit<PickListFieldMeta, 'type'> {
    type: CustomFieldTypes.SuggestionPickList
}

export type FilePreviewMode = 'popup' | 'side-panel' | 'inline'

export type FileUploadFieldMeta = CoreFileUploadFieldMeta & {
    width?: number
    minRows?: number
    preview?: {
        /**
         * Enables file previews. Default false.
         */
        enabled: boolean
        /**
         * Key whose value is used for the popup title. If not specified, the file name is taken
         */
        titleKey?: string
        /**
         * The key whose value is used for the tooltip under the popup title. If not specified, the additional attribute is not shown.
         */
        hintKey?: string
        /**
         * Preview display mode: popup (default), side-panel.
         */
        mode?: FilePreviewMode
        /**
         * Includes display of mini-previews for file types for which we can, for the rest there are icons with an eye.
         * The default is false (icons with an eye are shown for all files).
         * Where the value will come from is decided at the project level.
         */
        miniPreview?: boolean
    }
}

export type AppRadioButtonFieldMeta = RadioButtonFieldMeta & {
    displayMode?: 'vertical' | 'horizontal'
    maxRowsPerValue?: number
    editMaxRowsPerValue?: number
}

export type WidgetField = CoreWidgetField | FileUploadFieldMeta

export type AppTextWidgetField = WidgetField & {
    width?: number | string
    minRows?: number
    maxRows?: number
    editMinRows?: number
    editMaxRows?: number
}

export type AppRichTextWidgetField = AppTextWidgetField

export type AppNumberFieldMeta = NumberFieldMeta & {
    currency?: string
}

export const enum EDictionaryMode {
    default = 'default',
    icon = 'icon'
}

export type AppDictionaryFieldMeta = DictionaryFieldMeta & {
    mode?: EDictionaryMode
}

export const enum ETitleMode {
    left = 'left',
    top = 'top'
}

export interface AppWidgetInfoMeta extends WidgetInfoMeta {
    options?: WidgetInfoMeta['options'] & {
        layout?: WidgetOptions['layout'] & {
            titleMode?: ETitleMode
        }
    }
}

export interface AdditionalInfoWidgetMeta extends Omit<WidgetInfoMeta, 'type'> {
    type: string
}

export interface AdditionalListWidgetMeta extends AppWidgetMeta {}

export interface CardCarouselListWidgetMeta extends AppWidgetMeta {}

/** Chart height, set inside the options of each chart type. */
export interface ChartRowsConfig {
    /** Chart height in rows of the standard Form. Omit to keep the chart's own size. */
    maxRows?: number
}

export interface Chart1DConfig extends ChartRowsConfig {
    valueFieldKey: string
    valuePosition?: 'inner' | 'outer'
    titleFieldKey?: string
    iconFieldKey?: string
    descriptionFieldKey?: string[]
    total?: {
        value?: string
        innerSpace?: number
        func?: EAggFunction
        argFieldKeys?: string[]
        description?: string
    }
}

export interface Pie1DWidgetMeta extends Omit<AppWidgetTableMeta, 'type'> {
    type: CustomWidgetTypes.Pie1D
    options: AppWidgetMeta['options'] & {
        chart1D: Chart1DConfig
    }
}

export interface Chart2DConfig extends ChartRowsConfig {
    /**
     * Column2D only. The direction in which the columns grow, as `mode` of RelationGraph: BT (default), TB, LR, RL.
     * The category and value field keys keep their meaning in every direction.
     */
    mode?: 'TB' | 'BT' | 'LR' | 'RL'
    /** Column2D value labels. Omit to keep labels hidden. */
    valuePosition?: 'inner' | 'outer'
    xValueFieldKey: string
    xMax?: number
    xMin?: number
    xStep?: number
    yValueFieldKey: string
    yMax?: number
    yMin?: number
    yStep?: number
    /** Set to null to hide the value axis line. Omit to show it. */
    yLine?: null
    /** Set to null to hide the value axis grid. Omit to show it. */
    yGrid?: null
    /** Set to null to hide the value axis tick labels. Omit to show them. */
    yLabel?: null
    groupFieldKey?: string
    stack?: boolean
    descriptionFieldKey?: string[]
}

export interface Chart2DWidgetMeta extends Omit<AppWidgetTableMeta, 'type'> {
    type: CustomWidgetTypes.Column2D | CustomWidgetTypes.Line2D
    options: AppWidgetMeta['options'] & {
        chart2D: Chart2DConfig
    }
}

export interface Dual2DConfig extends ChartRowsConfig {
    widgets: string[]
}

export interface DualAxes2DWidgetMeta extends Omit<AppWidgetTableMeta, 'type'> {
    type: CustomWidgetTypes.DualAxes2D
}

export interface RelationGraphConfig extends ChartRowsConfig {
    mode?: 'TB' | 'BT' | 'LR' | 'RL'
    dragNode?: boolean
    nodes?: {
        fieldKeys?: [string, string]
        descriptionFieldKeys?: string[]
    }
    edges?: {
        labelFieldKeys?: string[]
        type?: 'polyline' | 'line' | 'arc' | 'quadratic'
    }
}

export interface RelationGraphWidgetMeta extends Omit<AppWidgetTableMeta, 'type'> {
    type: CustomWidgetTypes.RelationGraph
    options: AppWidgetMeta['options'] & {
        relationGraph?: RelationGraphConfig
    }
}
