import React, { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { UploadFile } from 'antd/es/upload/interface'
import axios, { AxiosError } from 'axios'
import { UploadListContainer } from '@components/Operations/components/FileUpload/UploadListContainer'
import InlineFilePreview from '@fields/FileUpload/components/InlineFilePreview/InlineFilePreview'
import SingleFileUpload from './components/SingleFileUpload'
import ReadOnlySingleFileUpload from './components/ReadOnlySingleFileUpload'
import { useAppDispatch, useAppSelector } from '@store'
import { buildBcUrl } from '@utils/buildBcUrl'
import { useUploadFilesInfoWithAutoRemove } from '@components/Operations/components/FileUpload/FileUpload.hooks'
import { checkFileFormat } from '@components/Operations/components/FileUpload/FileUpload.utils'
import { applyParams, getFileUploadEndpoint } from '@utils/api'
import { useSingleUploadRequest } from '@hooks/useSingleUploadRequest'
import { actions } from '@actions'
import { BaseFieldProps } from '@components/Field/Field'
import { RowMetaField } from '@interfaces/rowMeta'
import { CustomWidgetTypes, FileUploadFieldMeta } from '@interfaces/widget'
import { DataValue, WidgetTypes } from '@cxbox-ui/core'
import { useFileIconClick } from '@fields/FileUpload/hooks'
import { INLINE_PREVIEW_MIN_ROWS, TEMP_DEFAULT_ROW_SIZE } from '@constants/fileViewer'
import cn from 'classnames'
import styles from './FileUpload.less'

// the widgets where the field can show the inline preview; in the others (e.g. the table cells) it is shown without it
const INLINE_PREVIEW_WIDGET_TYPES: string[] = [
    CustomWidgetTypes.FilePreview,
    WidgetTypes.Form,
    WidgetTypes.Info,
    CustomWidgetTypes.AdditionalInfo,
    CustomWidgetTypes.AdditionalList
]

interface Props extends Omit<BaseFieldProps, 'meta'> {
    value: string
    meta: FileUploadFieldMeta
    placeholder?: string
}

const FileUpload: React.FunctionComponent<Props> = ({
    widgetName,
    cursor,
    disabled,
    readOnly,
    metaError,
    placeholder,
    meta: fieldMeta,
    value: fieldValue
}) => {
    const { t } = useTranslation()
    const { key: fieldName, fileIdKey, fileSource, snapshotKey, snapshotFileIdKey, preview } = fieldMeta

    const [isFileDeleted, setIsFileDeleted] = useState(false)
    const [inlineFullscreen, setInlineFullscreen] = useState(false)

    const widgetMeta = useAppSelector(state => state.view.widgets?.find(i => i.name === widgetName))
    const bcName = widgetMeta?.bcName as string
    const fieldDataItem = useAppSelector(state => (bcName && state.data[bcName]?.find(item => item.id === cursor)) || undefined)
    const pendingData = useAppSelector(state => (bcName && cursor && state.view.pendingDataChanges[bcName]?.[cursor]) || undefined)
    const fileIdDelta = (!readOnly ? pendingData?.[fileIdKey] : null) as string
    const fileNameDelta = !readOnly && (pendingData?.[fieldName] as string)
    const uploadType = 'edit'
    const bcUrl = buildBcUrl(bcName, true)
    const rowMeta = useAppSelector(state => state.view.rowMeta[bcName]?.[bcUrl])
    const rowMetaField = rowMeta?.fields.find(field => field.key === fieldMeta.key) as RowMetaField | undefined
    const fileAccept = rowMetaField?.fileAccept
    const { getAddedFileList, clearAddedFiles, initializeNewAddedFile, initializeNotSupportedFile, updateAddedFile, callbackRef } =
        useUploadFilesInfoWithAutoRemove(fileAccept)

    const dispatch = useAppDispatch()

    const changeDataItem = useCallback(
        (fileId: DataValue, fileName: DataValue) => {
            dispatch(
                actions.changeDataItem({
                    bcName: bcName || '',
                    cursor: cursor || '',
                    bcUrl: buildBcUrl(bcName, true),
                    dataItem: {
                        [fileIdKey]: fileId,
                        [fieldName]: fileName
                    }
                })
            )
            setIsFileDeleted(!fileId)
        },
        [bcName, cursor, dispatch, fieldName, fileIdKey]
    )

    const beforeUpload = useCallback(
        file => {
            if (checkFileFormat(file.name, fileAccept)) {
                clearAddedFiles(['done'])

                initializeNewAddedFile(file.uid, file.name, uploadType)

                return true
            }

            initializeNotSupportedFile(file.name, uploadType)

            return false
        },
        [clearAddedFiles, fileAccept, initializeNewAddedFile, initializeNotSupportedFile]
    )

    const onStartUpload = useCallback(
        (file: UploadFile) => {
            dispatch(actions.uploadFile(null))

            updateAddedFile(file.uid, { status: 'uploading', percent: 0 })
        },
        [dispatch, updateAddedFile]
    )

    const onProgressUpload = useCallback(
        (event: ProgressEvent & { percent?: number }, file: UploadFile) => {
            const percent = event.percent
            const needUpdatePercents = !!percent && Math.floor(percent) % 10 === 0

            if (needUpdatePercents) {
                updateAddedFile(file.uid, { name: file.name, status: 'uploading', percent })
            }
        },
        [updateAddedFile]
    )

    const onUploadSuccess = React.useCallback(
        (response: any, file: UploadFile) => {
            changeDataItem(response.data.id, response.data.name)

            dispatch(actions.uploadFileDone(null))

            updateAddedFile(file.uid, { id: response.data.id, status: 'done', percent: 100 })
        },
        [changeDataItem, dispatch, updateAddedFile]
    )

    const onUploadFailed = React.useCallback(
        (error: AxiosError<any>, response: any, file: UploadFile) => {
            dispatch(actions.uploadFileFailed(null))

            if (axios.isCancel(error)) {
                updateAddedFile(file.uid, { status: 'canceled', percent: 100, id: null })
            } else {
                updateAddedFile(file.uid, { status: 'error', percent: 100, id: null }, error)
            }
        },
        [dispatch, updateAddedFile]
    )

    const onFileDelete = React.useCallback(() => {
        changeDataItem(null, null)

        clearAddedFiles()
    }, [changeDataItem, clearAddedFiles])

    const getDownloadUrl = (params: { id: string; source: string }) => {
        return params.id ? applyParams(getFileUploadEndpoint(), params) : undefined
    }

    const getReadOnlyDiffProps = () => {
        const isSnapshotMode = snapshotKey && snapshotFileIdKey

        if (isSnapshotMode) {
            const diffDownloadUrl = getDownloadUrl({
                source: fileSource,
                id: fieldDataItem?.[snapshotFileIdKey as keyof typeof fieldDataItem]?.toString() as string
            })
            const diffFileName = fieldDataItem?.[snapshotKey as keyof typeof fieldDataItem] as string

            return {
                mode: 'snapshot' as const,
                diffFileName,
                diffDownloadUrl,
                onDiffDownload: () => {
                    if (diffDownloadUrl) {
                        dispatch(
                            actions.downloadFileByUrl({
                                url: diffDownloadUrl,
                                name: diffFileName
                            })
                        )
                    }
                }
            }
        }

        return
    }

    const downloadUrl = !isFileDeleted
        ? getDownloadUrl({
              source: fileSource,
              id: fileIdDelta || ((fileIdKey && fieldDataItem?.[fileIdKey as keyof typeof fieldDataItem]?.toString()) as string)
          })
        : undefined
    const uploadUrl = applyParams(getFileUploadEndpoint(), { source: fileSource })
    const customRequest = useSingleUploadRequest()
    const fileName = fileNameDelta || fieldValue

    const displayFileViewer = preview?.enabled
    const isInlineMode = preview?.mode === 'inline'
    const handleFileIconClick = useFileIconClick(
        widgetMeta?.name as string,
        widgetMeta?.bcName as string,
        fieldDataItem?.id as string,
        fieldName
    )

    const handleDownload = () => {
        if (downloadUrl) {
            dispatch(
                actions.downloadFileByUrl({
                    url: downloadUrl,
                    name: fileName
                })
            )
        }
    }

    const isInlineSupported = !!widgetMeta?.type && INLINE_PREVIEW_WIDGET_TYPES.includes(widgetMeta.type)

    useEffect(() => {
        if (isInlineMode && !isInlineSupported) {
            console.info(
                `The 'inline' preview mode is available only for the widgets: ${INLINE_PREVIEW_WIDGET_TYPES.join(', ')}. The widget '${
                    widgetMeta?.type
                }' shows the field without the preview`
            )
        }
    }, [isInlineMode, isInlineSupported, widgetMeta?.type])

    const showInlinePreview = isInlineSupported && !!displayFileViewer && isInlineMode
    const isFilePreviewWidget = widgetMeta?.type === CustomWidgetTypes.FilePreview

    if (showInlinePreview && isFilePreviewWidget) {
        return (
            <InlineFilePreview
                widgetName={widgetName}
                fieldKey={fieldMeta?.key}
                error={!!metaError}
                hideImageControl={preview?.hideImageControl}
                fullscreen={inlineFullscreen}
                onChangeFullscreen={setInlineFullscreen}
                pagination
            />
        )
    }

    const inlineFieldHeight = showInlinePreview ? `${(fieldMeta.minRows ?? INLINE_PREVIEW_MIN_ROWS) * TEMP_DEFAULT_ROW_SIZE}px` : undefined
    const fieldRootClassName = cn(styles.fieldRoot, {
        [styles.inlineField]: showInlinePreview,
        [styles.inlineFieldInForm]: showInlinePreview && widgetMeta?.type === WidgetTypes.Form
    })

    // in inline mode the eye icon switches the preview to fullscreen, otherwise it opens the popup
    const onFileIconClick = displayFileViewer ? (showInlinePreview ? () => setInlineFullscreen(true) : handleFileIconClick) : undefined

    const inlinePreview = showInlinePreview ? (
        <InlineFilePreview
            widgetName={widgetName}
            fieldKey={fieldMeta?.key}
            error={!!metaError}
            hideImageControl={preview?.hideImageControl}
            fullscreen={inlineFullscreen}
            onChangeFullscreen={setInlineFullscreen}
        />
    ) : null

    if (readOnly) {
        const diffProps = getReadOnlyDiffProps()

        return (
            <div className={fieldRootClassName} style={{ height: inlineFieldHeight }}>
                <ReadOnlySingleFileUpload
                    fileName={fileName}
                    downloadUrl={downloadUrl}
                    onDownload={handleDownload}
                    {...diffProps}
                    onFileIconClick={onFileIconClick}
                />

                {inlinePreview}
            </div>
        )
    }

    return (
        <div className={fieldRootClassName} style={{ height: inlineFieldHeight }}>
            <SingleFileUpload
                downloadUrl={downloadUrl}
                fileName={fileName}
                placeholder={placeholder}
                error={!!metaError}
                onDelete={onFileDelete}
                action={uploadUrl}
                accept={fileAccept}
                disabled={disabled}
                beforeUpload={beforeUpload}
                customRequest={customRequest}
                onProgress={onProgressUpload}
                onStart={onStartUpload}
                onError={onUploadFailed}
                onSuccess={onUploadSuccess}
                onFileIconClick={onFileIconClick}
                onDownload={handleDownload}
            />

            {inlinePreview}

            <UploadListContainer
                ref={callbackRef}
                addedFileList={getAddedFileList()}
                onClose={clearAddedFiles}
                successHint={t('The file has been uploaded. Please save the changes')}
                data-test-notification-inner-container={true}
                data-test-notification-for-field={true}
                data-test-field-key={fieldMeta.key}
                data-test-widget-name={widgetName}
            />
        </div>
    )
}

export default React.memo(FileUpload)
