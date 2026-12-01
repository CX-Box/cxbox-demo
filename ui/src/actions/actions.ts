import { AnyAction, createAction } from '@reduxjs/toolkit'
import { actions, BcFilter, interfaces } from '@cxbox-ui/core'
import { OperationPreInvokeCustom } from '@interfaces/operation'
import { NotificationState } from '@interfaces/notification'
import { LoginResponse, RuntimeError } from '@interfaces/session'
import { TableSettingsItem, TableSettingsList, TableSettingsMap } from '@interfaces/tableSettings'
import { FilterGroup } from '@interfaces/filters'
import { FileViewerPopupOptions, WsNotificationPopupOptions } from '@interfaces/view'
import { DataItem } from '@cxbox-ui/core'
import { ViewerModeMass } from '../reducers/screen'
import { PaginationMode } from '@constants/pagination'
import { RequestErrorInfo } from '@utils/requestErrorInfo'
import type { AuthErrorStatusCode } from '../auth/authErrorStatus'

export const SSO_AUTH = createAction('SSO_AUTH')

export type AuthErrorInfo = RequestErrorInfo & { statusCode: AuthErrorStatusCode }

/** Opens AuthErrorPopup after a 401 (the session has expired) or 403 (insufficient permissions) response */
export const showAuthErrorPopup = createAction<AuthErrorInfo>('showAuthErrorPopup')

/** `snoozedUntil`: the popup is not shown again until this time (a timestamp in milliseconds) */
export const closeAuthErrorPopup = createAction<{ snoozedUntil?: number } | undefined>('closeAuthErrorPopup')

/**
 * Declare your redux actions here with action name and payload type
 *
 */
export const changeMenuCollapsed = createAction<boolean>('changeMenuCollapsed')

/**
 * An example of action and payload declaration
 */
export const customAction = createAction<{ customMessage: string }>('customAction')

/**
 * You can expand payload of internal cxbox-ui actions:
 */
export const showViewPopup = createAction<
    ReturnType<typeof actions.showViewPopup>['payload'] & {
        options?: { operation?: ReturnType<typeof processPreInvoke>['payload']; calleeFieldKey?: string }
    }
>('showViewPopup')

export const showFileViewerPopup = createAction<{
    active: boolean
    calleeWidgetName: string
    options: FileViewerPopupOptions
}>('showFileViewerPopup')

export const showWsNotificationPopup = createAction<{
    options: WsNotificationPopupOptions
}>('showWsNotificationPopup')

/**
 * Set the number of records for BC
 */
export const setBcCount = createAction<{
    count: number
    bcName: string
}>('setBcCount')

/**
 * Remove the number of records for BC
 */
export const resetBcCount = createAction<{
    bcName: string
}>('resetBcCount')

export const setRecordForm = createAction<{
    widgetName: string
    bcName: string
    cursor: string
    active: boolean
    create: boolean
    options?: Record<string, unknown>
}>('setRecordForm')

export const partialUpdateRecordForm = createAction<{
    widgetName?: string
    bcName: string
    cursor?: string
    active?: boolean
    create?: boolean
    options?: Record<string, unknown>
}>('partialUpdateRecordForm')

export const resetRecordForm = createAction<{ bcName?: string } | undefined>('resetRecordForm')

export const processPreInvoke = createAction<
    Omit<ReturnType<typeof actions.processPreInvoke>['payload'], 'preInvoke'> & {
        preInvoke: OperationPreInvokeCustom | interfaces.OperationPreInvoke
    }
>('processPreInvoke')

export const loginDone = createAction<LoginResponse>('loginDone')

export const changeNotification = createAction<Partial<NotificationState>>('changeNotification')

export const allNotificationsClosed = createAction('allNotificationsClosed')

export const initTableSettings = createAction<{ rawSettings: TableSettingsList | TableSettingsMap }>('initTableSettings')

export const changeTableSettings = createAction<
    Pick<TableSettingsItem, 'view' | 'widget'> & Partial<Omit<TableSettingsItem, 'view' | 'widget'>>
>('changeTableSettings')

export const resetTableSettings = createAction<Pick<TableSettingsItem, 'view' | 'widget'>>('resetTableSettings')

export const updateIdForFilterGroup = createAction<{ bc: string; prevId: string; newId: string }>('updateIdForFilterGroup')

export const addFilterGroup = createAction<FilterGroup & { id: string; bc: string }>('addFilterGroup')

export const removeFilterGroup = createAction<{ bc: string; id: string }>('removeFilterGroup')

export const changePageLimit = createAction<{ bcName: string; limit: number }>('changePageLimit')
/**
 * sortedGroupKeys - responsible for sorting fields after updating a record for GroupingHierarchy widget
 */
export const bcSaveDataSuccess = createAction<ReturnType<typeof actions.bcSaveDataSuccess>['payload'] & { sortedGroupKeys?: string[] }>(
    'bcSaveDataSuccess'
)
export const bcForceUpdate = createAction<ReturnType<typeof actions.bcForceUpdate>['payload'] & { nodeId?: string }>('bcForceUpdate')
/**
 * sortedGroupKeys - responsible for sorting fields after updating a record for GroupingHierarchy widget
 */
export const sendOperationSuccess = createAction<
    ReturnType<typeof actions.sendOperationSuccess>['payload'] & {
        dataItem?: interfaces.DataItem
        sortedGroupKeys?: string[]
        // needed to save data without reloading the page when bulk loading a file for group hierarchies
        newDataItems?: interfaces.DataItem[]
    }
>('sendOperationSuccess')

export const updateBcData = createAction<{ bcName: string; data: DataItem[] }>('updateBcData')

export const forceUpdateRowMeta = createAction<{ bcName: string; cursor?: string; onSuccessAction?: AnyAction; wasForcedUpdate?: boolean }>(
    'forceUpdateRowMeta'
)

export const setCollapsedWidgets = createAction<{ viewName: string; widgetNameGroup: string[] }>('setCollapsedWidgets')

export const drillDownInNewTab = createAction<{
    widgetName: string
    cursor: string
    fieldKey: string
    copyLink?: boolean
}>('drillDownInNewTab')

export const emptyAction = createAction<undefined | AnyAction>('emptyAction')

export const setViewerMode = createAction<ViewerModeMass>('setViewerMode')

export const resetViewerMode = createAction<{
    bcName: string
}>('resetViewerMode')

export const changeOperationStep = createAction<Pick<ViewerModeMass, 'bcName' | 'step'>>('changeOperationStep')

export const setMassResultFilterEnabled = createAction<{
    bcName: string
    enabled: boolean
}>('setMassResultFilterEnabled')

export const setMassKeepRowMeta = createAction<{
    bcName: string
    keep: boolean
}>('setMassKeepRowMeta')

export const setAlternativePaginationType = createAction<{ widgetName: string; type: PaginationMode }>('setAlternativePaginationType')

export const setFilterGroup = createAction<{ bcName: string; filterGroupName: string | null; additionalFilters?: BcFilter[] }>(
    'setFilterGroup'
)

export const bcAddFilter = createAction<
    ReturnType<typeof actions.bcAddFilter>['payload'] & {
        options?: { cancelResetFiltersGroup?: boolean }
    }
>('bcAddFilter')

export const bcRemoveFilter = createAction<
    ReturnType<typeof actions.bcRemoveFilter>['payload'] & {
        options?: { cancelResetFiltersGroup?: boolean }
    }
>('bcRemoveFilter')

/**
 * Project code should report errors through addRuntimeError from utils/runtimeErrors.
 */
export const addRuntimeErrors = createAction<RuntimeError[]>('addRuntimeErrors')

export const clearRuntimeErrors = createAction('clearRuntimeErrors')
