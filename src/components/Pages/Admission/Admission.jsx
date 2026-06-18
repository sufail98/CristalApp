import React from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from '../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import apps from '../../../utils/menuData'

const Admission = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/admission')

  return (
    <div>
      <Navbar
        menus={menus}
        pageTitle={t('apps.admission')}
        appIcon={appData?.icon}
      />
    </div>
  )
}

export default Admission
