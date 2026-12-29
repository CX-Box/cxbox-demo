import { BcSorter } from '@cxbox-ui/core'
import { EmptyNodeLevel } from '@components/widgets/Table/groupingHierarchy'
import { dynamicSort } from '@components/widgets/Table/groupingHierarchy/utils/dynamicSort'
import { getFieldValue } from '@components/widgets/Table/groupingHierarchy/utils/getFieldValue'
import { isExistRecordItem } from '@components/widgets/Table/groupingHierarchy/utils/isExistRecordItem'

/**
 * Position of every group of a row (one number per grouping level), see `getGroupRanks`.
 */
type GroupRanks = number[]

/**
 * A group gets the position of its value in `defaultGroupingHierarchy` (the order set by the backend).
 * A value that is not listed there (a real group that came from the backend) stays next to the previous real group
 * of the same parent in the response: it gets the position of the last listed value seen before it, shifted by a half.
 * If there was none, the group goes first (last for the descending order).
 *
 * Rows have to be passed in the order of the response, followed by the empty groups.
 */
const getGroupRanks = <T extends Record<string, any>>(
    rows: T[],
    sortedGroupKeys: string[],
    declaredLevels: EmptyNodeLevel[] | null | undefined,
    sorters: BcSorter[]
): GroupRanks[] => {
    const lastListedRankByParent: Record<string, number> = {}
    const directions = sortedGroupKeys.map(key => sorters.find(sorter => sorter.fieldName === key)?.direction)

    return rows.map(row => {
        let siblings = declaredLevels ?? undefined
        const parentValues: unknown[] = []

        return sortedGroupKeys.map((key, level) => {
            const value = getFieldValue(key, row)
            const parentKey = JSON.stringify(parentValues)
            const index = siblings && isExistRecordItem(value) ? siblings.findIndex(node => node.value === value) : -1
            const descending = directions[level] === 'desc'
            const lastListedRank = lastListedRankByParent[parentKey]

            parentValues.push(value)
            siblings = index >= 0 ? siblings?.[index].child ?? undefined : undefined

            if (index >= 0) {
                lastListedRankByParent[parentKey] = index

                return index
            }

            if (lastListedRank === undefined) {
                return descending ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
            }

            return descending ? lastListedRank - 0.5 : lastListedRank + 0.5
        })
    })
}

/**
 * Sorts records together with empty groups.
 *
 * The order of the groups is the order of the backend:
 * - the values listed in `defaultGroupingHierarchy` go in the listed order;
 * - the other values stay in the order of the response (the order of the backend sorting);
 * - the descending sorting of a group field mirrors this order.
 * The other sorters work by the text of the value.
 *
 * The sort is stable: the records of a group stay in the order of the response.
 */
export const sortGroupRows = <T extends Record<string, any>>(
    rows: T[],
    sortedGroupKeys: string[],
    sorters: BcSorter[],
    declaredLevels?: EmptyNodeLevel[] | null
): T[] => {
    const ranks = getGroupRanks(rows, sortedGroupKeys, declaredLevels, sorters)
    const rowIndexes = new Map(rows.map((row, index) => [row, index]))

    return [...rows].sort((a, b) => {
        for (const sorter of sorters) {
            const level = sortedGroupKeys.indexOf(sorter.fieldName)

            if (level === -1) {
                const result = dynamicSort<T>([sorter])(a, b)

                if (result !== 0) {
                    return result
                }

                continue
            }

            const rankA = ranks[rowIndexes.get(a) as number][level]
            const rankB = ranks[rowIndexes.get(b) as number][level]

            if (rankA !== rankB) {
                const result = rankA < rankB ? -1 : 1

                return sorter.direction === 'desc' ? -result : result
            }
        }

        return 0
    })
}
