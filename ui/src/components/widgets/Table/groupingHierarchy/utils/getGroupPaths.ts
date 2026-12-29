import { CustomDataItem } from '@components/widgets/Table/Table.interfaces'
import { isUnallocatedRecord } from '@components/widgets/Table/groupingHierarchy/utils/isUnallocatedRecord'
import { getFieldValue } from '@components/widgets/Table/groupingHierarchy/utils/getFieldValue'
import { formGroupPath } from '@components/widgets/Table/groupingHierarchy/utils/formGroupPath'
import { isExistRecordItem } from '@components/widgets/Table/groupingHierarchy/utils/isExistRecordItem'

export const getGroupPaths = (record: CustomDataItem, sortedGroupKeys: string[], level?: number) => {
    const groupKeys = typeof level === 'number' ? sortedGroupKeys.slice(0, level) : sortedGroupKeys
    const groupPaths: string[] = []

    if (isUnallocatedRecord(record, groupKeys)) {
        return groupPaths
    }

    groupKeys.reduce<string[]>((acc, groupKey) => {
        const groupPathPart = getFieldValue(groupKey, record)

        if (isExistRecordItem(groupPathPart)) {
            acc.push(String(groupPathPart))

            groupPaths.push(formGroupPath(acc))
        }

        return acc
    }, [])

    return groupPaths
}
