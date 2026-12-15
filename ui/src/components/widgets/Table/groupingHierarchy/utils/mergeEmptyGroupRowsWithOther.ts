import { CustomDataItem } from '@components/widgets/Table/Table.interfaces'
import { EmptyNodeLevel, GroupingHierarchyEmptyGroupNode, GroupingHierarchyGroupNode } from '@components/widgets/Table/groupingHierarchy'
import { BcSorter } from '@cxbox-ui/core'
import { isUnallocatedRecord } from '@components/widgets/Table/groupingHierarchy/utils/isUnallocatedRecord'
import { formGroupPathFromRecord } from '@components/widgets/Table/groupingHierarchy/utils/formGroupPathFromRecord'
import { sortGroupRows } from '@components/widgets/Table/groupingHierarchy/utils/sortGroupRows'

export const mergeEmptyGroupRowsWithOther = <T extends CustomDataItem>(
    records: T[],
    emptyNodesList: (GroupingHierarchyGroupNode | GroupingHierarchyEmptyGroupNode)[],
    sortedGroupKeys: string[] = [],
    sorters?: BcSorter[],
    declaredLevels?: EmptyNodeLevel[] | null
) => {
    const resultRecords = [...records]
    const resultEmptyNodesList = [...emptyNodesList]

    for (let index = 0; index < resultRecords.length; index++) {
        const record = resultRecords[index]

        const emptyNodesListIndex = resultEmptyNodesList.findIndex((emptyNode, index) => {
            return (
                !isUnallocatedRecord(record, sortedGroupKeys) &&
                formGroupPathFromRecord(emptyNode, sortedGroupKeys, emptyNode._emptyNodeLastLevel as number | undefined) ===
                    formGroupPathFromRecord(record, sortedGroupKeys, emptyNode._emptyNodeLastLevel as number | undefined)
            )
        })

        if (emptyNodesListIndex >= 0) {
            resultEmptyNodesList.splice(emptyNodesListIndex, 1)
        }

        if (resultEmptyNodesList.length === 0) {
            break
        }
    }

    const result = [...resultRecords, ...resultEmptyNodesList]

    if (sorters) {
        // the order of the groups is the order of the backend: the values of defaultGroupingHierarchy in the listed order,
        // the other ones in the order of the response (also for the correct display of the combined parent group)
        return sortGroupRows(result, sortedGroupKeys, sorters, declaredLevels)
    }

    return result
}
