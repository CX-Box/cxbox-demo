import { envString } from '@utils/env'
import { joinPaths } from '@utils/joinPaths'
import devDefaults from '../devDefaults.json'

const isDev = process.env.NODE_ENV === 'development'

export const __API__ = isDev ? process.env.REACT_APP_CXBOX_API_URL_DEV : process.env.REACT_APP_CXBOX_API_URL

const proxyTarget = envString('REACT_APP_CXBOX_PROXY_TARGET') ?? devDefaults.proxyTarget
const { host, protocol } = isDev ? new URL(proxyTarget) : window.location
const wsProtocol = protocol === 'https:' ? 'wss:' : 'ws:'

export const __WS_API__ = new URL(__API__ || '', `${wsProtocol}//${host}`).href

export const OIDC_CONFIG_URL = joinPaths(__API__ || '', '/auth/oidc.json')
