import HeaderNavbar from './HeaderNavbar'
import NormalNavbar from './NormalNavbar'
import { apps } from '../../utils/menuData'
import { useSelector } from 'react-redux'

const Navbar = (props) => {
  const stored = useSelector((state) => state.appMenus)

  const menus = props.menus?.length ? props.menus : stored.menus
  const pageTitle = props.pageTitle ? props.pageTitle : stored.pageTitle
  const appKey = props.appKey ? props.appKey : stored.appKey
  const appIcon = props.appIcon
    ?? apps.find(a => a.nameKey === appKey)?.icon
    ?? null

  return (
    <div className="sticky top-0 left-0 w-full shadow-sm pb-0 z-20">
      <HeaderNavbar {...props} menus={menus} pageTitle={pageTitle} appIcon={appIcon} />
      <NormalNavbar
        menus={menus}
        pageTitle={pageTitle}
        subTitle={props.subTitle}
        actionButtons={props.actionButtons}
        rightSideActionButtons={props.rightSideActionButtons}
        search={props.search}
        filter={props.filter}
      />
    </div>
  )
}

export default Navbar