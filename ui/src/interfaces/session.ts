import { interfaces } from '@cxbox-ui/core'
import { AppWidgetMeta } from '@interfaces/widget'

export enum EFeatureSettingKey {
    fuzzySearch = 'fuzzySearch',
    filterByRangeEnabled = 'filterByRangeEnabled',
    sortEnabled = 'sortEnabled',
    drillDownTooltip = 'drillDownTooltip',
    multiRoleEnabled = 'multiRoleEnabled',
    notificationMode = 'notificationMode',
    appInfoEnv = 'appInfoEnv',
    appInfoColor = 'appInfoColor',
    appInfoDescription = 'appInfoDescription',
    sideBarWordBreak = 'sideBarWordBreak',
    sideBarSearchEnabled = 'sideBarSearchEnabled',
    defaultDate = 'defaultDate',
    appExportExcelLimit = 'appExportExcelLimit',
    timeoutShowMessage = 'timeoutShowMessage',
    seasonalEffectsEnabled = 'seasonalEffectsEnabled',
    webSocketNotificationEnabled = 'webSocketNotificationEnabled',
    browserNavigationWarnEnabled = 'browserNavigationWarnEnabled'
}

export type FeatureSetting = {
    active: boolean
    cacheLoaderName: string | null
    description: string | null
    displayOrder: string | null
    key: EFeatureSettingKey
    language: string | null
    type: string | null
    value: string | null
}

export interface BackendValidationMessage {
    validatorName: string
    title: string
    message: string
    /**
     * An empty list does not restrict the message to a view.
     */
    views: string[]
    widgets: string[]
    executionFailed: boolean
}

export type RuntimeErrorLevel = 'error' | 'warning'

export interface RuntimeError {
    level: RuntimeErrorLevel
    title?: string
    message: string
    widget?: string
    count: number
}

export interface LoginResponse extends interfaces.LoginResponse {
    /** The same value is in the SIEM log (`session: ...`): support finds the requests of the user by it */
    sessionId?: string
    userId: string
    featureSettings?: FeatureSetting[]
    screens: SessionScreen[]
    language?: string | null | undefined
    metaValidation: BackendValidationMessage[]
}

export interface SessionScreen extends interfaces.SessionScreen {
    meta?: ScreenMetaResponse
}

export type NavigationTypes = 'standard'

export interface ViewNavigationGroup extends interfaces.ViewNavigationGroup {
    uid: string | undefined
    child: Array<ViewNavigationGroup | ViewNavigationItem>
}

export interface ViewNavigationItem extends interfaces.ViewNavigationItem {
    uid: string | undefined
}

export interface ScreenMetaResponse extends interfaces.ScreenMetaResponse {
    navigation?: { type?: NavigationTypes; menu: Array<ViewNavigationGroup | ViewNavigationItem> }
    views: ViewMetaResponse[]
}

export interface ViewMetaResponse extends interfaces.ViewMetaResponse {
    widgets: AppWidgetMeta[]
}
