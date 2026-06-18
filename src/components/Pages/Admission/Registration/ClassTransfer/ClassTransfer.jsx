// ClassTransfer.jsx

import React, { useEffect, useState, useCallback } from 'react'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { useSelector, useDispatch } from 'react-redux'
import { fetchAccYears } from '../../../../../redux/slice/accYearSlice'

const BRANCH_ID = 1
const GENDER_OPTIONS = ['All', 'Boy', 'Girl']

const ClassTransfer = () => {
  const { t } = useTranslation()
  const dispatch = useDispatch()

  /* ================= REDUX STATE ================= */
  const { accYears } = useSelector((state) => state.accYear)

  const activeAccYears = accYears.filter(
    (y) => y.status === true || y.status === 'true' || y.status === 1
  )

  const activeAccYear = activeAccYears[0]?.AccYear || ''

  const { standards: rawStandards } = useSelector((state) => state.stdDiv)
  const standardList = Array.isArray(rawStandards)
    ? rawStandards
    : Array.isArray(rawStandards?.Standard)
    ? rawStandards.Standard
    : []
  const standards = standardList.map((s) => ({
    StandardId: s.StandardId,
    Standard: s.Standard,
  }))
  const divisions = standardList.flatMap((s) =>
    (s.Division || []).map((d) => ({
      DivisionId: d.DivisionId,
      Division: d.Division,
    }))
  )

  

  /* ================= LOCAL STATE ================= */
  // const [standards, setStandards] = useState([])
  // const [divisions, setDivisions] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [isTransferring, setIsTransferring] = useState(false)
  const [selectedStudents, setSelectedStudents] = useState(new Set())

  // Single shared AccYear for both From and To
  const [accYear, setAccYear] = useState('')

  const [fromData, setFromData] = useState({
    standardId: '',
    divisionId: '',
    gender: 'All',
  })

  const [toData, setToData] = useState({
    standardId: '',
    divisionId: '',
  })

  const fromDivisions = standardList
  .find((s) => s.StandardId === Number(fromData.standardId))
  ?.Division || []

const toDivisions = standardList
  .find((s) => s.StandardId === Number(toData.standardId))
  ?.Division || []
  const admissionApp = apps.find((app) => app.url === '/studentss/dashboard')
  const menus = admissionApp?.menus || []

  const { canAdd, canView, message, loading: permLoading, fetched: permFetched } = usePermission('ClassTransfer')

  /* ================= FETCH ACCYEARS ================= */
  useEffect(() => {
    if (accYears.length === 0) {
      dispatch(fetchAccYears(BRANCH_ID))
    }
  }, [dispatch, accYears.length])

  useEffect(() => {
    if (!activeAccYear || accYears.length === 0) return
    setAccYear((prev) => prev || activeAccYear)
  }, [activeAccYear, accYears])

  /* ================= FETCH STANDARDS & DIVISIONS ================= */
  // useEffect(() => {
  //   const fetchMasterData = async () => {
  //     try {
  //       const [stdRes, divRes] = await Promise.all([
  //         axiosInstance.get(`/standards/${BRANCH_ID}`),
  //         axiosInstance.get(`/divisions/${BRANCH_ID}`),
  //       ])
  //       setStandards(stdRes.data || [])
  //       setDivisions(divRes.data || [])
  //     } catch (err) {
  //       console.error('Error fetching standards/divisions:', err)
  //     }
  //   }
  //   fetchMasterData()
  // }, [])

  /* ================= FETCH STUDENTS ================= */
  const fetchStudents = useCallback(
    async (year, standardId, divisionId, gender) => {
      // ✅ Reset list when required fields are missing (aligned with ClassPromotion)
      if (!year || !standardId || !divisionId) {
        setStudents([])
        setSelectedStudents(new Set())
        return
      }

      try {
        setLoading(true)

        const payload = {
          AccYear: year,
          StandardId: Number(standardId),
          DivisionId: Number(divisionId),
          Gender: gender,
          userId:     null,
        }

        const res = await axiosInstance.post('/student-list-from-current-status', payload)
        setStudents(res.data || [])
        setSelectedStudents(new Set())
      } catch (err) {
        console.error('Error fetching students:', err)
        setStudents([])
        setSelectedStudents(new Set())
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    fetchStudents(accYear, fromData.standardId, fromData.divisionId, fromData.gender)
  }, [fetchStudents, accYear, fromData.standardId, fromData.divisionId, fromData.gender])

  /* ================= SELECT ================= */
  const allSelected =
    students.length > 0 && selectedStudents.size === students.length

  const toggleSelectAll = () => {
    setSelectedStudents(
      allSelected
        ? new Set()
        : new Set(students.map((s, i) => s.StudentId ?? s.id ?? i))
    )
  }

  const toggleStudent = (id) => {
    setSelectedStudents((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  /* ================= HELPERS ================= */
  const getStandardName = (id) =>
    standards.find((s) => s.StandardId === Number(id))?.Standard || id

  const getDivisionName = (id) =>
    divisions.find((d) => d.DivisionId === Number(id))?.Division || id

  // ✅ Extracted helper (aligned with ClassPromotion)
  const getAdmNo = (student) =>
    student.Admno || student.AdmNo || student.admNo || ''

  /* ================= VALIDATE TO CLASS ================= */
  const handleToStandardChange = (value) => {
  if (
    value &&
    value === fromData.standardId &&
    toData.divisionId === fromData.divisionId
  ) {
    showToast.error('To Class and Division cannot be the same as From Class and Division.')
    setToData((p) => ({ ...p, standardId: '', divisionId: '' }))
    return
  }
  setToData((p) => ({ ...p, standardId: value, divisionId: '' }))
}

  const handleToDivisionChange = (value) => {
    if (
      value &&
      value === fromData.divisionId &&
      toData.standardId === fromData.standardId
    ) {
      showToast.error('To Class and Division cannot be the same as From Class and Division.')
      setToData((p) => ({ ...p, divisionId: '' }))
      return
    }
    setToData((p) => ({ ...p, divisionId: value }))
  }

  /* ================= ACTIONS ================= */
  const handleClear = () => setSelectedStudents(new Set())

  const handleTransfer = async () => {
    if (selectedStudents.size === 0) {
      showToast.error('Please select at least one student.')
      return
    }

    if (!toData.standardId || !toData.divisionId) {
      showToast.error('Please select the destination Class and Division.')
      return
    }

    if (
      toData.standardId === fromData.standardId &&
      toData.divisionId === fromData.divisionId
    ) {
      showToast.error('To Class and Division cannot be the same as From Class and Division.')
      return
    }

    const fromLabel = `${getStandardName(fromData.standardId)}-${getDivisionName(fromData.divisionId)}`
    const toLabel = `${getStandardName(toData.standardId)}-${getDivisionName(toData.divisionId)}`

    const result = await Swal.fire({
      title: 'Confirm Transfer',
      text: `Transfer ${selectedStudents.size} student(s) from ${fromLabel} to ${toLabel}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Transfer',
      cancelButtonText: 'Cancel',
    })

    if (!result.isConfirmed) return

    try {
      setIsTransferring(true)

      const selectedStudentData = students.filter((s, i) => {
        const id = s.StudentId ?? s.id ?? i
        return selectedStudents.has(id)
      })

      const today = new Date().toISOString().split('T')[0]

      // STEP 1: Insert new CurrentStatus record for each student
      const insertPayload = {
        data: selectedStudentData.map((s) => ({
          AccYear: accYear,
          Admno: getAdmNo(s),
          StandardId: Number(toData.standardId),
          DivisionId: Number(toData.divisionId),
          UpdateStatus: false,
          UpdateDate: today,
          AdmissionStatus: true,
          ActiveStatus: 'Active',
          ConsessionTypeId: s.ConsessionTypeId || 1,
          branchId: BRANCH_ID,
          userId:     null,
          CreatedUser: 'admin',
        })),
      }

      // STEP 2: Mark old CurrentStatus records as transferred
      const updateStatusPayload = {
        data: selectedStudentData.map((s) => ({
          AccYear: accYear,
          Admno: getAdmNo(s),
          userId:     null,
        })),
      }

      // STEP 3: Update each student's current status with new class/division
      const updatePromises = selectedStudentData.map((s) =>
        axiosInstance.post('/update-current-status-by-admNo', {
          AccYear: accYear,
          Admno: getAdmNo(s),
          StandardId: Number(toData.standardId),
          DivisionId: Number(toData.divisionId),
          ActiveStatus: 'Active',
          ConsessionTypeId: s.ConsessionTypeId || 1,
          branchId: BRANCH_ID,
          userId:     null,
          ModifiedUser: 'admin',
        })
      )

      await axiosInstance.post('/save-currentstatus', insertPayload)
      await axiosInstance.post('/update-current-status-updatestatus', updateStatusPayload)
      await Promise.all(updatePromises)

      showToast.success(`${selectedStudents.size} student(s) transferred successfully.`)
      await fetchStudents(accYear, fromData.standardId, fromData.divisionId, fromData.gender)
    } catch (err) {
      console.error('Transfer failed:', err)
      showToast.error('Transfer failed. Please try again.')
    } finally {
      setIsTransferring(false)
    }
  }

  /* ================= RENDER ================= */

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
        pageTitle={t('apps.students')}
        subTitle="Class Transfer"
        actionButtons={[
          {
            label: 'Clear',
            onClick: handleClear,
            className: 'px-4 py-[5px] text-xs font-semibold text-white bg-cyan-400 hover:bg-cyan-500 rounded transition-colors',
          },
          ...(canAdd ? [{
            label: isTransferring ? 'Transferring...' : 'Transfer',
            onClick: handleTransfer,
            className: 'px-4 py-[5px] text-xs font-semibold text-white bg-red-400 hover:bg-red-500 rounded transition-colors',
          }] : []),
        ]}
      />

      <div className="p-3 space-y-3">

        {/* ── Filter Section ── */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm px-4 py-3 space-y-3">

          {/* AccYear — single row spanning full width */}
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-blue-700 w-20 shrink-0">
              Acc Year
            </label>
            <select
              className="w-52 border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
              value={accYear}
              onChange={(e) => setAccYear(e.target.value)}
            >
              <option value="">Select AccYear</option>
              {activeAccYears.map((year) => (
                <option key={year.AccYearId} value={year.AccYear}>
                  {year.AccYear}
                </option>
              ))}
            </select>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100" />

          {/* FROM / TO side-by-side */}
          <div className="flex gap-8">

            {/* FROM block */}
            <div className="flex-1">
              <p className="text-xs font-semibold text-gray-500 mb-2">From</p>
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap w-24">
                      Class
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={fromData.standardId}
                        onChange={(e) =>
  setFromData((p) => ({ ...p, standardId: e.target.value, divisionId: '' }))
}
                      >
                        <option value="">Select Class</option>
                        {standards.map((s) => (
                          <option key={s.StandardId} value={s.StandardId}>
                            {s.Standard}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>

                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap">
                      Division
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={fromData.divisionId}
                        onChange={(e) =>
                          setFromData((p) => ({ ...p, divisionId: e.target.value }))
                        }
                      >
<option value="">
  {fromData.standardId ? 'Select Division' : 'Select Class first'}
</option>
{fromDivisions.map((d) => (
  <option key={d.DivisionId} value={d.DivisionId}>
    {d.Division}
  </option>
))}
                      </select>
                    </td>
                  </tr>

                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap">
                      Gender
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={fromData.gender}
                        onChange={(e) =>
                          setFromData((p) => ({ ...p, gender: e.target.value }))
                        }
                      >
                        {GENDER_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TO block */}
            <div className="flex-1">
              <p className="text-xs font-semibold text-gray-500 mb-2">To</p>
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap w-24">
                      Class
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={toData.standardId}
                        onChange={(e) => handleToStandardChange(e.target.value)}
                      >
                        <option value="">Select Class</option>
                        {standards.map((s) => (
                          <option key={s.StandardId} value={s.StandardId}>
                            {s.Standard}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>

                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap">
                      Division
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={toData.divisionId}
                        onChange={(e) => handleToDivisionChange(e.target.value)}
                      >
                        <option value="">
  {toData.standardId ? 'Select Division' : 'Select Class first'}
</option>
{toDivisions.map((d) => (
  <option key={d.DivisionId} value={d.DivisionId}>
    {d.Division}
  </option>
))}
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

          </div>
        </div>

        {/* ── Student Table ── */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-auto max-h-[calc(100vh-380px)]">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-gray-100">
                <tr>
                  <th className="px-3 py-2 text-center font-semibold text-gray-700 border-b border-gray-200 w-12">
                    Sl.No
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b border-gray-200 w-28">
                    Adm No
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b border-gray-200">
                    Name
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700 border-b border-gray-200 w-20">
                    Gender
                  </th>
                  <th className="px-3 py-2 text-center font-semibold text-gray-700 border-b border-gray-200 w-14">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 cursor-pointer"
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-gray-400">
                      Loading...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-gray-400">
                      {/* ✅ Conditional empty message (aligned with ClassPromotion) */}
                      {accYear && fromData.standardId && fromData.divisionId
                        ? 'No students found.'
                        : 'Select AccYear, Class and Division to load students.'}
                    </td>
                  </tr>
                ) : (
                  students.map((student, idx) => {
                    const studentId = student.StudentId ?? student.id ?? idx
                    const isSelected = selectedStudents.has(studentId)
                    return (
                      <tr
                        key={idx}
                        onClick={() => toggleStudent(studentId)}
                        className={`border-b border-gray-100 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-100 text-blue-900'
                            : idx % 2 === 0
                            ? 'bg-white hover:bg-blue-100'
                            : 'bg-gray-50 hover:bg-blue-100'
                        }`}
                      >
                        <td className="px-3 py-2 text-center">{idx + 1}</td>
                        {/* ✅ Uses getAdmNo helper (aligned with ClassPromotion) */}
                        <td className="px-3 py-2">{getAdmNo(student) || '-'}</td>
                        <td className="px-3 py-2">
                          {student.Name || student.name || '-'}
                        </td>
                        <td className="px-3 py-2">
                          {student.Gender || student.gender || '-'}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleStudent(studentId)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-4 h-4 cursor-pointer"
                          />
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {students.length > 0 && (
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 flex justify-between text-xs text-gray-600">
              <span>
                Total: <strong>{students.length}</strong> students
              </span>
              <span>
                Selected: <strong>{selectedStudents.size}</strong>
              </span>
            </div>
          )}
        </div>

      </div>
    </>
  )
}

export default ClassTransfer