import React, { FunctionComponent } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './ValidationErrorText.less'

interface ValidationErrorTextProps {
    error: string
}

/**
 * Renders the text of a field validation error: keeps manual line breaks (\n) of the message
 * and translates the message key via i18n
 *
 * @param props
 * @category Components
 */
export const ValidationErrorText: FunctionComponent<ValidationErrorTextProps> = ({ error }) => {
    const { t } = useTranslation()

    return (
        <div className={styles.errorText} data-test-error-text={true}>
            {t(error)}
        </div>
    )
}

export default ValidationErrorText
