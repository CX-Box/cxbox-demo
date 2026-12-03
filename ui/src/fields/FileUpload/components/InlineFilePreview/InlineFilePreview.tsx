import React, { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import FileViewer from '@components/FileViewer/FileViewer'
import FullscreenLayout from '@components/FileViewerContainer/components/FullscreenLayout'
import Header from '@components/FileViewerContainer/components/Header'
import ArrowPagination from '@components/ui/ArrowPagination/ArrowPagination'
import { useFlatFormFields } from '@hooks/useFlatFormFields'
import { useFileFieldData } from '@hooks/useFileFieldData'
import { useArrowPagination } from '@components/ui/ArrowPagination/ArrowPagination.hooks'
import { useWindowSize } from '@hooks/useWindowSize'
import { useAppDispatch, useAppSelector } from '@store'
import { trimString } from '@utils/fileViewer'
import { actions } from '@actions'
import { WidgetField } from '@cxbox-ui/schema'
import { FileUploadFieldMeta } from '@interfaces/widget'
import { selectBc, selectBcDataItem, selectWidget } from '@selectors/selectors'
import styles from './InlineFilePreview.less'
import ImageControlButtons from '@components/FileViewer/components/ImageControlButtons/ImageControlButtons'

// the same value as the height of .fullscreenHeader in InlineFilePreview.less
const FULLSCREEN_HEADER_HEIGHT = 80

interface InlineFilePreviewProps {
    widgetName?: string
    fieldKey?: string
    // hides the image control buttons (rotate/zoom/rollback/fullscreen) of the inline preview. Fullscreen always has them
    hideImageControl?: boolean
    // enables record/file pagination across the field (the FilePreview widget case).
    pagination?: boolean
    // red border around the inline preview when the field has a validation error
    error?: boolean
    // fullscreen is controlled by the parent: the eye icon of the field opens it
    fullscreen: boolean
    onChangeFullscreen: (value: boolean) => void
}

function InlineFilePreview({
    widgetName,
    fieldKey = '',
    hideImageControl,
    pagination = false,
    error = false,
    fullscreen,
    onChangeFullscreen
}: InlineFilePreviewProps) {
    const dispatch = useAppDispatch()
    const { t } = useTranslation()

    const widget = useAppSelector(selectWidget(widgetName))
    const flatFields = useFlatFormFields(widget?.fields || []) as WidgetField[]
    const widgetField = flatFields.find(field => field.key === fieldKey) as FileUploadFieldMeta | undefined

    const { fileSource, fileIdKey = '', preview } = widgetField ?? {}

    // the inline preview is not a popup: it always shows the active record
    const recordId = useAppSelector(state => selectBc(state, widget?.bcName)?.cursor)
    const record = useAppSelector(selectBcDataItem(widget?.bcName, recordId)) as Record<string, string> | undefined
    const { fileName = '', downloadUrl } = useFileFieldData(widget?.bcName, recordId, fieldKey, fileIdKey, fileSource)

    const paginationProps = useArrowPagination(widget, pagination ? undefined : '')

    const handleDownload = useCallback(() => {
        if (downloadUrl) {
            dispatch(actions.downloadFileByUrl({ url: downloadUrl, name: fileName }))
        }
    }, [dispatch, downloadUrl, fileName])

    const handleCloseFullscreen = useCallback(() => onChangeFullscreen(false), [onChangeFullscreen])
    const fullscreenWindowSize = useWindowSize()

    // the buttons of the inline preview only open the fullscreen, the fullscreen ones close it
    const renderInlineFooter = useCallback(
        ({ displayType, imageControl }) => {
            if (hideImageControl || displayType !== 'image' || !imageControl) {
                return null
            }

            return <ImageControlButtons imageControl={imageControl} fullScreen={false} onChangeFullScreen={onChangeFullscreen} />
        },
        [onChangeFullscreen, hideImageControl]
    )

    // fullscreen always has the buttons: hideImageControl is for the inline preview only
    const renderFullscreenFooter = useCallback(
        ({ displayType, imageControl }) => {
            if (displayType !== 'image' || !imageControl) {
                return null
            }

            return <ImageControlButtons imageControl={imageControl} fullScreen={true} onChangeFullScreen={onChangeFullscreen} />
        },
        [onChangeFullscreen]
    )

    const title = useMemo(
        () => (preview?.titleKey ? record?.[preview.titleKey] : trimString(fileName)),
        [preview?.titleKey, record, fileName]
    )

    const hint = useMemo(() => (preview?.hintKey ? record?.[preview.hintKey] : undefined), [preview?.hintKey, record])

    if (!fieldKey) {
        return null
    }

    const center = pagination ? (
        <div className={styles.headerCenter}>
            {t('number of total', {
                number: paginationProps.currentIndex + 1,
                total: paginationProps.total
            })}
        </div>
    ) : undefined

    const renderFullscreenContent = () => {
        const viewer = (
            <FileViewer
                error={error}
                fileName={fileName}
                url={downloadUrl}
                view="full"
                width={fullscreenWindowSize.width ?? 0}
                height={fullscreenWindowSize.height ? fullscreenWindowSize.height - FULLSCREEN_HEADER_HEIGHT : 0}
                imageControlEnabled={true}
                footer={renderFullscreenFooter}
            />
        )

        return pagination ? (
            <ArrowPagination mode="fullscreen" {...paginationProps}>
                {viewer}
            </ArrowPagination>
        ) : (
            viewer
        )
    }

    return (
        <div className={styles.wrapper}>
            <div className={styles.body}>
                <FileViewer
                    error={error}
                    fileName={fileName}
                    url={downloadUrl}
                    view="compact"
                    width="100%"
                    height="100%"
                    imageControlEnabled={!hideImageControl}
                    footer={renderInlineFooter}
                />

                {pagination && (
                    <div className={styles.footer}>
                        <ArrowPagination {...paginationProps} />
                    </div>
                )}
            </div>

            <FullscreenLayout
                visible={fullscreen}
                title={
                    <Header
                        className={styles.fullscreenHeader}
                        theme="dark"
                        title={title}
                        hint={hint}
                        center={center}
                        operations={[{ icon: 'download', onClick: handleDownload, label: 'Download' }]}
                        onClose={handleCloseFullscreen}
                    />
                }
                content={renderFullscreenContent()}
            />
        </div>
    )
}

export default React.memo(InlineFilePreview)
