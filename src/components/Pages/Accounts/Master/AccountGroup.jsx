import React, { useEffect, useState } from 'react'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import Modal from '../../../Common/Modal'

const BRANCH_ID = 1

const AccountGroup = () => {
  const [accountGroups, setAccountGroups] = useState([])
  const [parentGroups, setParentGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const [search, setSearch] = useState('')
  const [isDefaultRecord, setIsDefaultRecord] = useState(false)

  const userId = useSelector((state) => state.auth.userData?.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const initialFormData = {
    AccountGroupCode: '',
    accountGroupName: '',
    groupUnderId: '', // ✅ Store ID separately
    narration: '',
    LedgerNextNo: '',
  }

  const [formData, setFormData] = useState(initialFormData)

  const { t } = useTranslation()

  const accountsApp = apps.find((app) => app.url === '/accounts')
  const menus = accountsApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('accountgroup')

  const isReadOnly = mode === 'view'

  const isDefaultLocked = mode === 'edit' && isDefaultRecord

  /* ================= API ================= */

  const fetchAccountGroups = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get('/accountgroups')
      const data = res.data?.data || res.data || []
   
      setAccountGroups(data)
      setParentGroups(data)
    } catch (err) {
      console.error('Fetch account groups failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchAccountGroupById = async (id) => {
    try {
      const res = await axiosInstance.get(`/get-accountgroup-byId/${id}`)
      return res.data?.data || res.data
    } catch (err) {
      console.error('Fetch account group by ID failed:', err)
      return null
    }
  }

  useEffect(() => {
    fetchAccountGroups()
  }, [])

  /* ================= HELPER: Get Group ID by Name ================= */

  const getGroupIdByName = (groupName) => {
    if (!groupName) return ''
    const group = parentGroups.find(
      (g) => g.accountGroupName === groupName
    )
    return group ? (group.groupId || group.id)?.toString() : ''
  }

  /* ================= MODAL ================= */

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setFormData(initialFormData)
    setErrors({})
    setIsModalOpen(true)
    setIsDefaultRecord(false)
  }

  const openEditModal = async (row) => {
    setMode('edit')
    setSelectedRow(row)
    setIsDefaultRecord(!!row?.default)

    const id = row.groupId || row.id
    const freshData = await fetchAccountGroupById(id)

    const dataToUse = freshData || row

    // ✅ Check if groupUnder is ID or Name and handle accordingly
const groupUnderId = dataToUse.groupUnder?.toString() || ''

    setFormData({
      AccountGroupCode: dataToUse.AccountGroupCode || '',
      accountGroupName: dataToUse.accountGroupName || '',
      groupUnderId: groupUnderId, // ✅ Store the ID
      narration: dataToUse.narration || '',
      LedgerNextNo: dataToUse.LedgerNextNo?.toString() || '',
    })

    setErrors({})
    setIsModalOpen(true)
  }

  const openViewModal = async (row) => {
    setMode('view')
    setSelectedRow(row)
    setIsDefaultRecord(!!row?.default)

    const id = row.groupId || row.id
    const freshData = await fetchAccountGroupById(id)

    const dataToUse = freshData || row

const groupUnderId = dataToUse.groupUnder?.toString() || ''

setFormData({
  AccountGroupCode: dataToUse.AccountGroupCode || '',
  accountGroupName: dataToUse.accountGroupName || '',
  groupUnderId: dataToUse.groupUnder?.toString() || '',
  narration: dataToUse.narration || '',
  LedgerNextNo: dataToUse.LedgerNextNo?.toString() || '',
})

    setErrors({})
    setIsModalOpen(true)
  }

  const closeModal = () => setIsModalOpen(false)

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}

    if (!formData.AccountGroupCode.trim()) {
      newErrors.AccountGroupCode = t('common.validation.required')
    }

    if (!formData.accountGroupName.trim()) {
      newErrors.accountGroupName = t('common.validation.required')
    }

    if (!formData.groupUnderId) {
      newErrors.groupUnderId = t('common.validation.required')
    }

    if (!formData.LedgerNextNo || !formData.LedgerNextNo.toString().trim()) {
      newErrors.LedgerNextNo = t('common.validation.required')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return

    if (!validateForm()) return

    try {
      setIsSaving(true)

      // ✅ Send groupUnder as ID (number/string)
      const payload = {
        AccountGroupCode: formData.AccountGroupCode.trim(),
        accountGroupName: formData.accountGroupName.trim(),
        groupUnder: formData.groupUnderId, // ✅ This is the ID
        narration: formData.narration.trim(),
        LedgerNextNo: formData.LedgerNextNo,
        branchId: String(BRANCH_ID),
      }



      if (mode === 'add') {
        const addPayload = {
          ...payload,
          CreatedUser: String(userId),
        }
        
        
        await axiosInstance.post('/save-accountgroup', addPayload)
        showToast.success(t('menus.accountGroupPage.toast.added'))
      }

      if (mode === 'edit') {
        const id = selectedRow.groupId || selectedRow.id
        const updatePayload = {
          ...payload,
          ModifiedUser: String(userId),
        }
        
        
        await axiosInstance.post(`/update-accountgroup/${id}`, updatePayload)
        showToast.success(t('menus.accountGroupPage.toast.updated'))
      }

      await fetchAccountGroups()
      closeModal()
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('menus.accountGroupPage.toast.error'))
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    if (row?.default) {
      showToast.error(t('menus.accountGroupPage.toast.defaultCannotDelete') || 'This is marked as default and cannot be deleted')
      return
    }

    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('menus.accountGroupPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.groupId
      await axiosInstance.get(`/delete-accountgroup/${id}`)
      showToast.success(t('menus.accountGroupPage.toast.deleted'))
      await fetchAccountGroups()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('menus.accountGroupPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredAccountGroups = accountGroups.filter((item) => {
    const searchLower = search.toLowerCase()
    return (
      item.AccountGroupCode?.toLowerCase().includes(searchLower) ||
      item.accountGroupName?.toLowerCase().includes(searchLower) ||
      item.narration?.toLowerCase().includes(searchLower)
    )
  })

  /* ================= HELPER: Get Parent Group Name ================= */

  const getParentGroupName = (groupUnder) => {
    if (!groupUnder) return '-'
    
    // If it's already a name (string that's not a number)
    if (isNaN(groupUnder)) {
      return groupUnder
    }
    
    // If it's an ID, find the name
    const parent = parentGroups.find(
      (g) => (g.groupId || g.id) === parseInt(groupUnder)
    )
    return parent?.accountGroupName || groupUnder || '-'
  }

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    {
      key: 'AccountGroupCode',
      label: t('menus.accountGroupPage.table.accountGroupCode'),
      width: '120px',
    },
    {
      key: 'accountGroupName',
      label: t('menus.accountGroupPage.table.accountGroupName'),
    },
    {
  key: 'groupUnderName',
  label: t('menus.accountGroupPage.table.groupUnder'),
  width: '150px',
  render: (cellValue, row) => {
    // cellValue is the groupUnderName field, row is the full row object
    if (row?.groupUnderName) return row.groupUnderName
    
    // If not, try to find the parent group by ID
    if (row?.groupUnder) {
      const parent = parentGroups.find(
        (g) => (g.groupId || g.id) === parseInt(row.groupUnder)
      )
      if (parent?.accountGroupName) return parent.accountGroupName
    }
    
    // Fallback
    return '-'
  },
},
    {
      key: 'LedgerNextNo',
      label: t('menus.accountGroupPage.table.ledgerNextNo'),
      width: '120px',
    },
    {
      key: 'narration',
      label: t('menus.accountGroupPage.table.narration'),
      width: '200px',
    },
  ]

const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: openEditModal,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
  }] : []),
]

 if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.accounts')}
        subTitle={t('menus.accountGroupPage.title')}
        actionButtons={canAdd ? [
          { label: t('common.actions.new'), onClick: openAddModal },
        ] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="space-y-0">
        <ContentTable
          columns={columns}
          data={filteredAccountGroups}
          actions={actions}
          loading={loading}
          emptyMessage={t('menus.accountGroupPage.empty')}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={t(`menus.accountGroupPage.modal.${mode}`)}
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Account Group Code */}
          <TextInput
            label={t('menus.accountGroupPage.form.accountGroupCode')}
            value={formData.AccountGroupCode}
            readOnly={isReadOnly || isDefaultLocked}
            required
            error={errors.AccountGroupCode}
            onChange={(e) => handleChange('AccountGroupCode', e.target.value)}
          />

          {/* Account Group Name */}
          <TextInput
            label={t('menus.accountGroupPage.form.accountGroupName')}
            value={formData.accountGroupName}
            readOnly={isReadOnly || isDefaultLocked}
            required
            error={errors.accountGroupName}
            onChange={(e) => handleChange('accountGroupName', e.target.value)}
          />

          {/* Group Under - Dropdown (passes ID) */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('menus.accountGroupPage.form.groupUnder')}{' '}
              <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.groupUnderId} // ✅ Use groupUnderId
              disabled={isReadOnly}
              className={`border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.groupUnderId ? 'border-red-500' : 'border-gray-300'
              } ${isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
              onChange={(e) => {
                if (isDefaultLocked) return  // 🔒 Block change for default records
                handleChange('groupUnderId', e.target.value)
              }}
            >
              <option value="">{t('common.select')}</option>
              {parentGroups.map((group) => {
                const groupId = (group.groupId || group.id)?.toString()
                return (
                  <option key={groupId} value={groupId}>
                    {group.accountGroupName}
                  </option>
                )
              })}
            </select>
            {errors.groupUnderId && (
              <span className="text-red-500 text-xs mt-1">
                {errors.groupUnderId}
              </span>
            )}
          </div>

          {/* Ledger Next No */}
          <TextInput
            label={t('menus.accountGroupPage.form.ledgerNextNo')}
            value={formData.LedgerNextNo}
            readOnly={isReadOnly}
            required
            type="number"
            error={errors.LedgerNextNo}
            onChange={(e) => handleChange('LedgerNextNo', e.target.value)}
          />

          {/* Narration - Full width */}
          <div className="md:col-span-2">
            <TextInput
              label={t('menus.accountGroupPage.form.narration')}
              value={formData.narration}
              readOnly={isReadOnly || isDefaultLocked}
              error={errors.narration}
              onChange={(e) => handleChange('narration', e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </>
  )
}

export default AccountGroup