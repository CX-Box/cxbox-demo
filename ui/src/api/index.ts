import { Api as CXBoxApi, utils } from '@cxbox-ui/core'
import { BcCountParamsMap, BcCountResponse } from '@interfaces/bcCount'
import axios, { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios'
import { __API__ } from '@constants'
import { NotificationCheckNewResponse, NotificationCountResponse, NotificationsResponse } from '@interfaces/notification'
import { fileControllerMapping } from '@constants/notification'
import { LoginResponse } from '@interfaces/session'
import { TableSettingsItem } from '@interfaces/tableSettings'
import { FilterGroup, FilterType } from '@interfaces/filters'
import { saveAs } from 'file-saver'
import { getFileNameFromDisposition } from '@utils/getFileNameFromDisposition'
import { map, Observable, tap } from 'rxjs'
import { platformSession } from '../auth/platformSession'
import { basicCredentials, toBasicAuthHeader } from '../auth/basicCredentials'
import { fileRequestLabel, isFileDownloadUrl, withFileRetry } from './fileRequestRetry'

class Api extends CXBoxApi {
    loginByRoleRequest(role: string) {
        return super.loginByRoleRequest(role) as Observable<LoginResponse>
    }

    fetchBcCount(screenName: string, bcName: string, params: BcCountParamsMap = {}) {
        return this.api$
            .request<BcCountResponse>('get', utils.buildUrl`count/${screenName}/` + bcName, { params: params })
            .pipe(map(response => response.data))
    }

    getBasicAuthRequest(login?: string, password?: string) {
        // an empty login is the SSO sign in: `platformSession` replaces this header with the token
        const authorization = login ? toBasicAuthHeader(login, password) : 'Basic '
        const tzOffset = -new Date().getTimezoneOffset() * 60
        const entrypointUrl = `/${window.location.hash}`
        const config: AxiosRequestConfig = { headers: { Authorization: authorization } }
        return this.api$
            .request<LoginResponse>('get', utils.buildUrl`login?_tzoffset=${tzOffset}&_entrypointUrl=${entrypointUrl}`, config)
            .pipe(
                tap(() => login && basicCredentials.remember(authorization)),
                map(response => response.data)
            )
    }

    getNotificationList(page: number, limit: number) {
        const queryStringObject = {
            _page: page,
            _limit: limit
        }

        return this.api$
            .request<NotificationsResponse>('get', 'notification/get-notifications', { params: queryStringObject })
            .pipe(map(response => response.data))
            .toPromise()
    }

    getNotificationCount() {
        return this.api$
            .request<NotificationCountResponse>('get', 'notification/count-notifications')
            .pipe(map(response => response.data))
            .toPromise()
    }

    setNotificationsRead(selectedRowKeys: (number | string)[]) {
        return this.api$
            .request<any>('post', 'notification/mark-notification-as-read', { data: selectedRowKeys })
            .pipe(map(response => response.data))
            .toPromise()
    }

    checkNewNotification() {
        return this.api$
            .request<NotificationCheckNewResponse>('get', '/notification/check-new-notification')
            .pipe(map(response => response.data))
            .toPromise()
    }

    /**
     * Uses for creation endpoint if file downloading from websocket message
     *
     * @param link
     */
    getMessageDownloadFileEndpoint(link: string) {
        const instance = this.api$.instance

        return instance.defaults.baseURL?.endsWith('/')
            ? `${instance.defaults.baseURL}${fileControllerMapping}/${link}`
            : `${instance.defaults.baseURL}/${fileControllerMapping}/${link}`
    }

    deleteNotifications(selectedRowKeys: number[]) {
        return this.api$
            .request('delete', '/notification/delete-notification', {
                data: selectedRowKeys,
                headers: { 'Content-Type': 'application/json' }
            })
            .pipe(map(response => response.data))
    }

    createPersonalSetting(data: Omit<TableSettingsItem, 'id'>[]) {
        return this.api$
            .request<{
                success: boolean
                data: [
                    {
                        id: string
                        vstamp: number
                        view: string
                        widget: string
                    }
                ]
            }>('post', '/personalAdditionalFields', {
                data: {
                    data
                }
            })
            .pipe(map(response => response.data))
    }

    updatePersonalSetting(data: Omit<TableSettingsItem, 'id'>[]) {
        return this.api$
            .request<{
                success: boolean
                data: [
                    {
                        id: string
                        vstamp: number
                        view: string
                        widget: string
                    }
                ]
            }>('put', '/personalAdditionalFields', {
                data: {
                    data
                }
            })
            .pipe(map(response => response.data))
    }

    deletePersonalSetting(id: string) {
        return this.api$.request('delete', '/personalAdditionalFields', { data: { data: [id] } }).pipe(map(response => response.data))
    }

    saveFilterGroup(data: { filterGroups: FilterGroup[] }) {
        return this.api$
            .request<{ data: { id: string }[] }>('post', 'personalFilterGroups', {
                data: {
                    data: data || {}
                }
            })
            .pipe(map(response => response.data))
    }

    deleteFilterGroup(filterGroupId: number) {
        return this.api$
            .request<{ data: unknown }>('delete', `personalFilterGroups`, { data: [filterGroupId] })
            .pipe(map(response => response.data))
    }

    async getBlob(url: string, params: { preview: boolean }, onDownloadProgress?: AxiosRequestConfig['onDownloadProgress']) {
        const request = () =>
            this.api$.instance.get<Blob>(url, {
                baseURL: '',
                params,
                responseType: 'blob',
                onDownloadProgress
            })

        try {
            return await (isFileDownloadUrl(url) ? withFileRetry(request, fileRequestLabel(url)) : request())
        } catch (error: any) {
            const isBlobError = error.response?.data instanceof Blob && error.response.data.type?.includes('application/json')

            if (isBlobError) {
                try {
                    const text = await error.response.data.text()
                    error.response.data = JSON.parse(text)
                } catch {
                    console.warn('Failed to parse error blob:', error)
                }
            }

            throw error
        }
    }

    async saveBlob(url: string, filename?: string, onDownloadProgress?: AxiosRequestConfig['onDownloadProgress']) {
        const response = await this.getBlob(url, { preview: false }, onDownloadProgress)
        const disposition = response.request.getResponseHeader('content-disposition')

        // TODO add parser for disposition
        saveAs(response.data, filename ?? getFileNameFromDisposition(disposition))

        return response
    }

    getFile(fileId: string) {
        return withFileRetry(
            () => this.api$.instance.get<Blob>('/file', { responseType: 'blob', params: { id: fileId } }),
            fileRequestLabel(`${this.fileUploadEndpoint}?id=${encodeURIComponent(fileId)}`)
        )
    }

    uploadFile(file: Blob, fileName: string) {
        const data = new FormData()
        data.append('file', file, fileName)

        return this.api$.instance.post('/file', data)
    }
}

const __AJAX_TIMEOUT__ = 900000
const __CLIENT_ID__: number = Date.now()

export const CLIENT_ID = __CLIENT_ID__

export interface TimedRequestConfig extends InternalAxiosRequestConfig {
    requestStartedAt?: number
    requestFinishedAt?: number
}

const HEADERS = { Pragma: 'no-cache', 'Cache-Control': 'no-cache, no-store, must-revalidate' }

const instance = axios.create({
    baseURL: __API__,
    timeout: __AJAX_TIMEOUT__,
    responseType: 'json',
    headers: {
        ...HEADERS,
        ...{ ClientId: __CLIENT_ID__ }
    }
})

instance.interceptors.request.use(
    rqConfig => platformSession.authorizeRequest(rqConfig),
    () => Promise.reject()
)

// axios runs request interceptors in reverse order: this one runs first, and the start time includes the token renewal
instance.interceptors.request.use(config => {
    ;(config as TimedRequestConfig).requestStartedAt = Date.now()
    return config
})

instance.interceptors.response.use(
    response => response,
    error => {
        if (error?.config) {
            ;(error.config as TimedRequestConfig).requestFinishedAt = Date.now()
        }
        return Promise.reject(error)
    }
)

export const CxBoxApiInstance = new Api(instance, Infinity, Object.values(FilterType))
