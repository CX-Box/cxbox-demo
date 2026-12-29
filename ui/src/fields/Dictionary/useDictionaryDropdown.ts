import { RefObject, useMemo, useState } from 'react'
import { Select } from 'antd'
import useSelectDropdown from '@hooks/useSelectDropdown'
import { useFeatureSettingValue } from '@hooks/featureSetting'
import { EFeatureSettingKey } from '@interfaces/session'
import { createDictionarySearch, parseSearchSettings } from './searchDictionary'

export function useDictionaryDropdown<T extends { value: string }, V extends string | string[]>(
    values: T[] | undefined,
    selectRef: RefObject<Select<V>>,
    maxCols: number
) {
    const dropdown = useSelectDropdown(selectRef, maxCols)
    const [query, setQuery] = useState('')
    const config = useFeatureSettingValue(EFeatureSettingKey.fuzzySearch)
    const settings = useMemo(() => parseSearchSettings(config), [config])
    const search = useMemo(() => (settings && values?.length ? createDictionarySearch(values, settings) : undefined), [values, settings])
    const matches = useMemo(() => (search && query ? search(query) : values), [search, query, values])

    if (!settings) {
        return { matches: values, dropdown: { ...dropdown, showSearch: true } }
    }

    return {
        matches,
        dropdown: {
            ...dropdown,
            showSearch: true,
            filterOption: !values?.length,
            onSearch: setQuery,
            onSelect: () => setQuery(''),
            onDropdownVisibleChange(open: boolean) {
                dropdown.onDropdownVisibleChange(open)
                if (!open) {
                    setQuery('')
                }
            }
        }
    }
}
