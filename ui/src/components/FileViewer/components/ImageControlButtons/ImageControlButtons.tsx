import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Divider, Dropdown, Icon, Menu } from 'antd'
import cn from 'classnames'
import { useTranslation } from 'react-i18next'
import Button from '@components/ui/Button/Button'
import { ImageControl } from '@hooks/image'
import { useDebouncedWidthResize } from '@hooks/useDebouncedWidthResize'
import menuItemStyles from '@components/RichText/common/components/MenuItem.module.less'
import styles from './ImageControlButtons.less'

interface ControlItem {
    key: string
    icon: string
    title: string
    action?: () => void
}

type ControlGroup = ControlItem[]

interface ImageControlButtonsProps {
    imageControl: ImageControl | undefined
    fullScreen?: boolean
    onChangeFullScreen?: (value: boolean) => void
    /**
     * Keys of the buttons whose item in the "..." menu does not close the menu after a click.
     * By default only zoom: the user usually clicks it several times in a row.
     */
    keepMenuOpenKeys?: string[]
}

const DEFAULT_KEEP_MENU_OPEN_KEYS = ['zoomIn', 'zoomOut']

interface Layout {
    // how many groups stay on the toolbar, the rest go to the "..." menu
    visibleGroups: number
    // separators shrink to the gap between the buttons before the groups start to hide
    compact: boolean
}

const calculateLayout = (container: HTMLElement, measure: HTMLElement, groupsCount: number): Layout => {
    const containerWidth = container.getBoundingClientRect().width
    const fits = (row: Element | null) => !!row && row.getBoundingClientRect().width <= containerWidth + 0.5
    const row = (name: string) => measure.querySelector(`[data-measure="${name}"]`)

    if (fits(row('wide'))) {
        return { visibleGroups: groupsCount, compact: false }
    }

    // from "all groups" down: the toolbar with the hidden groups has the "..." button, it is measured in the row
    for (let visible = groupsCount; visible >= 0; visible--) {
        if (fits(row(`compact-${visible}`))) {
            return { visibleGroups: visible, compact: true }
        }
    }

    return { visibleGroups: 0, compact: true }
}

const ImageControlButtons: React.FC<ImageControlButtonsProps> = ({
    imageControl,
    fullScreen = false,
    onChangeFullScreen,
    keepMenuOpenKeys = DEFAULT_KEEP_MENU_OPEN_KEYS
}) => {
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
                { key: 'zoomIn', icon: 'zoom-in', title: t('Zoom in'), action: imageControl?.increaseScale },
                { key: 'zoomOut', icon: 'zoom-out', title: t('Zoom out'), action: imageControl?.decreaseScale }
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

    useDebouncedWidthResize(containerRef, updateLayout, 100)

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

    const renderMore = (hiddenGroups: ControlGroup[], measuring: boolean) => {
        const disabled = hiddenGroups.length === 0
        const moreButton = <Button type="default" icon="ellipsis" disabled={disabled} data-test-image-control="More" />

        // the measure block only needs the size of the button, it must not create a dropdown
        if (measuring) {
            return moreButton
        }

        // Menu injects its props into the direct children only: no fragments here, the children are a flat array
        const menuChildren = hiddenGroups.flatMap((group, groupIndex) => [
            ...(groupIndex > 0 ? [<Menu.Divider key={`divider-${groupIndex}`} />] : []),
            ...group.map(item => {
                const keepsMenuOpen = keepMenuOpenKeys.includes(item.key)

                return (
                    <Menu.Item
                        key={item.key}
                        title={item.title}
                        className={cn({ [styles.keepOpenItem]: keepsMenuOpen })}
                        data-test-image-control={item.key}
                        // the item is clicked several times in a row (zoom): the browser must not select its text on a double click
                        onMouseDown={keepsMenuOpen ? event => event.preventDefault() : undefined}
                        onClick={() => {
                            item.action?.()

                            // the menu is controlled: only the buttons from keepMenuOpenKeys keep it open after a click
                            if (!keepsMenuOpen) {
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
                {moreButton}
            </Dropdown>
        )
    }

    const renderSeparator = (compact: boolean) => (
        <Divider type="vertical" className={cn(styles.separator, { [styles.compactSeparator]: compact })} />
    )

    const renderRow = (visibleCount: number, compact: boolean, measuring = false) => {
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
                        {renderMore(hidden, measuring)}
                    </>
                )}
            </>
        )
    }

    return (
        <div
            className={styles.root}
            onClick={event => {
                event.stopPropagation()
            }}
        >
            <div className={styles.toolbar}>
                <div ref={containerRef} className={styles.container}>
                    {renderRow(layout.visibleGroups, layout.compact)}

                    <div ref={measureRef} className={styles.measure} aria-hidden="true">
                        <div data-measure="wide" className={styles.measureRow}>
                            {renderRow(groups.length, false, true)}
                        </div>
                        {groups.map((_, index) => {
                            const visible = groups.length - index

                            return (
                                <div key={visible} data-measure={`compact-${visible}`} className={styles.measureRow}>
                                    {renderRow(visible, true, true)}
                                </div>
                            )
                        })}
                        <div data-measure="compact-0" className={styles.measureRow}>
                            {renderRow(0, true, true)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default React.memo(ImageControlButtons)
