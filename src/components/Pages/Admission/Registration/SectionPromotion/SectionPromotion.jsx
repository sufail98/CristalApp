// SectionPromotion.jsx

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

const SectionPromotion = () => {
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
  const [sections, setSections] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [isPromoting, setIsPromoting] = useState(false)
  const [selectedStudents, setSelectedStudents] = useState(new Set())

  const [fromData, setFromData] = useState({
    accYear: '',
    sectionId: '',
    standardId: '',
    divisionId: '',
    gender: 'All',
  })

  const [toData, setToData] = useState({
    accYear: '',
    sectionId: '',
    standardId: '',
    divisionId: '',
  })

  const fromDivisions = standardList
  .find((s) => s.StandardId === Number(fromData.standardId))
  ?.Division || []

const toDivisions = standardList
  .find((s) => s.StandardId === Number(toData.standardId))
  ?.Division || []

  const admissionApp = apps.find((app) => app.url === '/students/dashboard')
  const menus = admissionApp?.menus || []

  const { canAdd, canView, message, loading: permLoading, fetched: permFetched } = usePermission('SectionPromotion')

  /* ================= FETCH ACCYEARS ================= */
  useEffect(() => {
    if (accYears.length === 0) {
      dispatch(fetchAccYears(BRANCH_ID))
    }
  }, [dispatch, accYears.length])

  useEffect(() => {
    if (!activeAccYear || accYears.length === 0) return
    setFromData((p) => ({ ...p, accYear: p.accYear || activeAccYear }))
  }, [activeAccYear, accYears])

  /* ================= FETCH STANDARDS, DIVISIONS & SECTIONS ================= */
  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const secRes = await axiosInstance.post(`/sections`, {
  branchId: BRANCH_ID,
  userId: null,
})
setSections(secRes.data?.data || secRes.data || [])

      } catch (err) {
        console.error('Error fetching master data:', err)
      }
    }
    fetchMasterData()
  }, [])

  /* ================= FETCH STUDENTS ================= */
  const fetchStudents = useCallback(
    async (accYear, sectionId, standardId, divisionId, gender) => {
      if (!accYear || !sectionId || !standardId || !divisionId) {
        setStudents([])
        setSelectedStudents(new Set())
        return
      }

      try {
        setLoading(true)

        const payload = {
          AccYear: accYear,
          SectionId: Number(sectionId),
          StandardId: Number(standardId),
          DivisionId: Number(divisionId),
          Gender: gender,
          userId:     null,
        }


        const res = await axiosInstance.post('student-list-from-current-status', payload)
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
    fetchStudents(
      fromData.accYear,
      fromData.sectionId,
      fromData.standardId,
      fromData.divisionId,
      fromData.gender
    )
  }, [
    fetchStudents,
    fromData.accYear,
    fromData.sectionId,
    fromData.standardId,
    fromData.divisionId,
    fromData.gender,
  ])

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

  const getSectionName = (id) =>
    sections.find((s) => s.SectionId === Number(id))?.Section || id

  const getAdmNo = (student) =>
    student.Admno || student.AdmNo || student.admNo || ''

  /* ================= TO FIELD HANDLERS (with validations) ================= */

  const handleToAccYearChange = (e) => {
    const selected = e.target.value
    if (selected && selected === fromData.accYear) {
      showToast.error('To AccYear must be different from From AccYear.')
      setToData((p) => ({ ...p, accYear: '' }))
      return
    }
    setToData((p) => ({ ...p, accYear: selected }))
  }

  const handleToStandardChange = (e) => {
    const selected = e.target.value
    if (
      selected &&
      fromData.standardId &&
      Number(selected) === Number(fromData.standardId)
    ) {
      showToast.error('To Class must be different from From Class.')
      setToData((p) => ({ ...p, standardId: '' }))
      return
    }
    setToData((p) => ({ ...p, standardId: selected, divisionId: '' }))
  }

  /* ================= ACTIONS ================= */
  // Promote selected students to To section/class/division
  const handlePromotion = async () => {
    if (selectedStudents.size === 0) {
      showToast.error('Please select at least one student.')
      return
    }

    if (!toData.accYear || !toData.sectionId || !toData.standardId || !toData.divisionId) {
      showToast.error('Please select the destination AccYear, Section, Class, and Division.')
      return
    }

    const fromLabel = `${getSectionName(fromData.sectionId)} - ${getStandardName(fromData.standardId)}-${getDivisionName(fromData.divisionId)}`
    const toLabel = `${getSectionName(toData.sectionId)} - ${getStandardName(toData.standardId)}-${getDivisionName(toData.divisionId)}`

    const result = await Swal.fire({
      title: 'Confirm Promotion',
      text: `Promote ${selectedStudents.size} students from ${fromLabel} (${fromData.accYear}) to ${toLabel} (${toData.accYear})?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Promote',
      cancelButtonText: 'Cancel',
    })

    if (!result.isConfirmed) return

    try {
      setIsPromoting(true)

      const selectedStudentData = students.filter((s, i) => {
        const id = s.StudentId ?? s.id ?? i
        return selectedStudents.has(id)
      })

      const today = new Date().toISOString().split('T')[0]

      // Build payload for save-currentstatus (insert new records in To AccYear)
      const insertPayload = {
        data: selectedStudentData.map((s) => ({
          AccYear: toData.accYear,
          Admno: getAdmNo(s),
          SectionId: Number(toData.sectionId),
          StandardId: Number(toData.standardId),
          DivisionId: Number(toData.divisionId),
          UpdateStatus: false,
          UpdateDate: today,
          AdmissionStatus: true,
          ActiveStatus: s.ActiveStatus || 'Active',
          ConsessionTypeId: s.ConsessionTypeId || 1,
          branchId: BRANCH_ID,
          userId:     null,
          CreatedUser: 'admin',
        })),
      }

      // Build payload for update-current-status-updatestatus
      const updateStatusPayload = {
        data: selectedStudentData.map((s) => ({
          AccYear: fromData.accYear,
          Admno: getAdmNo(s),
          userId:     null,
        })),
      }

      // Step 1: Insert new current-status records for To AccYear
      await axiosInstance.post('/save-currentstatus', insertPayload)

      // Step 2: Mark From AccYear records as updated
      await axiosInstance.post('/update-current-status-updatestatus', updateStatusPayload)

      showToast.success(`${selectedStudents.size} students promoted successfully.`)

      // Refresh the From list so promoted students disappear
      await fetchStudents(
        fromData.accYear,
        fromData.sectionId,
        fromData.standardId,
        fromData.divisionId,
        fromData.gender
      )
    } catch (err) {
      console.error('Promotion failed:', err)
      showToast.error('Promotion failed. Please try again.')
    } finally {
      setIsPromoting(false)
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
        subTitle="Section Promotion"
        actionButtons={[
          {
            label: 'Clear',
            onClick: () => setSelectedStudents(new Set()),
            className: 'px-4 py-[5px] text-xs font-semibold text-white bg-cyan-400 hover:bg-cyan-500 rounded transition-colors',
          },
          ...(canAdd ? [{
            label: isPromoting ? 'Promoting...' : 'Promotion',
            onClick: handlePromotion,
            className: 'px-4 py-[5px] text-xs font-semibold text-white bg-red-400 hover:bg-red-500 rounded transition-colors',
          }] : []),
        ]}
      />

      <div className="p-3 space-y-3">
        {/* ── Filter Section ── */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm px-4 py-3">
          <div className="flex gap-8">

            {/* FROM block */}
            <div className="flex-1">
              <p className="text-xs font-semibold text-gray-500 mb-2">From</p>
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-semibold text-blue-700 bg-gray-50 border-r border-gray-200 whitespace-nowrap w-24">
                      AccYear
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={fromData.accYear}
                        onChange={(e) =>
                          setFromData((p) => ({ ...p, accYear: e.target.value }))
                        }
                      >
                        <option value="">Select AccYear</option>
                        {activeAccYears.map((year) => (
                          <option key={year.AccYearId} value={year.AccYear}>
                            {year.AccYear}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>

                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap">
                      Section
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={fromData.sectionId}
                        onChange={(e) =>
                          setFromData((p) => ({ ...p, sectionId: e.target.value }))
                        }
                      >
                        <option value="">Select Section</option>
                        {sections.map((s) => (
                          <option key={s.SectionId} value={s.SectionId}>
                            {s.Section}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>

                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap">
                      Class
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={fromData.standardId}
                        onChange={(e) => {
  const selected = e.target.value
  setFromData((p) => ({ ...p, standardId: selected, divisionId: '' }))
  if (toData.standardId && Number(selected) === Number(toData.standardId)) {
    setToData((p) => ({ ...p, standardId: '', divisionId: '' }))
  }
}}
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
  <option key={d.DivisionId} value={d.DivisionId}>{d.Division}</option>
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
                      AccYear
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={toData.accYear}
                        onChange={handleToAccYearChange}
                      >
                        <option value="">Select AccYear</option>
                        {accYears.map((year) => (
                          <option key={year.AccYearId} value={year.AccYear}>
                            {year.AccYear}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>

                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap">
                      Section
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={toData.sectionId}
                        onChange={(e) =>
                          setToData((p) => ({ ...p, sectionId: e.target.value }))
                        }
                      >
                        <option value="">Select Section</option>
                        {sections.map((s) => (
                          <option key={s.SectionId} value={s.SectionId}>
                            {s.Section}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>

                  <tr className="border border-gray-200">
                    <td className="px-3 py-[6px] font-medium text-gray-600 bg-gray-50 border-r border-gray-200 whitespace-nowrap">
                      Class
                    </td>
                    <td className="px-3 py-[5px]">
                      <select
                        className="w-full border border-gray-300 rounded px-2 py-[4px] text-xs bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                        value={toData.standardId}
                        onChange={handleToStandardChange}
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
                        onChange={(e) =>
                          setToData((p) => ({ ...p, divisionId: e.target.value }))
                        }
                      >
                        <option value="">
  {toData.standardId ? 'Select Division' : 'Select Class first'}
</option>
{toDivisions.map((d) => (
  <option key={d.DivisionId} value={d.DivisionId}>{d.Division}</option>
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
          <div className="overflow-auto max-h-[calc(100vh-420px)]">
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
                      {fromData.accYear && fromData.sectionId && fromData.standardId && fromData.divisionId
                        ? 'No students found.'
                        : 'Select AccYear, Section, Class and Division to load students.'}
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

export default SectionPromotion