import React, { DragEventHandler, ReactNode, useCallback } from 'react'
import { Icon } from 'antd'
import styles from './FileUpload.less'
import { getFileUploadEndpoint } from '@utils/api'
import { useTranslation } from 'react-i18next'
import { UploadProps } from 'antd/es/upload/interface'
import { OperationInfo } from '@interfaces/widget'
import cn from 'classnames'
import { useBulkUploadFiles, useFileUploadHint, useFileUploadMaxSizeHint } from '@components/Operations/components/FileUpload/FileUpload.hooks'
import { UploadListContainer } from '@components/Operations/components/FileUpload/UploadListContainer'
import {
    checkFileFormat,
    getFilesFromDataTransfer,
    isFileUploadComplete
} from '@components/Operations/components/FileUpload/FileUpload.utils'
import { RowMetaField } from '@interfaces/rowMeta'
import { UPLOAD_TYPE } from '@components/Operations/components/FileUpload/FileUpload.constants'
import Upload from '@components/Upload'
import { utils, WidgetMeta } from '@cxbox-ui/core'
import { useRowMetaWithCache } from '@hooks/useRowMetaWithCache'

interface FileUploadProps {
    widget: WidgetMeta
    operationInfo?: OperationInfo
    mode?: 'default' | 'drag'
    children?: ReactNode
    uploadType?: keyof typeof UPLOAD_TYPE
}

export const FileUpload = ({ mode, widget, operationInfo, children, uploadType = 'create' }: FileUploadProps) => {
    const { t } = useTranslation()
    const uploadUrl = getFileUploadEndpoint()
    const bcName = widget.bcName
    const rowMeta = useRowMetaWithCache(bcName, true)
    const rowMetaField = rowMeta?.fields.find(field => field.key === operationInfo?.fieldKey)
    const fileAccept = (rowMetaField as RowMetaField)?.fileAccept
    const fileMaxSize = (rowMetaField as RowMetaField)?.fileMaxSize
    const available = !!rowMeta && utils.flattenOperations(rowMeta.actions).some(action => action.type === operationInfo?.actionKey)
    // The zone is always shown, it is disabled until row meta is loaded and while the action is unavailable (CXBOX-1218)
    const disabled = !available || (!!operationInfo?.fieldKey && !rowMetaField)

    const {
        initializeNewAddedFile,
        updateAddedFile,
        getAddedFile,
        getAddedFileList,
        clearAddedFiles,
        initializeNotSupportedFile,
        initializeFileTooLargeFile,
        callbackRef
    } = useBulkUploadFiles(bcName, fileAccept, fileMaxSize)

    const beforeUpload = useCallback(
        file => {
            if (!checkFileFormat(file.name, fileAccept)) {
                initializeNotSupportedFile(file.name, uploadType)
                return false
            }

            if (fileMaxSize && file.size > fileMaxSize) {
                initializeFileTooLargeFile(file.name, uploadType)
                return false
            }

            initializeNewAddedFile(file.uid, file.name, uploadType)
            return true
        },
        [fileAccept, fileMaxSize, initializeFileTooLargeFile, initializeNewAddedFile, initializeNotSupportedFile, uploadType]
    )

    const onChange = useCallback(
        info => {
            const { uid, status, percent, response, error } = info.file

            const needUpdatePercents =
                getAddedFile(uid)?.status === 'init' || (!!percent && Math.floor(percent) % 10 === 0 && status === 'uploading')

            if (needUpdatePercents) {
                updateAddedFile(uid, { status, percent })
            }

            if (isFileUploadComplete(status)) {
                updateAddedFile(uid, { status, percent, id: response?.data?.id ?? null }, error)
            }
        },
        [getAddedFile, updateAddedFile]
    )

    const commonUploadProps: UploadProps = {
        disabled,
        action: uploadUrl,
        accept: fileAccept,
        showUploadList: false,
        multiple: true,
        beforeUpload,
        onChange
    }

    const hintText = useFileUploadHint(fileAccept)
    const maxFileSizeHint = useFileUploadMaxSizeHint(fileMaxSize)
    const uploadHint = [hintText, maxFileSizeHint].filter(Boolean).join(' ')

    // Needed to process files with an inappropriate extension. Such files are not included in the beforeUpload and onChange handlers of the Upload component.
    const handleDrop: DragEventHandler<HTMLDivElement> = event => {
        event.preventDefault()
        const files = getFilesFromDataTransfer(event.dataTransfer)

        files
            .filter(file => !checkFileFormat(file.name, fileAccept))
            .forEach(file => {
                initializeNotSupportedFile(file.name)
            })

        files
            .filter(file => fileMaxSize && file.size > fileMaxSize)
            .forEach(file => {
                initializeFileTooLargeFile(file.name)
            })
    }

    // A file dropped on a disabled zone must not be opened by the browser instead of the application
    const rejectDrop: DragEventHandler<HTMLDivElement> = event => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'none'
    }

    return (
        <>
            <div
                onDragOver={disabled ? rejectDrop : undefined}
                onDrop={disabled ? rejectDrop : handleDrop}
                data-test-file-upload-dnd={mode === 'drag' ? (rowMeta ? 'ready' : 'loading') : undefined}
            >
                {mode === 'drag' ? (
                    <Upload.Dragger {...commonUploadProps} className={styles.root}>
                        <p className={styles.icon}>
                            <Icon type="inbox" />
                        </p>
                        <p className={styles.imitationButton}>{t('Click Here to Select Files')}</p>
                        <p className={cn(styles.text, styles.bold, styles.mr4)}>{t('Or drag files to this area')}</p>
                        <p className={styles.text}>{t('Add at least one file, support for a single or bulk upload')}</p>
                        <p className={styles.hint}>{uploadHint}</p>
                    </Upload.Dragger>
                ) : (
                    <Upload {...commonUploadProps}>{children}</Upload>
                )}
            </div>
            <UploadListContainer
                ref={callbackRef}
                addedFileList={getAddedFileList()}
                onClose={clearAddedFiles}
                data-test-notification-inner-container={true}
                data-test-notification-for-action={true}
                data-test-action-key={operationInfo?.actionKey}
                data-test-action-mode={operationInfo?.mode}
                data-test-widget-name={widget?.name}
            />
        </>
    )
}
