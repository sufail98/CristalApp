import React from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import Navbar from '../../Common/Navbar'

const Accounts = () => {
    const location = useLocation()
    const { menus = [] } = location.state || {}
    const { t } = useTranslation()
    return (
        <div>
            <Navbar menus={menus} pageTitle={t('apps.accounts')} />
        </div>
    )
}

export default Accounts