import { beforeEach, describe, expect, it, vi } from 'vitest'
import { of, throwError } from 'rxjs'
import type { TableSettingsItem } from '@interfaces/tableSettings'
import { useTableSetting, useTableSettingReset } from './useTableSetting'

vi.mock('react', () => ({
    useCallback: (callback: unknown) => callback,
    useMemo: (calculate: () => unknown) => calculate(),
    useEffect: () => {}
}))
vi.mock('react-redux', () => ({ useDispatch: () => vi.fn() }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('antd', () => ({ message: { error: vi.fn() } }))
vi.mock('@actions', () => ({
    actions: {
        changeTableSettings: (payload: unknown) => ({ type: 'changeTableSettings', payload }),
        resetTableSettings: (payload: unknown) => ({ type: 'resetTableSettings', payload })
    }
}))
vi.mock('@store', () => ({
    useAppSelector: (selector: (state: typeof stateFixture) => unknown) => selector(stateFixture),
    useAppDispatch: () => dispatch
}))
vi.mock('@selectors/selectors', () => ({ selectBcUrlRowMeta: vi.fn() }))
vi.mock('@components/widgets/Table/constants', () => ({ ROW_SELECTION_TYPES: ['checkbox', 'radio'] }))
vi.mock('@cxbox-ui/core', () => ({
    FieldType: { hidden: 'hidden' },
    isWidgetFieldBlock: (field: object) => 'blockId' in field
}))
vi.mock('../../../../api', () => ({
    CxBoxApiInstance: {
        createPersonalSetting: (data: unknown) => create(data),
        updatePersonalSetting: (data: unknown) => save(data),
        deletePersonalSetting: (id: string) => remove(id)
    }
}))

const dispatch = vi.fn()
const create = vi.fn()
const save = vi.fn()
const remove = vi.fn()
const saved: TableSettingsItem = {
    id: '1',
    view: 'view',
    widget: 'list',
    orderFields: ['radio', 'text', 'removed', 'input', 'percent'],
    addedToAdditionalFields: [],
    removedFromAdditionalFields: ['radio']
}
const stateFixture = {
    view: { name: 'view' },
    session: { tableSettings: { 'view/view/widget/list': saved } }
}

const widget = {
    name: 'list',
    title: 'List',
    type: 'List',
    bcName: 'bc',
    position: 1,
    gridWidth: 24,
    options: { additional: { enabled: true, fields: ['radio'] } },
    fields: [
        { key: 'input', type: 'input' },
        {
            blockId: 1,
            name: 'block',
            fields: [
                { key: 'text', type: 'text', hidden: true },
                { key: 'percent', type: 'percent' }
            ]
        },
        { key: 'radio', type: 'radio' },
        { key: 'new', type: 'input' },
        { key: 'technical', type: 'hidden' }
    ]
}

function expectSharedSetting(expected: Omit<TableSettingsItem, 'id'>, request = save) {
    expect(dispatch).toHaveBeenNthCalledWith(1, { type: 'changeTableSettings', payload: expected })
    expect(request).toHaveBeenCalledTimes(1)
    const [sentSetting] = request.mock.calls[0][0]
    expect(sentSetting).toBe(dispatch.mock.calls[0][0].payload)
}

describe('saving column settings after a metadata update (CXBOX-665)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('sends the same complete settings on first save and stores the returned id separately', async () => {
        create.mockReturnValueOnce(of({ data: [{ id: '2' }] }))
        useTableSetting({ ...widget, name: 'fresh' }).changeColumnsVisibility(['input'], false)

        expectSharedSetting(
            { view: 'view', widget: 'fresh', orderFields: [], addedToAdditionalFields: ['input'], removedFromAdditionalFields: [] },
            create
        )
        await vi.waitFor(() =>
            expect(dispatch).toHaveBeenLastCalledWith({ type: 'changeTableSettings', payload: { view: 'view', widget: 'fresh', id: '2' } })
        )
        expect(save).not.toHaveBeenCalled()
    })

    it('creates a setting with the reordered fields on the first drag', () => {
        create.mockReturnValueOnce(of({ data: [] }))
        const table = useTableSetting({ ...widget, name: 'fresh' })
        expect(table.resultedFields.map(field => field.key)).toEqual(['input', 'percent', 'new'])

        table.changeOrder(1, 0)
        expectSharedSetting(
            {
                view: 'view',
                widget: 'fresh',
                orderFields: ['percent', 'input', 'radio', 'new'],
                addedToAdditionalFields: [],
                removedFromAdditionalFields: []
            },
            create
        )
        expect(save).not.toHaveBeenCalled()
    })

    it.each([
        { layout: 'without controls', from: 1, to: 3, selection: undefined, controls: [] },
        {
            layout: 'with a checkbox and controls on both sides',
            from: 3,
            to: 5,
            selection: 'checkbox',
            controls: [
                { position: 'left' as const, column: { title: 'Actions' } },
                { position: 'right' as const, column: { title: 'Expand' } }
            ]
        }
    ])('moves Input to the right past the new column $layout', ({ from, to, selection, controls }) => {
        const table = useTableSetting(widget, [], selection, controls)
        table.changeOrder(from, to)

        expectSharedSetting({
            view: 'view',
            widget: 'list',
            orderFields: ['radio', 'text', 'percent', 'new', 'input'],
            addedToAdditionalFields: [],
            removedFromAdditionalFields: ['radio']
        })
    })

    it('keeps hidden keys when dragging a new column', () => {
        const table = useTableSetting(widget)
        expect(table.resultedFields.map(field => field.key)).toEqual(['radio', 'input', 'percent', 'new'])
        expect(save).not.toHaveBeenCalled()

        table.changeOrder(3, 1)
        expectSharedSetting({
            view: 'view',
            widget: 'list',
            orderFields: ['radio', 'text', 'new', 'input', 'percent'],
            addedToAdditionalFields: [],
            removedFromAdditionalFields: ['radio']
        })
    })

    it('removes stale keys when moving a column to Additional without adding new columns to the saved order', () => {
        useTableSetting(widget).changeColumnsVisibility(['percent'], false)
        expectSharedSetting({
            view: 'view',
            widget: 'list',
            orderFields: ['radio', 'text', 'input', 'percent'],
            addedToAdditionalFields: ['percent'],
            removedFromAdditionalFields: ['radio']
        })
    })

    it('keeps an explicit empty array when returning a column to its default visibility', () => {
        useTableSetting(widget).changeColumnsVisibility(['radio'], false)

        expectSharedSetting({
            view: 'view',
            widget: 'list',
            orderFields: ['radio', 'text', 'input', 'percent'],
            addedToAdditionalFields: [],
            removedFromAdditionalFields: []
        })
    })

    function expectResetRequest() {
        expect(dispatch).toHaveBeenNthCalledWith(1, { type: 'resetTableSettings', payload: { view: 'view', widget: 'list' } })
        expect(dispatch).toHaveBeenCalledBefore(remove)
        expect(remove).toHaveBeenCalledExactlyOnceWith(saved.id)
        expect(create).not.toHaveBeenCalled()
        expect(save).not.toHaveBeenCalled()
    }

    it('clears the setting without restoring it when reset succeeds', async () => {
        remove.mockReturnValueOnce(of({}))
        useTableSettingReset(widget)()

        // Allow the promise returned by firstValueFrom to settle before checking for a rollback.
        await Promise.resolve()
        expectResetRequest()
        expect(dispatch).toHaveBeenCalledTimes(1)
    })

    it('restores the original settings without pruning or saving when reset fails', async () => {
        remove.mockReturnValueOnce(throwError(() => new Error('Reset failed')))
        useTableSettingReset(widget)()

        await vi.waitFor(() => expect(dispatch).toHaveBeenNthCalledWith(2, { type: 'changeTableSettings', payload: saved }))
        expectResetRequest()
        expect(dispatch).toHaveBeenCalledTimes(2)
    })
})
