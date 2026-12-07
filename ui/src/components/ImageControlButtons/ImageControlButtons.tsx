import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Divider, Dropdown, Icon, Menu } from 'antd'
import cn from 'classnames'
import { useTranslation } from 'react-i18next'
import Button from '@components/ui/Button/Button'
import { ImageControl } from '@hooks/image'
import { useResizeObserver } from '@hooks/useResizeObserver'
import menuItemStyles from '@components/RichText/common/components/MenuItem.module.less'
import styles from './ImageControlButtons.less'

interface ControlItem {
    key: string
    icon: string
    title: string
    action?: () => void
    // the item in the "..." menu does not close the menu after a click: the button is clicked several times in a row (zoom)
    keepMenuOpen?: boolean
}

type ControlGroup = ControlItem[]

interface ImageControlButtonsProps {
    imageControl: ImageControl | undefined
    fullScreen?: boolean
    onChangeFullScreen?: (value: boolean) => void
}

interface Layout {
    // how many groups stay on the toolbar, the rest go to the "..." menu
    visibleGroups: number
    // separators shrink to the gap between the buttons before the groups start to hide
    compact: boolean
}

// the children of a measure row: group, separator, group, separator ... group, separator, "..." button
const measureRowRects = (measure: HTMLElement, name: string) =>
    Array.from(measure.querySelector(`[data-measure="${name}"]`)?.children ?? []).map(element => element.getBoundingClientRect())

// the width of the first N groups with the separators between them: the groups are at the even places of the row
const groupsWidth = (rects: DOMRect[], count: number) => rects[count * 2 - 2].right - rects[0].left

const calculateLayout = (container: HTMLElement, measure: HTMLElement, groupsCount: number): Layout => {
    const containerWidth = container.getBoundingClientRect().width + 0.5

    // all the groups without the "..." button, the separators are wide
    const wide = measureRowRects(measure, 'wide')
    // the separators are narrow
    const compact = measureRowRects(measure, 'compact')

    // the row is: the groups with the separators between them, then a separator and the "..." button
    const rowSize = groupsCount * 2 + 1

    // nothing to hide or the measure block is not rendered yet: all the groups stay on the toolbar
    if (groupsCount < 2 || wide.length < rowSize || compact.length < rowSize) {
        return { visibleGroups: groupsCount, compact: false }
    }

    if (groupsWidth(wide, groupsCount) <= containerWidth) {
        return { visibleGroups: groupsCount, compact: false }
    }

    if (groupsWidth(compact, groupsCount) <= containerWidth) {
        return { visibleGroups: groupsCount, compact: true }
    }

    // some groups are hidden: the "..." button follows the last visible group through a separator, like the next group would.
    // So the space between the end of the group and the next element (the separator with its margins) is taken from the row itself
    const moreWidth = compact[compact.length - 1].width
    const spaceToNext = compact[2].left - compact[0].right

    for (let visible = groupsCount - 1; visible > 0; visible--) {
        if (groupsWidth(compact, visible) + spaceToNext + moreWidth <= containerWidth) {
            return { visibleGroups: visible, compact: true }
        }
    }

    return { visibleGroups: 0, compact: true }
}

const ImageControlButtons: React.FC<ImageControlButtonsProps> = ({ imageControl, fullScreen = false, onChangeFullScreen }) => {
    const { t } = useTranslation()

    const containerRef = useRef<HTMLDivElement>(null)
    const measureRef = useRef<HTMLDivElement>(null)
    const [layout, setLayout] = useState<Layout>({ visibleGroups: Infinity, compact: false })
    const [menuVisible, setMenuVisible] = useState(false)

    // the groups are divided by the separators; a group hides as a whole
    const groups = useMemo<ControlGroup[]>(() => {
        const result: ControlGroup[] = [
            [
                { key: 'rotateCounterClockwise', icon: 'undo', title: t('Rotate left'), action: imageControl?.rotateCounterClockwise },
                { key: 'rotateClockwise', icon: 'redo', title: t('Rotate right'), action: imageControl?.rotateClockwise }
            ],
            [
                { key: 'zoomIn', icon: 'zoom-in', title: t('Zoom in'), action: imageControl?.increaseScale, keepMenuOpen: true },
                { key: 'zoomOut', icon: 'zoom-out', title: t('Zoom out'), action: imageControl?.decreaseScale, keepMenuOpen: true }
            ],
            [{ key: 'rollback', icon: 'rollback', title: t('Reset'), action: imageControl?.rollbackChanges }]
        ]

        if (onChangeFullScreen) {
            result.push([
                {
                    key: 'fullscreen',
                    icon: fullScreen ? 'fullscreen-exit' : 'fullscreen',
                    title: fullScreen ? t('Exit fullscreen') : t('Fullscreen'),
                    action: () => onChangeFullScreen(!fullScreen)
                }
            ])
        }

        return result
    }, [imageControl, fullScreen, onChangeFullScreen, t])

    const updateLayout = useCallback(() => {
        if (!containerRef.current || !measureRef.current) {
            return
        }

        const next = calculateLayout(containerRef.current, measureRef.current, groups.length)

        setLayout(prev => (prev.visibleGroups === next.visibleGroups && prev.compact === next.compact ? prev : next))
    }, [groups.length])

    useLayoutEffect(() => {
        updateLayout()
    }, [updateLayout, groups])

    useResizeObserver(containerRef, updateLayout)

    const renderGroup = (group: ControlGroup) => (
        <div className={styles.group}>
            {group.map(item => (
                <Button
                    key={item.key}
                    type="default"
                    icon={item.icon}
                    title={item.title}
                    onClick={item.action}
                    data-test-image-control={item.key}
                />
            ))}
        </div>
    )

    const renderMoreButton = (disabled = false) => (
        <Button type="default" icon="ellipsis" disabled={disabled} data-test-image-control="More" />
    )

    const renderMore = (hiddenGroups: ControlGroup[]) => {
        const disabled = hiddenGroups.length === 0

        // Menu injects its props into the direct children only: no fragments here, the children are a flat array
        const menuChildren = hiddenGroups.flatMap((group, groupIndex) => [
            ...(groupIndex > 0 ? [<Menu.Divider key={`divider-${groupIndex}`} />] : []),
            ...group.map(item => {
                return (
                    <Menu.Item
                        key={item.key}
                        title={item.title}
                        className={cn({ [styles.keepOpenItem]: item.keepMenuOpen })}
                        data-test-image-control={item.key}
                        // the item is clicked several times in a row (zoom): the browser must not select its text on a double click
                        onMouseDown={item.keepMenuOpen ? event => event.preventDefault() : undefined}
                        onClick={() => {
                            item.action?.()

                            // the menu is controlled: only the items with keepMenuOpen keep it open after a click
                            if (!item.keepMenuOpen) {
                                setMenuVisible(false)
                            }
                        }}
                    >
                        <div className={menuItemStyles.itemContent}>
                            <span className={menuItemStyles.itemIcon}>
                                <Icon type={item.icon} />
                            </span>
                            <span>{item.title}</span>
                        </div>
                    </Menu.Item>
                )
            })
        ])

        const menu = <Menu>{menuChildren}</Menu>

        return (
            <Dropdown
                overlay={menu}
                trigger={['click']}
                placement="topRight"
                disabled={disabled}
                visible={menuVisible && !disabled}
                onVisibleChange={setMenuVisible}
            >
                {renderMoreButton(disabled)}
            </Dropdown>
        )
    }

    const renderSeparator = (compact: boolean) => (
        <Divider type="vertical" className={cn(styles.separator, { [styles.compactSeparator]: compact })} />
    )

    const renderRow = (visibleCount: number, compact: boolean) => {
        const visible = groups.slice(0, visibleCount)
        const hidden = groups.slice(visibleCount)

        return (
            <>
                {visible.map((group, index) => (
                    <React.Fragment key={index}>
                        {index > 0 && renderSeparator(compact)}
                        {renderGroup(group)}
                    </React.Fragment>
                ))}
                {hidden.length > 0 && (
                    <>
                        {visible.length > 0 && renderSeparator(compact)}
                        {renderMore(hidden)}
                    </>
                )}
            </>
        )
    }

    // the measure block has no dropdowns: only the sizes of the groups, the separators and the "..." button are needed
    const renderMeasureRow = (compact: boolean) => (
        <>
            {groups.map((group, index) => (
                <React.Fragment key={index}>
                    {index > 0 && renderSeparator(compact)}
                    {renderGroup(group)}
                </React.Fragment>
            ))}
            {renderSeparator(compact)}
            {renderMoreButton()}
        </>
    )

    return (
        <div
            className={styles.root}
            onClick={event => {
                event.stopPropagation()
            }}
        >
            <div ref={containerRef} className={styles.container}>
                {renderRow(layout.visibleGroups, layout.compact)}

                <div ref={measureRef} className={styles.measure} aria-hidden="true">
                    <div data-measure="wide" className={styles.measureRow}>
                        {renderMeasureRow(false)}
                    </div>
                    <div data-measure="compact" className={styles.measureRow}>
                        {renderMeasureRow(true)}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default React.memo(ImageControlButtons)
