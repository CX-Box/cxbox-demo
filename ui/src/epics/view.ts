import { RootEpic, RootState } from '@store'
import { catchError, concat, EMPTY, filter, mergeMap, of, race, switchMap } from 'rxjs'
import { isAnyOf, nanoid } from '@reduxjs/toolkit'
import {
    OperationError,
    OperationErrorEntity,
    OperationPostInvokeAny,
    OperationPostInvokeType,
    OperationPreInvoke,
    OperationTypeCrud,
    PendingValidationFailsFormat,
    PopupWidgetTypes,
    utils,
    WidgetMeta
} from '@cxbox-ui/core'
import { EMPTY_ARRAY, FIELDS } from '@constants'
import { actions, sendOperationSuccess, setBcCount } from '@actions'
import { buildBcUrl } from '@utils/buildBcUrl'
import { AxiosError } from 'axios'
import { postOperationRoutine } from './utils/postOperationRoutine'
import { AppWidgetGroupingHierarchyMeta, AppWidgetMeta } from '@interfaces/widget'
import { getGroupingHierarchyWidget } from '@utils/groupingHierarchy'
import { DataItem } from '@cxbox-ui/schema'
import { postInvokeHasRefreshBc } from '@utils/postInvokeHasRefreshBc'
import { getInternalWidgets } from '@utils/getInternalWidgets'
import { closePopupRules } from './utils/closePopup'
import { cancelByTreeReload } from './utils/cancelByTreeReload'
import { isDefined } from '@utils/isDefined'
import { SECONDARY_DEFAULT_PAGINATION_TYPE_WITH_COUNT } from '@constants/pagination'
import { findWidgetHasCount } from '@features/pagination/utils/common'
import { treeActions, BcTreeState } from '@slices/tree'
import { FilterType } from '@interfaces/filters'
import { isTreeWidget } from '@constants/widget'
import { DEFAULT_TREE_PARENT_FIELD_KEY, normalizeNodeId } from '@utils/tree'
import { selectBcFilters } from '@selectors/selectors'
import { TREE_ROOT_ID } from '@constants/tree'
import { warnDrillDownSettingCase, warnDrillDownType } from '@features/drillDown'

const createShowConditionChecker = (state: RootState) => {
    // A new checker per event prevents reusing results after pending values change.
    const visibilityByWidget = new Map<WidgetMeta, boolean>()

    return (widget: WidgetMeta) => {
        const cachedVisibility = visibilityByWidget.get(widget)
        if (cachedVisibility !== undefined) {
            return cachedVisibility
        }

        const conditionBcName = widget.showCondition?.bcName as string
        const isWidgetShown = utils.checkShowCondition(
            widget.showCondition,
            state.screen.bo.bc[conditionBcName]?.cursor || '',
            state.data[conditionBcName],
            state.view.pendingDataChanges
        )
        visibilityByWidget.set(widget, isWidgetShown)
        return isWidgetShown
    }
}

const getRelatedBcUpdates = (state: RootState, activeBcName: string) => {
    const { widgets } = state.view
    const bcByName = state.screen.bo.bc
    const isWidgetShown = createShowConditionChecker(state)
    const relatedWidgetByBcName: Record<string, WidgetMeta> = {}

    widgets.forEach(widget => {
        if (
            !relatedWidgetByBcName[widget.bcName] &&
            widget.showCondition?.bcName === activeBcName &&
            widget.bcName !== activeBcName &&
            isWidgetShown(widget)
        ) {
            relatedWidgetByBcName[widget.bcName] = widget
        }
    })

    const relatedWidgets = Object.values(relatedWidgetByBcName)
    const dataRequestByBcName = new Map<string, { bcName: string; widgetName: string }>()
    relatedWidgets.forEach(({ bcName }) => {
        const bc = bcByName[bcName]
        if (!bc || bc.loading || state.data[bcName] !== undefined) {
            return
        }

        const widget = widgets.find(widget => widget.bcName === bcName && !PopupWidgetTypes.includes(widget.type) && isWidgetShown(widget))
        if (!widget) {
            return
        }

        let bcNameToFetch = bcName
        let parentBcName = bc.parentName
        // An ancestor's cursor is sufficient for the child URL; its data need not be loaded.
        while (parentBcName && !bcByName[parentBcName]?.cursor) {
            // An ancestor with loaded data and no cursor is empty: there is nothing to fetch for its descendants.
            if (!bcByName[parentBcName] || state.data[parentBcName] !== undefined) {
                return
            }
            bcNameToFetch = parentBcName
            parentBcName = bcByName[parentBcName].parentName
        }
        if (bcByName[bcNameToFetch].loading) {
            return
        }
        while (parentBcName) {
            if (!bcByName[parentBcName]?.cursor) {
                return
            }
            parentBcName = bcByName[parentBcName].parentName
        }

        if (!dataRequestByBcName.has(bcNameToFetch)) {
            dataRequestByBcName.set(bcNameToFetch, { bcName: bcNameToFetch, widgetName: widget.name })
        }
    })

    // Descendants receive both data and rowMeta through their ancestor's fetch cascade.
    const hasNoDataFetchAncestor = (bcName: string) => {
        let parentBcName = bcByName[bcName]?.parentName
        while (parentBcName) {
            if (dataRequestByBcName.has(parentBcName)) {
                return false
            }
            parentBcName = bcByName[parentBcName]?.parentName
        }
        return true
    }

    // The rowMeta url needs the cursors of all the ancestors, e.g. there is no cursor in an empty ancestor.
    const hasAncestorCursors = (bcName: string) => {
        let parentBcName = bcByName[bcName]?.parentName
        while (parentBcName) {
            if (!bcByName[parentBcName]?.cursor) {
                return false
            }
            parentBcName = bcByName[parentBcName].parentName
        }
        return true
    }

    return {
        dataRequests: Array.from(dataRequestByBcName.values()).filter(({ bcName }) => hasNoDataFetchAncestor(bcName)),
        rowMetaRequests: relatedWidgets
            .filter(({ bcName }) => !dataRequestByBcName.has(bcName) && hasNoDataFetchAncestor(bcName) && hasAncestorCursors(bcName))
            .map(({ bcName, name: widgetName }) => ({ bcName, widgetName }))
    }
}

export const updateRowMetaForRelatedBcEpic: RootEpic = (action$, state$) =>
    action$.pipe(
        filter(actions.forceActiveRmUpdate.match),
        switchMap(action => {
            const { dataRequests, rowMetaRequests } = getRelatedBcUpdates(state$.value, action.payload.bcName)

            return concat(
                ...rowMetaRequests.map(request => of(actions.bcFetchRowMeta(request))),
                ...dataRequests.map(request => of(actions.bcFetchDataRequest(request)))
            )
        })
    )

const bcFetchCountEpic: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(
            isAnyOf(
                actions.bcFetchDataSuccess,
                actions.selectView,
                actions.setAlternativePaginationType,
                treeActions.fetchChildNodeDataSuccess,
                treeActions.applyFilterSuccess
            )
        ),
        mergeMap(action => {
            const state = state$.value

            if (actions.selectView.match(action)) {
                const widgets = state.view.widgets as AppWidgetMeta[]
                const alternativePagination = state.screen.alternativePagination
                const data = state.data
                const bcList = [...new Set(widgets.map(widget => widget.bcName))]
                const missingCountsBcNames = bcList.filter(
                    bc => findWidgetHasCount(bc, widgets, alternativePagination) && !(bc in state.view.bcRecordsCount) && bc in data
                )
                return concat(
                    ...missingCountsBcNames.map(bc => {
                        const screenName = state.screen.screenName
                        const filters = utils.getFilters(state.screen.filters[bc] || EMPTY_ARRAY)
                        const bcUrl = buildBcUrl(bc)
                        return api.fetchBcCount(screenName, bcUrl, filters).pipe(
                            mergeMap(({ data }) => of(setBcCount({ bcName: bc, count: data }))),
                            catchError((error: AxiosError) => utils.createApiErrorObservable(error))
                        )
                    })
                )
            }

            const widgets = state.view.widgets as AppWidgetMeta[]
            const screenName = state.screen.screenName

            if (treeActions.applyFilterSuccess.match(action)) {
                const { bcName } = action.payload
                const widgetWithCount = findWidgetHasCount(bcName, widgets, state.screen.alternativePagination)
                const treeState = state.tree[bcName]

                if (!widgetWithCount || treeState?.filterPagination.count !== undefined) {
                    return EMPTY
                }

                const parentIdFieldKey =
                    (widgets.find(widget => widget.bcName === bcName && isTreeWidget(widget)) as AppWidgetMeta | undefined)?.options?.tree
                        ?.parentIdFieldKey ?? DEFAULT_TREE_PARENT_FIELD_KEY
                const userFilters = selectBcFilters(state, bcName)?.filter(filter => filter.fieldName !== parentIdFieldKey) ?? []
                const bcUrl = buildBcUrl(bcName)

                // The count of the tree before a reload (another parent record, a sorter) must not reach the new tree
                return race(
                    cancelByTreeReload(action$, bcName),
                    api.fetchBcCount(screenName, bcUrl, utils.getFilters(userFilters)).pipe(
                        mergeMap(({ data: count }) => of(treeActions.setFilterCount({ bcName, count }))),
                        catchError((error: AxiosError) => utils.createApiErrorObservable(error))
                    )
                )
            }

            if (treeActions.fetchChildNodeDataSuccess.match(action)) {
                const { bcName, parentId } = action.payload
                if (parentId === undefined) {
                    return EMPTY
                }

                const widgetWithCount = findWidgetHasCount(action.payload.bcName, widgets, state.screen.alternativePagination)
                // The key of the tree of this bc: the trees of a view may have different keys
                const parentIdFieldKey =
                    (widgets.find(widget => widget.bcName === bcName && isTreeWidget(widget)) as AppWidgetMeta | undefined)?.options?.tree
                        ?.parentIdFieldKey ?? DEFAULT_TREE_PARENT_FIELD_KEY
                if (widgetWithCount) {
                    const parentFilter = {
                        fieldName: parentIdFieldKey,
                        type: parentId === null ? FilterType.specified : FilterType.equals,
                        value: parentId === null ? false : parentId
                    }

                    const filters = utils.getFilters([parentFilter])
                    const bcUrl = buildBcUrl(bcName)
                    return race(
                        cancelByTreeReload(action$, bcName),
                        api.fetchBcCount(screenName, bcUrl, filters).pipe(
                            mergeMap(({ data: count }) => {
                                return concat(
                                    parentId === null ? of(setBcCount({ bcName, count })) : EMPTY,
                                    of(treeActions.setTreeChildCount({ parentId, bcName, count }))
                                )
                            }),
                            catchError((error: AxiosError) => utils.createApiErrorObservable(error))
                        )
                    )
                }

                return EMPTY
            }

            let widgetWithCount = null
            // TODO add the logic for working with AlternativePagination for the tree
            if (
                actions.setAlternativePaginationType.match(action) &&
                action.payload.type === SECONDARY_DEFAULT_PAGINATION_TYPE_WITH_COUNT
            ) {
                widgetWithCount = widgets?.find(item => item.name === action.payload.widgetName)
            }

            if (actions.bcFetchDataSuccess.match(action)) {
                widgetWithCount = findWidgetHasCount(action.payload.bcName, widgets, state.screen.alternativePagination)
            }

            if (widgetWithCount) {
                const bcName = widgetWithCount.bcName
                const screenName = state.screen.screenName
                const filters = utils.getFilters(state.screen.filters[bcName] || EMPTY_ARRAY)
                const bcUrl = buildBcUrl(bcName)
                return api.fetchBcCount(screenName, bcUrl, filters).pipe(
                    mergeMap(({ data }) => of(setBcCount({ bcName, count: data }))),
                    catchError((error: AxiosError) => utils.createApiErrorObservable(error))
                )
            } else {
                return EMPTY
            }
        }),
        catchError(err => {
            console.error(err)
            return EMPTY
        })
    )

/**
 * Handle any `sendOperationEpic` action which is not part of built-in operations types
 *
 * Request will be send to `custom-action/${screenName}/${bcUrl}?_action=${action.payload.type}` endpoint,
 * with pending changes of the widget as requst body.
 *
 * Fires sendOperationSuccess, bcForceUpdate and postOperationRoutine
 */
export const sendOperationEpic: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(actions.sendOperation.match),
        filter(action => utils.matchOperationRole('none', action.payload, state$.value as any)),
        mergeMap(action => {
            const state = state$.value
            const screenName = state.screen.screenName
            const { bcName, operationType, widgetName } = action.payload
            // TODO: Remove conformOperation n 2.0.0
            const confirm = action.payload.confirmOperation?.type || action.payload.confirm
            const bcUrl = buildBcUrl(bcName, true, state)
            const bc = bcName ? state.screen.bo.bc[bcName] : undefined
            const rowMeta = bcUrl ? state.view.rowMeta[bcName]?.[bcUrl] : undefined
            const cursor = bc?.cursor
            const record = state.data[bcName]?.find(item => item.id === bc?.cursor)
            const filters = state.screen.filters[bcName]
            const sorters = state.screen.sorters[bcName]
            const selectedRows = state.view.selectedRows[bcName]
            const flattenBcOperations = rowMeta?.actions ? utils.flattenOperations(rowMeta?.actions) : undefined
            const currentOperation = flattenBcOperations?.find(operation => operation.type === operationType)
            const currentOperationScope = currentOperation?.scope as string
            const ids =
                currentOperation?.scope === 'mass' && selectedRows?.length
                    ? selectedRows.map(
                          (row): Omit<DataItem, 'vstamp'> => ({
                              id: row.id as string,
                              // mass signing: files of the row, or its result if the frontend could not process it
                              options: row.options,
                              success: row.success,
                              errorMessage: row.errorMessage
                          })
                      )
                    : undefined
            const isMassOperation = currentOperationScope === 'mass'
            const treeEnabled = state.view.widgets?.some(widget => widget.bcName === bcName && isTreeWidget(widget))

            const pendingChanges = utils.removeDisabledFields(state.view.pendingDataChanges[bcName]?.[bc?.cursor as string], rowMeta)

            let data = record && ({ ...pendingChanges, vstamp: record.vstamp } as DataItem)
            const defaultSaveOperation =
                state.view.widgets?.find(item => item.name === widgetName)?.options?.actionGroups?.defaultSave ===
                    action.payload.operationType && actions.changeLocation.match(action.payload?.onSuccessAction?.type)
            const params: Record<string, string> = {
                _action: operationType,
                scope: currentOperationScope,
                ...utils.getFilters(filters),
                ...utils.getSorters(sorters)
            }
            if (confirm) {
                params._confirm = confirm
            }

            if (isMassOperation) {
                data = {
                    ...data,
                    [FIELDS.MASS_OPERATION.MASS_IDS]: ids
                } as DataItem
            }

            const context = { widgetName: action.payload.widgetName }
            return api.customAction(screenName, bcUrl, data, context, params).pipe(
                mergeMap(response => {
                    const postInvoke = response.postActions?.[0] as OperationPostInvokeAny & { bc?: string }
                    const dataItem = response.record
                    // TODO: Remove in 2.0.0 in favor of postInvokeConfirm (is this todo needed?)
                    const preInvoke = response.preInvoke as OperationPreInvoke
                    const responseIds = response[FIELDS.MASS_OPERATION.MASS_IDS]
                    // the answer can come after the user left the mass operation or started another one:
                    // its step and rows must not get into the next one
                    const massViewerMode = state$.value.screen.viewerMode[bcName]
                    const massOperationOpen =
                        isMassOperation && massViewerMode?.mode === 'mass' && massViewerMode.operationType === operationType
                    const showMassResults = massOperationOpen && !!responseIds
                    const hasDataItem = !!dataItem && isDefined(dataItem[FIELDS.TECHNICAL.ID])
                    const refreshNodeId = treeEnabled && !hasDataItem ? cursor ?? undefined : undefined
                    const withoutBcForceUpdate =
                        postInvokeHasRefreshBc(bcName, postInvoke) || isMassOperation || (treeEnabled && hasDataItem)

                    // defaultSaveOperation mean that executed custom autosave and postAction will be ignored
                    // drop pendingChanges and onSuccessAction execute instead
                    return concat(
                        of(actions.setOperationFinished({ bcName, operationType })),
                        defaultSaveOperation
                            ? action?.payload?.onSuccessAction
                                ? concat(of(actions.bcCancelPendingChanges({ bcNames: [bcName] })), of(action.payload.onSuccessAction))
                                : EMPTY
                            : concat(
                                  of(actions.sendOperationSuccess({ bcName, cursor: cursor as string, dataItem })),
                                  massOperationOpen && action.payload.onSuccessAction ? of(action.payload.onSuccessAction) : EMPTY,
                                  showMassResults ? of(actions.clearSelectedRows({ bcName })) : EMPTY,
                                  showMassResults ? of(actions.selectRows({ bcName, dataItems: responseIds })) : EMPTY,
                                  isMassOperation ? EMPTY : of(actions.deselectTableRow()),
                                  withoutBcForceUpdate ? EMPTY : of(actions.bcForceUpdate({ bcName, nodeId: refreshNodeId })),
                                  ...(isMassOperation
                                      ? // a late answer must not leave its postInvoke for a mass operation opened again
                                        [
                                            massOperationOpen
                                                ? of(actions.setPendingPostInvoke({ bcName, operationType, postInvoke }))
                                                : EMPTY
                                        ]
                                      : postOperationRoutine(widgetName, postInvoke, preInvoke, operationType, bcName))
                              )
                    )
                }),
                catchError((e: AxiosError) => {
                    console.error(e)
                    let viewError: string = null as any
                    let entityError: OperationErrorEntity = null as any
                    const operationError = e.response?.data as OperationError
                    if (e.response?.data === Object(e.response?.data)) {
                        entityError = operationError?.error?.entity as OperationErrorEntity
                        viewError = operationError?.error?.popup?.[0] as string
                    }
                    return concat(
                        of(actions.setOperationFinished({ bcName, operationType })),
                        of(actions.sendOperationFail({ bcName, bcUrl, viewError, entityError })),
                        utils.createApiErrorObservable(e, context)
                    )
                })
            )
        })
    )

const applyPendingPostInvokeEpic: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(actions.applyPendingPostInvoke.match),
        mergeMap(action => {
            const { bcName, operationType, widgetName, postInvoke } = action.payload

            return concat(...postOperationRoutine(widgetName ?? '', postInvoke, null as any, operationType, bcName))
        })
    )

/**
 * It sends customAction request for `file-upload-save` endpoint with `bulkIds` dataEpics.ts
 * containing ids of uploaded files.
 * On success it fires `sendOperationSuccess`, `bcForceUpdate` and `closeViewPopup` actions
 * to refresh business component and close popup.
 *
 * It also launces postOperationRoutine to handle pre and post invokes.
 *
 */
export const fileUploadConfirmEpic: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(actions.bulkUploadFiles.match),
        mergeMap(action => {
            /**
             * Default implementation for `fileUploadConfirmEpic` epic
             *
             * It sends customAction request for `file-upload-save` endpoint with `bulkIds` dataEpics.ts
             * containing ids of uploaded files.
             * On success it fires `sendOperationSuccess`, `bcForceUpdate` and `closeViewPopup` actions
             * to refresh business component and close popup.
             *
             * It also launces postOperationRoutine to handle pre and post invokes.
             */
            const state = state$.value
            const isPopup = action.payload.isPopup ?? true
            const bcName = action.payload.bcName ?? state.view.popupData?.bcName
            const bcUrl = buildBcUrl(bcName as string, true, state)
            const widgetsWithCurrentBc = state.view.widgets.filter(item => item.bcName === bcName)
            const widgetWithGroupingHierarchy = getGroupingHierarchyWidget(
                widgetsWithCurrentBc as AppWidgetGroupingHierarchyMeta[],
                bcName as string
            )
            const isGroupingHierarchy = !!widgetWithGroupingHierarchy
            const widget = widgetWithGroupingHierarchy ?? widgetsWithCurrentBc[0]
            const widgetName = widget?.name
            const data = action.payload.fileIds.map(id => ({
                id: id,
                _associate: true,
                vstamp: 0
            }))

            return api.associate(state.screen.screenName, bcUrl, data, null as any).pipe(
                mergeMap(response => {
                    const postInvoke = response.postActions?.[0]
                    const preInvoke = response.preInvoke
                    const isRefreshCurrentBc = postInvoke?.type === OperationPostInvokeType.refreshBC
                    const needBcForceUpdate = !isRefreshCurrentBc
                    if (isGroupingHierarchy) {
                        // Needed for local data update without additional request
                        const newDataItems = response.records
                        const allData = [...newDataItems, ...(state.data[bcName as string] || {})]
                        const oldCursor = state.screen.bo.bc[bcName as string]?.cursor
                        const newItem = newDataItems?.length && newDataItems.find((item: DataItem) => item.id)
                        const newCursor = newItem ? newItem.id : (getCursor(allData, oldCursor) as string)
                        const cursorHasChange = bcName && newCursor !== oldCursor

                        return concat(
                            of(actions.sendOperationSuccess({ bcName: bcName as string, cursor: null as any, newDataItems })),
                            cursorHasChange
                                ? of(
                                      actions.bcChangeCursors({
                                          cursorsMap: {
                                              [bcName]: newCursor
                                          }
                                      })
                                  )
                                : EMPTY,
                            cursorHasChange ? of(actions.bcFetchRowMeta({ widgetName, bcName })) : EMPTY,
                            isPopup ? of(actions.closeViewPopup(null)) : EMPTY,
                            ...postOperationRoutine(widgetName as string, postInvoke, preInvoke, OperationTypeCrud.save, bcName as string)
                        )
                    }
                    return concat(
                        of(actions.sendOperationSuccess({ bcName: bcName as string, cursor: null as any })),
                        needBcForceUpdate ? of(actions.bcForceUpdate({ bcName: bcName as string })) : EMPTY,
                        isPopup ? of(actions.closeViewPopup(null)) : EMPTY,
                        ...postOperationRoutine(widgetName as string, postInvoke, preInvoke, OperationTypeCrud.save, bcName as string)
                    )
                }),
                catchError((error: any) => {
                    console.error(error)
                    return utils.createApiErrorObservable(error)
                })
            )
        })
    )

const getCursor = (data: DataItem[], prevCursor: string | null) => {
    const newCursor = data[0]?.id
    const cursorShouldChange = !data.some(i => i.id === prevCursor)
    return cursorShouldChange ? newCursor : prevCursor
}

export const getTreeDeleteCursor = (tree: BcTreeState | undefined, cursor: string): string | null => {
    if (!tree) {
        return null
    }

    const node = tree.nodes[cursor]
    const parentId = normalizeNodeId(node?.[tree.parentIdFieldKey ?? DEFAULT_TREE_PARENT_FIELD_KEY])
    const rawSiblings = tree.childIdsByParent[parentId] ?? []
    const visibleNodeIds = tree.filterActive ? new Set(tree.visibleNodeIdsForHidden) : null
    const siblings = visibleNodeIds ? rawSiblings.filter(id => visibleNodeIds.has(String(id))) : rawSiblings
    const nodeIndex = siblings.indexOf(cursor)

    return (
        siblings[nodeIndex - 1] ??
        siblings[nodeIndex + 1] ??
        (parentId !== TREE_ROOT_ID && tree.nodes[parentId] && (!visibleNodeIds || visibleNodeIds.has(parentId)) ? parentId : undefined) ??
        tree.childIdsByParent[TREE_ROOT_ID]?.find(id => id !== cursor && (!visibleNodeIds || visibleNodeIds.has(String(id)))) ??
        (visibleNodeIds ? tree.visibleNodeIdsForHidden?.find(id => id !== cursor && !!tree.nodes[id]) : undefined) ??
        null
    )
}

export const bcDeleteDataEpic: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(actions.sendOperation.match),
        filter(action => utils.matchOperationRole(OperationTypeCrud.delete, action.payload, state$.value as any)),
        mergeMap(action => {
            const state = state$.value
            const widgetName = action.payload.widgetName
            const widget = state.view.widgets.find(item => item.name === widgetName)
            const bcName = action.payload.bcName
            const cursor = state.screen.bo.bc[bcName]?.cursor as string
            const bcUrl = buildBcUrl(bcName, true, state)
            const context = { widgetName: action.payload.widgetName }
            const isTargetFormatPVF = state.view.pendingValidationFailsFormat === PendingValidationFailsFormat.target

            return api.deleteBcData(state.screen.screenName, bcUrl, context).pipe(
                mergeMap(data => {
                    const postInvoke = data.postActions?.[0]

                    const isGroupingHierarchy = widget?.type === 'GroupingHierarchy'
                    if (isGroupingHierarchy) {
                        const oldData = state.data[bcName]
                        const indexOfRemovedElement = oldData?.findIndex(item => item.id === cursor)
                        const previousElementIndex = indexOfRemovedElement > 0 ? indexOfRemovedElement - 1 : -1
                        const newData = oldData.filter(dataItem => dataItem.id !== cursor)
                        const previousCursor = oldData?.[previousElementIndex]?.id ?? newData[0]?.id ?? null

                        const bcMeta = state.screen.bo.bc[bcName]
                        const actions$ = []

                        if (bcMeta.hasNext || bcMeta.page !== 1 || bcMeta.limit === oldData.length) {
                            actions$.push(of(actions.bcFetchDataRequest({ bcName, widgetName })))
                        } else {
                            actions$.push(
                                of(actions.updateBcData({ bcName, data: newData })),
                                of(actions.bcChangeCursors({ cursorsMap: { [bcName]: previousCursor } })),
                                of(actions.bcFetchRowMeta({ widgetName, bcName }))
                            )
                        }

                        return concat(
                            of(actions.setOperationFinished({ bcName, operationType: OperationTypeCrud.delete })),
                            isTargetFormatPVF ? of(actions.bcCancelPendingChanges({ bcNames: [bcName] })) : EMPTY,
                            ...actions$,
                            postInvoke ? of(actions.processPostInvoke({ bcName, postInvoke, cursor, widgetName })) : EMPTY
                        )
                    }

                    const treeEnabled =
                        !!state.tree[bcName] && state.view.widgets.some(widget => widget.bcName === bcName && isTreeWidget(widget))
                    if (treeEnabled) {
                        const tree = state.tree[bcName]
                        const newCursor = getTreeDeleteCursor(tree, cursor)

                        return concat(
                            of(actions.setOperationFinished({ bcName, operationType: OperationTypeCrud.delete })),
                            isTargetFormatPVF ? of(actions.bcCancelPendingChanges({ bcNames: [bcName] })) : EMPTY,
                            of(
                                treeActions.removeNode({
                                    bcName,
                                    nodeId: cursor,
                                    limit: widget?.limit || state.screen.bo.bc[bcName]?.limit
                                })
                            ),
                            of(actions.bcChangeCursors({ cursorsMap: { [bcName]: newCursor! } })),
                            of(actions.bcFetchRowMeta({ widgetName, bcName })),
                            postInvoke ? of(actions.processPostInvoke({ bcName, postInvoke, cursor, widgetName })) : EMPTY
                        )
                    }

                    return concat(
                        of(actions.setOperationFinished({ bcName, operationType: OperationTypeCrud.delete })),
                        isTargetFormatPVF ? of(actions.bcCancelPendingChanges({ bcNames: [bcName] })) : EMPTY,
                        of(actions.bcFetchDataRequest({ bcName, widgetName })),
                        postInvoke ? of(actions.processPostInvoke({ bcName, postInvoke, cursor, widgetName })) : EMPTY
                    )
                }),
                catchError((error: any) => {
                    console.error(error)
                    return concat(
                        of(actions.setOperationFinished({ bcName, operationType: OperationTypeCrud.delete })),
                        of(actions.bcDeleteDataFail({ bcName })),
                        utils.createApiErrorObservable(error, context)
                    )
                })
            )
        })
    )

export const forceUpdateRowMeta: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(actions.forceUpdateRowMeta.match),
        mergeMap(action => {
            const state = state$.value
            const { bcName, onSuccessAction } = action.payload
            const cursor = action.payload.cursor ?? (state.screen.bo.bc[bcName]?.cursor as string)
            const bcUrl = buildBcUrl(bcName, true, state)
            const pendingChanges = state.view.pendingDataChanges[bcName]?.[cursor]
            const pendingChangesNow = state.view.pendingDataChangesNow[bcName]?.[cursor]
            const currentRecordData = state.data[bcName]?.find(record => record.id === cursor)
            const requestId = nanoid()

            return concat(
                of(actions.addPendingRequest({ request: { requestId, type: 'force-active' } })),
                api
                    .getRmByForceActive(
                        state.screen.screenName,
                        bcUrl,
                        {
                            ...pendingChanges,
                            vstamp: currentRecordData?.vstamp as number
                        },
                        pendingChangesNow
                    )
                    .pipe(
                        mergeMap(data => {
                            return concat(
                                of(actions.removePendingRequest({ requestId })),
                                of(
                                    actions.forceActiveRmUpdate({
                                        rowMeta: data,
                                        currentRecordData: currentRecordData as DataItem,
                                        bcName,
                                        bcUrl,
                                        cursor
                                    })
                                ),
                                onSuccessAction
                                    ? of({
                                          ...onSuccessAction,
                                          payload: {
                                              ...onSuccessAction.payload,
                                              wasForcedUpdate: true
                                          }
                                      })
                                    : EMPTY
                            )
                        }),
                        catchError((e: AxiosError) => {
                            console.error(e)

                            return concat(of(actions.removePendingRequest({ requestId })), utils.createApiErrorObservable(e))
                        })
                    )
            )
        })
    )

const closePopupEpic: RootEpic = (action$, state$) =>
    action$.pipe(
        filter(isAnyOf(sendOperationSuccess, actions.bcSaveDataSuccess)),
        switchMap(action => {
            const state = state$.value

            const closeAction = closePopupRules.map(rule => rule(state, action)).find(isDefined)
            return closeAction ? of(closeAction) : EMPTY
        })
    )

const collapseWidgetsByDefaultEpic: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(actions.selectView.match),
        mergeMap(() => {
            const viewName = state$.value.view.name
            const viewGroups = state$.value.view.groups
            const collapsedWidgets = state$.value.screen.collapsedWidgets?.[viewName]

            const result = viewGroups
                ?.filter(
                    viewGroup =>
                        viewGroup.collapsedCondition?.default === true &&
                        viewGroup.widgetNames?.length &&
                        !collapsedWidgets?.includes(viewGroup.widgetNames?.[0])
                )
                .map(viewGroup => of(actions.setCollapsedWidgets({ viewName: viewName, widgetNameGroup: viewGroup.widgetNames })))

            return result?.length ? concat(...result) : EMPTY
        })
    )

const checkWidgetsEpic: RootEpic = (action$, state$, { api }) =>
    action$.pipe(
        filter(actions.selectView.match),
        mergeMap(() => {
            const widgets = state$.value.view.widgets as AppWidgetMeta[]
            const widgetsMap = widgets.reduce((acc, widget) => {
                acc[widget.name] = widget
                return acc
            }, {} as Record<string, (typeof widgets)[0]>)
            const popupInternalWidgetsMap = widgets
                .filter(widget => PopupWidgetTypes.includes(widget.type))
                .reduce((acc, widget) => {
                    const internalWidgets = getInternalWidgets([widget])

                    if (internalWidgets.length > 0) {
                        acc[widget.name] = internalWidgets
                    }

                    return acc
                }, {} as Record<string, string[]>)

            Object.entries(popupInternalWidgetsMap).forEach(([widgetName, internalWidgets]) => {
                internalWidgets.forEach(internalWidget => {
                    const popupWidget = widgetsMap[widgetName]
                    const currentInternalWidget = widgetsMap[internalWidget]

                    if (popupWidget?.name && currentInternalWidget?.name && popupWidget.bcName !== currentInternalWidget.bcName) {
                        console.error(
                            `Popup Widget "${popupWidget.name}" has an internal widget "${currentInternalWidget.name}" with another BC, this is not supported."`
                        )
                    }
                })
            })

            warnDrillDownType(widgets)
            warnDrillDownSettingCase(widgets)

            return EMPTY
        })
    )

export const viewEpics = {
    bcFetchCountEpic,
    sendOperationEpic,
    fileUploadConfirmEpic,
    bcDeleteDataEpic,
    forceUpdateRowMeta,
    closePopupEpic,
    updateRowMetaForRelatedBcEpic,
    applyPendingPostInvokeEpic,
    collapseWidgetsByDefaultEpic,
    checkWidgetsEpic
}
