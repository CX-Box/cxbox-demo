import React, { useCallback } from 'react'
import { Layout, Spin } from 'antd'
import AppSide from '../AppSide/AppSide'
import AppBar from '../AppBar/AppBar'
import DevPanel from '../DevPanel/DevPanel'
import { SSO_AUTH } from '@actions'
import styles from './AppLayout.less'
import View from '../View/View'
import ModalInvoke from '../ModalInvoke/ModalInvoke'
import SystemNotifications from '../SystemNotifications/SystemNotifications'
import FileDownloadProgress from '@components/FileDownloadProgress/FileDownloadProgress'
import ErrorPopup from '../containers/ErrorPopup/ErrorPopup'
import AuthErrorPopup from '@components/AuthErrorPopup/AuthErrorPopup'
import { useAppDispatch, useAppSelector } from '@store'
import Notifications from '@components/Notifications/Notifications'
import { Login } from '../Login/Login'
import { useScrollToTopAfterChangeRoute } from '@hooks/useScrollToTopAfterChangeRoute'
import { useSetCssVariable } from '@hooks/useSetCssVariable'
import { addAlphaToHex } from '@utils/color'
import { FIELD_DISABLED_COLOR, WHEN_EDITABLE_FIELD_IS_DISABLED_THEN_FONT_OPACITY } from '@constants'
import { Router } from '@router'
import { TREE_SHOW_MORE_PADDING_TOP } from '@constants/tree'
import { envBoolean } from '@utils/env'

export const AppLayout: React.FC = () => {
    const dispatch = useAppDispatch()
    const noSSO = envBoolean('REACT_APP_NO_SSO')

    const sessionActive = useAppSelector(state => state.session.active)
    const logoutRequested = useAppSelector(state => state.session.logout)
    const { isMetaRefreshing, loginSpin } = useAppSelector(state => state.session)
    const appSpinning = isMetaRefreshing || loginSpin

    React.useEffect(() => {
        if (!sessionActive && !logoutRequested && !noSSO) {
            dispatch(SSO_AUTH())
        }
    }, [sessionActive, logoutRequested, dispatch, noSSO])

    const getContentElement = useCallback(() => {
        return document.querySelector(`.${CSS.escape(styles.mainContent)}`)
    }, [])

    useSetCssVariable('--field-disabled-color', addAlphaToHex(FIELD_DISABLED_COLOR, WHEN_EDITABLE_FIELD_IS_DISABLED_THEN_FONT_OPACITY))
    useSetCssVariable('--tree-show-more-padding-top', String(TREE_SHOW_MORE_PADDING_TOP))

    useScrollToTopAfterChangeRoute(getContentElement)

    return sessionActive ? (
        <Router>
            <Layout className={styles.root}>
                <Notifications />
                <Spin wrapperClassName={styles.appSpin} spinning={appSpinning}>
                    <DevPanel />
                    <ErrorPopup />
                    <AuthErrorPopup />
                    <ModalInvoke />
                    <SystemNotifications />
                    <FileDownloadProgress />
                    <Layout className={styles.appLayout}>
                        <AppSide />
                        <Layout.Content className={styles.mainContent}>
                            <View />
                            <AppBar />
                        </Layout.Content>
                    </Layout>
                </Spin>
            </Layout>
        </Router>
    ) : (
        <div className={styles.spinContainer}>
            {noSSO ? <Login /> : <Spin size="large" />}
            <AuthErrorPopup />
        </div>
    )
}

export default React.memo(AppLayout)
