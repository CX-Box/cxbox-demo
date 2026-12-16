import React from 'react'
import { useTranslation } from 'react-i18next'
import FileViewer, { FileViewerProps } from '@components/FileViewer/FileViewer'
import ArrowPagination from '@components/ui/ArrowPagination/ArrowPagination'
import { useWindowSize } from '@hooks/useWindowSize'
import FullscreenLayout from './components/FullscreenLayout/FullscreenLayout'
import FileViewerHeader, { FileViewerHeaderProps } from '@components/FileViewerHeader/FileViewerHeader'
import styles from './FullscreenFileViewer.less'

// the same value as the height of .header in FullscreenFileViewer.less
const HEADER_HEIGHT = 80

type PaginationProps = Omit<React.ComponentProps<typeof ArrowPagination>, 'mode' | 'children'>

interface FullscreenFileViewerProps
    extends Pick<FileViewerHeaderProps, 'title' | 'hint' | 'onClose'>,
        Pick<FileViewerProps, 'fileName' | 'footer' | 'error'> {
    visible: boolean
    url?: string
    onDownload: () => void
    // the arrows and the "number of total" in the header, without it the file is shown alone
    pagination?: PaginationProps
}

function FullscreenFileViewer({
    visible,
    title,
    hint,
    url,
    fileName,
    footer,
    error,
    pagination,
    onDownload,
    onClose
}: FullscreenFileViewerProps) {
    const { t } = useTranslation()
    const windowSize = useWindowSize()

    const viewer = (
        <FileViewer
            error={error}
            fileName={fileName}
            url={url}
            view="full"
            width={windowSize.width ?? 0}
            height={windowSize.height ? windowSize.height - HEADER_HEIGHT : 0}
            imageControlEnabled={true}
            footer={footer}
        />
    )

    return (
        <FullscreenLayout
            visible={visible}
            title={
                <FileViewerHeader
                    className={styles.header}
                    theme="dark"
                    title={title}
                    hint={hint}
                    center={
                        pagination ? (
                            <div className={styles.headerCenter}>
                                {t('number of total', { number: pagination.currentIndex + 1, total: pagination.total })}
                            </div>
                        ) : undefined
                    }
                    operations={[{ icon: 'download', onClick: onDownload, label: t('Download') }]}
                    onClose={onClose}
                />
            }
            content={
                pagination ? (
                    <ArrowPagination mode="fullscreen" {...pagination}>
                        {viewer}
                    </ArrowPagination>
                ) : (
                    viewer
                )
            }
        />
    )
}

export default React.memo(FullscreenFileViewer)
