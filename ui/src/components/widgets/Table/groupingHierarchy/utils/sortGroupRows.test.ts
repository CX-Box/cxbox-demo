import { describe, expect, test } from 'vitest'
import { sortGroupRows } from './sortGroupRows'

const keys = ['l1', 'l2']
const asc = [
    { fieldName: 'l1', direction: 'asc' as const },
    { fieldName: 'l2', direction: 'asc' as const }
]
const desc = [
    { fieldName: 'l1', direction: 'desc' as const },
    { fieldName: 'l2', direction: 'desc' as const }
]
const empty = (l1: string, l2?: string) => ({ id: `${l1}/${l2}`, l1, l2, _emptyNode: true })
const record = (id: string, l1: string, l2: string) => ({ id, l1, l2 })
const ids = (rows: { id: string }[]) => rows.map(row => row.id)

describe('sortGroupRows', () => {
    test('empty groups go in the order of defaultGroupingHierarchy, not by the text', () => {
        const declared = [{ value: 'High', child: [{ value: 'Middle' }, { value: 'High' }] }, { value: 'Middle' }]
        const rows = [empty('Middle'), empty('High', 'High'), empty('High', 'Middle')]

        expect(ids(sortGroupRows(rows, keys, asc, declared))).toEqual(['High/Middle', 'High/High', 'Middle/undefined'])
    })

    test('a real group out of the list stays between its neighbours of the response, empty ones take the listed places', () => {
        const declared = [{ value: 'High' }, { value: 'Middle' }, { value: 'Top' }]
        const rows = [record('1', 'High', 'a'), record('2', 'Low', 'a'), record('3', 'Middle', 'a'), empty('Top')]

        expect(ids(sortGroupRows(rows, keys, asc, declared))).toEqual(['1', '2', '3', 'Top/undefined'])
    })

    test('the descending order mirrors the order of the backend', () => {
        const declared = [{ value: 'High' }, { value: 'Middle' }, { value: 'Top' }]
        const rows = [record('3', 'Middle', 'a'), record('2', 'Low', 'a'), record('1', 'High', 'a'), empty('Top')]

        expect(ids(sortGroupRows(rows, keys, desc, declared))).toEqual(['Top/undefined', '3', '2', '1'])
    })

    test('records of a group keep the order of the response', () => {
        const declared = [{ value: 'B', child: [{ value: 'y' }, { value: 'x' }] }, { value: 'A' }]
        const rows = [record('r1', 'B', 'x'), record('r2', 'B', 'x'), record('r3', 'B', 'y'), empty('A')]

        expect(ids(sortGroupRows(rows, keys, asc, declared))).toEqual(['r3', 'r1', 'r2', 'A/undefined'])
    })

    test('without defaultGroupingHierarchy the order of the response is kept', () => {
        const rows = [record('1', 'Middle', 'a'), record('2', 'Low', 'a'), record('3', 'High', 'a')]

        expect(ids(sortGroupRows(rows, keys, asc, null))).toEqual(['1', '2', '3'])
    })

    test('a sorter of another field works by the text of the value', () => {
        const rows = [
            { id: '1', l1: 'A', l2: 'a', name: 'b' },
            { id: '2', l1: 'A', l2: 'a', name: 'a' }
        ]

        expect(ids(sortGroupRows(rows, keys, [...asc, { fieldName: 'name', direction: 'asc' }], null))).toEqual(['2', '1'])
    })
})
