import React, { useCallback, useEffect, useMemo } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import Popup from '@components/ui/Popup/Popup'
import FileViewer from '@components/FileViewer/FileViewer'
import ArrowPagination from '@components/ui/ArrowPagination/ArrowPagination'
import FullscreenFileViewer from '@components/FullscreenFileViewer/FullscreenFileViewer'
import { useAppSelector } from '@store'
import { useArrowPagination } from '@components/ui/ArrowPagination/ArrowPagination.hooks'
import { useVisibility } from '@hooks/useVisibility'
import { trimString } from '@utils/fileViewer'
import { actions } from '@actions'
import { WidgetField } from '@cxbox-ui/schema'
import { FileViewerPopupOptions } from '@interfaces/view'
import { AppWidgetMeta, FileUploadFieldMeta } from '@interfaces/widget'
import styles from './FileViewerPopup.less'
import { usePopupFormWidget } from '@components/FileViewerPopup/hooks/usePopupFormWidget'
import { selectBc, selectBcDataItem, selectWidget } from '@selectors/selectors'
import FileViewerHeader, { FileViewerHeaderProps } from '@components/FileViewerHeader/FileViewerHeader'
import ImageControlButtons from '@components/ImageControlButtons/ImageControlButtons'
import { useFileFieldData } from '@hooks/useFileFieldData'
import InnerWidget from '@components/InnerWidget/InnerWidget'
import Operations from '@components/Operations/Operations'
import { useFlatFormFields } from '@hooks/useFlatFormFields'

const POPUP_WIDTH = 808
const VIEWER_WIDTH = 760
const VIEWER_HEIGHT = 760

interface FileViewerPopupProps {
    widgetName?: string
    fieldKey?: string
}

function FileViewerPopup({ widgetName, fieldKey }: FileViewerPopupProps) {
    const { t } = useTranslation()
    const dispatch = useDispatch()

    const popupData = useAppSelector(state => state.view.popupData)
    const { active, calleeWidgetName, options } = popupData ?? {}
    const { type, calleeFieldKey, mode, recordId: popupRecordId } = (options as FileViewerPopupOptions) ?? {}
    // the row given to the popup is only viewed, otherwise the preview shows the active record
    const shownRecordId = popupRecordId

    const visible = active
    const fileFieldKey = fieldKey || calleeFieldKey

    const widget = useAppSelector(selectWidget(widgetName || calleeWidgetName))
    const flatFields = useFlatFormFields(widget?.fields || []) as WidgetField[]
    const widgetField = flatFields.find(field => field.key === fileFieldKey) as FileUploadFieldMeta | undefined

    const { fileSource, fileIdKey = '', preview } = widgetField ?? {}

    const cursor = useAppSelector(state => selectBc(state, widget?.bcName)?.cursor)
    // the row given to the popup is only viewed, otherwise the preview shows the active record
    const recordId = shownRecordId ?? cursor
    const record = useAppSelector(selectBcDataItem(widget?.bcName, recordId)) as Record<string, string> | undefined

    const showRecord = useCallback(
        (id: string) => {
            dispatch(
                actions.showFileViewerPopup({
                    active: true,
                    calleeWidgetName: calleeWidgetName as string,
                    options: { ...(options as FileViewerPopupOptions), recordId: id }
                })
            )
        },
        [calleeWidgetName, dispatch, options]
    )
    const paginationProps = useArrowPagination(widget, shownRecordId, showRecord)
    const { visibility: fullscreen, changeVisibility: setFullscreen } = useVisibility(false)
    const { internalWidget, isLoading, internalWidgetOperations } = usePopupFormWidget(widget as AppWidgetMeta)

    const { fileName = '', downloadUrl } = useFileFieldData(widget?.bcName, recordId, fileFieldKey, fileIdKey, fileSource)

    useEffect(() => {
        if (visible) {
            setFullscreen(mode === 'onlyFullscreen')
        }
    }, [mode, setFullscreen, visible])

    const handleCancel = useCallback(() => {
        dispatch(actions.closeViewPopup({ bcName: widget?.bcName }))
    }, [dispatch, widget?.bcName])

    const handleDownload = useCallback(() => {
        if (downloadUrl) {
            dispatch(
                actions.downloadFileByUrl({
                    url: downloadUrl,
                    name: fileName
                })
            )
        }
    }, [dispatch, downloadUrl, fileName])

    const commonHeaderProps: Pick<FileViewerHeaderProps, 'title' | 'hint'> = useMemo(
        () => ({
            title: preview?.titleKey ? record?.[preview.titleKey] : trimString(fileName),
            hint: preview?.hintKey ? record?.[preview.hintKey] : undefined
        }),
        [preview?.titleKey, preview?.hintKey, record, fileName]
    )

    const handleCloseFullscreen = useCallback(() => setFullscreen(false), [setFullscreen])

    const handleOpenFullscreen = useCallback(() => setFullscreen(true), [setFullscreen])

    const handleCloseFullscreenFromViewer = useCallback(() => {
        if (mode === 'onlyFullscreen') {
            handleCancel()
        } else {
            handleCloseFullscreen()
        }
    }, [mode, handleCancel, handleCloseFullscreen])

    const renderFileViewerFooter = useCallback(
        ({ displayType, imageControl }) => {
            if (displayType !== 'image' || !imageControl) {
                return null
            }

            return <ImageControlButtons imageControl={imageControl} fullScreen={false} onChangeFullScreen={handleOpenFullscreen} />
        },
        [handleOpenFullscreen]
    )

    const renderFullscreenFileViewerFooter = useCallback(
        ({ displayType, imageControl }) => {
            if (displayType !== 'image' || !imageControl) {
                return null
            }

            return (
                <ImageControlButtons imageControl={imageControl} fullScreen={true} onChangeFullScreen={handleCloseFullscreenFromViewer} />
            )
        },
        [handleCloseFullscreenFromViewer]
    )

    if (type !== 'file-viewer' || !visible) {
        return null
    }

    return (
        <>
            <FullscreenFileViewer
                {...commonHeaderProps}
                visible={visible && fullscreen}
                fileName={fileName}
                url={downloadUrl}
                footer={renderFullscreenFileViewerFooter}
                pagination={paginationProps}
                onDownload={handleDownload}
                onClose={mode === 'onlyFullscreen' ? handleCancel : handleCloseFullscreen}
            />

            <Popup
                visible={visible && !fullscreen}
                title={
                    <FileViewerHeader
                        {...commonHeaderProps}
                        className={styles.popupHeader}
                        theme="light"
                        onClose={handleCancel}
                        operations={[
                            { icon: 'fullscreen', onClick: () => setFullscreen(true), label: t('Fullscreen') },
                            { icon: 'download', onClick: handleDownload, label: t('Download') }
                        ]}
                    />
                }
                footer={null}
                onCancel={handleCancel}
                width={POPUP_WIDTH}
                className={styles.popup}
            >
                <div style={{ width: VIEWER_WIDTH, maxHeight: VIEWER_HEIGHT }}>
                    <FileViewer
                        fileName={fileName}
                        url={downloadUrl}
                        view="compact"
                        width={VIEWER_WIDTH}
                        height={VIEWER_HEIGHT}
                        imageControlEnabled={true}
                        footer={renderFileViewerFooter}
                    />
                </div>
                <div className={styles.footer}>
                    <ArrowPagination {...paginationProps} />
                </div>
                {/* the record form works with the active record, a row that is only viewed has no form */}
                {!shownRecordId && (
                    <InnerWidget
                        widgetName={internalWidget?.name}
                        spinning={isLoading}
                        afterWidget={
                            internalWidget && internalWidgetOperations?.length ? (
                                <Operations
                                    operations={internalWidgetOperations}
                                    bcName={internalWidget?.bcName}
                                    widgetMeta={internalWidget}
                                />
                            ) : null
                        }
                    />
                )}
            </Popup>
        </>
    )
}

export default React.memo(FileViewerPopup)
