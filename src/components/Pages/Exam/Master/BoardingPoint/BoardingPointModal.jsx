import React, { useEffect, useState } from 'react'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import SearchableSelect from '../../../../Common/Dropdown'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const BoardingPointModal = ({
  isOpen,
  onClose,
  mode,
  selectedRow,
  refresh,
  userId,
}) => {
  const [formData, setFormData] = useState({
    OrdeNo: '',
    PlaceId: '',
    RouteId: '',
    Fare: '',
    Narration: '',
  })
  // console.log(userId);
  

  const [places, setPlaces] = useState([])
  const [routes, setRoutes] = useState([])
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  /* ── Fetch dropdowns ── */
  useEffect(() => {
  if (!userId) return  // ✅ wait until userId is available

  const fetchDropdowns = async () => {
    try {
      const [placesRes, routesRes] = await Promise.all([
        axiosInstance.post(`/places`, { branchId: BRANCH_ID, userId: null}),   // ✅ POST + userId
        axiosInstance.post(`/routes`, { branchId: BRANCH_ID, userId: null }),   // ✅ POST + userId
      ])
      setPlaces(placesRes.data?.data || placesRes.data || [])
      setRoutes(routesRes.data?.data || routesRes.data || [])
    } catch (err) {
      console.error('Failed to fetch dropdowns', err)
    }
  }
  fetchDropdowns()
}, [userId])  // ✅ re-run when userId arrives

  /* ── Populate on edit ── */
  useEffect(() => {
  if (!isOpen) return

  if (mode === 'edit' && selectedRow) {
    setFormData({
      OrdeNo:    selectedRow.OrdeNo    || '',
      PlaceId:   selectedRow.PlaceId   ? String(selectedRow.PlaceId)  : '',  // ✅ convert to string
      RouteId:   selectedRow.RouteId   ? String(selectedRow.RouteId)  : '',  // ✅ convert to string
      Fare:      selectedRow.Fare      || '',
      Narration: selectedRow.Narration || '',
    })
  } else {
    setFormData({ OrdeNo: '', PlaceId: '', RouteId: '', Fare: '', Narration: '' })
  }
  setErrors({})
}, [isOpen, mode, selectedRow])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const validate = () => {
    const err = {}
    if (!String(formData.OrdeNo).trim())   err.OrdeNo   = 'Required'
    if (!String(formData.PlaceId).trim())  err.PlaceId  = 'Required'
    if (!String(formData.RouteId).trim())  err.RouteId  = 'Required'
    if (!String(formData.Fare).trim())     err.Fare     = 'Required'
    if (!formData.Narration.trim())        err.Narration = 'Required'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return

    try {
      setIsSaving(true)

      const payload = {
        OrdeNo:    Number(formData.OrdeNo),
        PlaceId:   Number(formData.PlaceId),
        RouteId:   Number(formData.RouteId),
        Fare:      Number(formData.Fare),
        Narration: formData.Narration,
        branchId:  BRANCH_ID,
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-boardingpoint', {
          ...payload,
          CreatedUser: userId,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-boardingpoint/${selectedRow.BoardingPointId}`,
          {
            ...payload,
            ModifiedUser: userId,
          }
        )
      }

      showToast.success('Saved successfully')
      refresh()
      onClose()
    } catch (err) {
      console.error(err)
      showToast.error('Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ── Dropdown options for SearchableSelect ── */
  const placeOptions = places.map((p) => ({
    value: String(p.PlaceId),
    label: p.Place,
  }))

  const routeOptions = routes.map((r) => ({
    value: String(r.RouteId),
    label: r.Route,
  }))

  return (
    <Modal
      isOpen={isOpen}
      title={mode === 'add' ? 'New Boarding Point' : 'Edit Boarding Point'}
      onClose={onClose}
      onSave={handleSave}
      isSaving={isSaving}
    >
      <div className="space-y-4">
        <TextInput
          label="Order No"
          type="number"
          value={formData.OrdeNo}
          required
          error={errors.OrdeNo}
          onChange={(e) => handleChange('OrdeNo', e.target.value)}
        />

        <SearchableSelect
  label="Place"
  value={formData.PlaceId}   
  onChange={(val) => handleChange('PlaceId', val)}
  options={placeOptions}
  placeholder="-- Select Place --"
  error={errors.PlaceId}
  required
/>

<SearchableSelect
  label="Route"
  value={formData.RouteId}   
  onChange={(val) => handleChange('RouteId', val)}
  options={routeOptions}
  placeholder="-- Select Route --"
  error={errors.RouteId}
  required
/>
        <TextInput
          label="Fare"
          type="number"
          value={formData.Fare}
          required
          error={errors.Fare}
          onChange={(e) => handleChange('Fare', e.target.value)}
        />

        <TextInput
          label="Narration"
          value={formData.Narration}
          required
          error={errors.Narration}
          onChange={(e) => handleChange('Narration', e.target.value)}
        />
      </div>
    </Modal>
  )
}

export default BoardingPointModal