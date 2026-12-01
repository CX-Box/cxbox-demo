import { filter, ignoreElements, Observable, take, tap } from 'rxjs'
import { AnyAction } from 'redux'
import { treeActions } from '@slices/tree'
import { isDefined } from '@utils/isDefined'

/**
 * Stops a request of a tree when the tree is reloaded: the first root page is requested again (a record change of the
 * parent, an action, a page, a sorter). What the request brings belongs to the tree before the reload.
 * The reload owns the loading state of the root, so nothing is emitted here.
 */
export const cancelByTreeReload = (action$: Observable<AnyAction>, bcName: string, cancel?: () => void) =>
    action$.pipe(
        filter(
            action =>
                treeActions.fetchChildNodeData.match(action) &&
                action.payload.bcName === bcName &&
                !isDefined(action.payload.parentId) &&
                !action.payload.more
        ),
        take(1),
        tap(() => cancel?.()),
        ignoreElements()
    )
