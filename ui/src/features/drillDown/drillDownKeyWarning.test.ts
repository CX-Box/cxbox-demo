import { afterEach, describe, expect, it, vi } from 'vitest'
import { warnDrillDownSettings } from './drillDownKeyWarning'

// getWidgetFields lives next to the selectors of the project, which import the store: the store needs the browser
vi.mock('@store', () => ({}))

afterEach(() => {
    vi.restoreAllMocks()
})

describe('warnDrillDownSettings', () => {
    const settingWarnings = (widgets: Parameters<typeof warnDrillDownSettings>[0]) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        warnDrillDownSettings(widgets)
        return warn.mock.calls.map(call => String(call[0]))
    }

    const listWith = (field: Record<string, unknown>) => [
        { name: 'caseList', fields: [{ key: 'link', type: 'input', drillDown: true, drillDownKey: 'keyLink', ...field }] }
    ]

    it.each([{ drillDown: true }, { drillDownKey: 'link' }, { drillDownTypeKey: 'type' }])(
        'warns once about %j on the multifield itself',
        settings => {
            const field = { key: 'group', type: 'multifield', ...settings }
            expect(settingWarnings([{ name: 'caseList', fields: [field] }])).toEqual([
                'Widget "caseList", field "group": drilldown is not supported on the multifield itself. Configure it on individual fields.'
            ])
        }
    )

    it('warns about both incorrect casing and unsupported settings on the multifield itself', () => {
        const group = { key: 'group', type: 'multifield', drilldown: true, drillDownTypeKey: 'type' }
        expect(settingWarnings([{ name: 'caseList', fields: [group] }])).toEqual([
            'Widget "caseList", field "group": "drilldown" is not read, the drilldown setting is "drillDown"',
            'Widget "caseList", field "group": drilldown is not supported on the multifield itself. Configure it on individual fields.'
        ])
    })

    it('allows links on the fields inside a multifield', () => {
        const fields = [{ key: 'link', type: 'input', drillDown: true, drillDownKey: 'keyLink' }]
        const group = { key: 'group', type: 'multifield', drillDown: false, fields }
        expect(settingWarnings([{ name: 'caseList', fields: [group] }])).toEqual([])
    })

    it('warns about drillDownTypeKey without drillDownKey', () => {
        expect(settingWarnings(listWith({ drillDownKey: undefined, drillDownTypeKey: 'keyType' }))).toEqual([
            'Widget "caseList", field "link": "drillDownTypeKey" works only with "drillDownKey", it is not used'
        ])
    })

    it.each([
        { drillDownTypeKey: 'keyType' },
        { drillDownTypeKey: undefined },
        { drillDownKey: undefined, drillDownTypeKey: undefined },
        { drillDownKey: undefined, drillDownTypeKey: '' }
    ])('does not warn about %j', field => {
        expect(settingWarnings(listWith(field))).toEqual([])
    })

    it('finds the field in a block of a form', () => {
        const messages = settingWarnings([
            {
                name: 'caseForm',
                fields: [{ blockId: 1, name: 'Links', fields: [{ key: 'link', type: 'input', drillDownTypeKey: 'keyType' }] }]
            }
        ])

        expect(messages).toEqual(['Widget "caseForm", field "link": "drillDownTypeKey" works only with "drillDownKey", it is not used'])
    })

    it('warns about a drilldown setting in another case', () => {
        expect(
            settingWarnings([{ name: 'caseList', fields: [{ key: 'link', type: 'input', drilldown: true, drillDownKey: 'keyLink' }] }])
        ).toEqual(['Widget "caseList", field "link": "drilldown" is not read, the drilldown setting is "drillDown"'])
    })

    it.each(['drilldownKey', 'drilldownTypeKey', 'drilldowntitle', 'DRILLDOWNTITLEKEY'])('warns about %s', name => {
        const messages = settingWarnings([{ name: 'caseList', fields: [{ key: 'link', type: 'input', drillDown: true, [name]: 'x' }] }])

        expect(messages).toHaveLength(1)
        expect(messages[0]).toContain(`"${name}" is not read`)
    })

    it('does not warn about the settings written as the front reads them', () => {
        expect(
            settingWarnings([
                {
                    name: 'caseList',
                    fields: [
                        {
                            key: 'link',
                            type: 'input',
                            drillDown: true,
                            drillDownKey: 'keyLink',
                            drillDownTypeKey: 'keyType',
                            drillDownTitle: 'Open',
                            drillDownTitleKey: 'title'
                        }
                    ]
                }
            ])
        ).toEqual([])
    })

    it('finds a field in a block of a form and a field of a multifield', () => {
        const messages = settingWarnings([
            {
                name: 'caseForm',
                fields: [
                    {
                        blockId: 1,
                        name: 'Links',
                        fields: [
                            {
                                key: 'multi',
                                type: 'multifield',
                                drillDown: true,
                                fields: [{ key: 'money', type: 'money', drilldown: 'true' }]
                            },
                            { key: 'link', type: 'input', drilldownKey: 'keyLink' }
                        ]
                    }
                ]
            }
        ])

        expect(messages).toEqual([
            'Widget "caseForm", field "multi": drilldown is not supported on the multifield itself. Configure it on individual fields.',
            'Widget "caseForm", field "money": "drilldown" is not read, the drilldown setting is "drillDown"',
            'Widget "caseForm", field "link": "drilldownKey" is not read, the drilldown setting is "drillDownKey"'
        ])
    })
})
