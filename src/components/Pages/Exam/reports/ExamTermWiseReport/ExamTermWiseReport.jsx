import React, { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { apps } from '../../../../../utils/menuData'
import { useLocation } from 'react-router-dom'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import ExamTermWiseReportFilter from './ExamTermWiseReportFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'
import Loading from '../../../../Common/Loading'

const ExamTermWiseReport = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const examApp = apps.find((a) => a.nameKey === 'apps.exam')

  const branchId = 1
  const userId = useSelector((state) => state.auth.userData?.id)

  const { canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('examTermWiseReport')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)

  const [filters, setFilters] = useState({
    AccYear: null,
    Standard: null,
    Division: null,
    ExamTerm: null,
  })

  /* ================= BUILD PAYLOAD ================= */
  const buildPayload = (f) => {
    const payload = { branchId: Number(branchId) || 1, order_by: 'Name' }
    if (f.AccYear) payload.acc_year = f.AccYear
    if (f.Standard) payload.standard_id = Number(f.Standard)
    if (f.Division) payload.division_id = Number(f.Division)
    if (f.ExamTerm) payload.exam_term_id = Number(f.ExamTerm)
    return payload
  }

  /* ================= FETCH ================= */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const payload = buildPayload(currentFilters)
      const res = await axiosInstance.post('term-wise-report', {
        ...payload,
        userId: String(userId),
      })
      setReportData(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Error fetching exam term wise report:', err)
      showToast.error('Failed to load exam term wise report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchReport() }, [])

  /* ================= BUILD DYNAMIC COLUMN SCHEMA ================= */
  // Derive the unique exam_types and their subjects from data
  const columnSchema = useMemo(() => {
    // Map: exam_type_name -> Set of subject names
    const typeMap = new Map()

    reportData.forEach((student) => {
      student.exam_types?.forEach((et) => {
        if (!typeMap.has(et.exam_type)) typeMap.set(et.exam_type, [])
        et.subjects?.forEach((sub) => {
          const arr = typeMap.get(et.exam_type)
          if (!arr.find((s) => s.subject === sub.subject)) {
            arr.push({ subject: sub.subject, max_mark: sub.max_mark })
          }
        })
      })
    })

    // Convert to array for rendering
    return Array.from(typeMap.entries()).map(([examType, subjects]) => ({
      examType,
      subjects,
    }))
  }, [reportData])

  /* ================= BUILD FLAT ROWS (one per student) ================= */
  const tableRows = useMemo(() => {
    return reportData.map((student, idx) => {
      const row = {
        _slNo: idx + 1,
        admno: student.admno,
        name: student.name,
        grand_total: student.grand_total,
      }

      student.exam_types?.forEach((et) => {
        et.subjects?.forEach((sub) => {
          // key: examType___subject
          row[`${et.exam_type}___${sub.subject}`] = sub.mark ?? '-'
          row[`${et.exam_type}___grade___${sub.subject}`] = sub.grade || '-'
        })
        row[`${et.exam_type}___type_total`] = et.type_total ?? '-'
        row[`${et.exam_type}___type_max_total`] = et.type_max_total ?? '-'
      })

      return row
    })
  }, [reportData])

  /* ================= FILTER HANDLERS ================= */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))
  const handleSearch = () => fetchReport(filters)
  const handleRefresh = () => fetchReport(filters)
  const handleClearFilters = () => {
    const cleared = { AccYear: null, Standard: null, Division: null, ExamTerm: null }
    setFilters(cleared)
    fetchReport(cleared)
  }

  /* ================= EXPORT (flat) ================= */
  const exportColumns = useMemo(() => {
    const cols = [
      { key: '_slNo', label: 'Sl No', align: 'center', width: 8 },
      { key: 'admno', label: 'Adm No', align: 'left', width: 12 },
      { key: 'name', label: 'Student Name', align: 'left', width: 22 },
    ]
    columnSchema.forEach(({ examType, subjects }) => {
      subjects.forEach(({ subject, max_mark }) => {
        cols.push({
          key: `${examType}___${subject}`,
          label: `${examType} ${subject} (${max_mark})`,
          align: 'center',
          width: 14,
        })
      })
      cols.push({ key: `${examType}___type_total`, label: `${examType} Total`, align: 'center', width: 12 })
    })
    cols.push({ key: 'grand_total', label: 'Grand Total', align: 'center', width: 12 })
    return cols
  }, [columnSchema])

  const getExportOptions = () => ({
    fileName: 'Exam_Term_Wise_Report',
    title: 'Exam Term Wise Report',
    subtitle: filters.AccYear ? `Academic Year: ${filters.AccYear}` : '',
    columns: exportColumns,
    data: tableRows,
    theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!tableRows.length) return showToast.error('No data to export')
    exportGenericToExcel(getExportOptions())
  }
  const handleExportPdf = () => {
    if (!tableRows.length) return showToast.error('No data to export')
    exportGenericToPdf({ ...getExportOptions(), orientation: 'landscape' })
  }
  const handleExportCsv = () => {
    if (!tableRows.length) return showToast.error('No data to export')
    exportGenericToCsv(getExportOptions())
  }

  /* ================= RENDER PERMISSION GUARDS ================= */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  if (!canView) return <NoAccess message={message.view} />

  /* ================= RENDER TABLE ================= */
  const hasData = tableRows.length > 0

  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={examApp?.menus || menus}
        pageTitle={t('apps.exam') || 'Exam'}
        appIcon={examApp?.icon}
        subTitle="Exam Term Wise Report"
        actionButtons={[
          {
            label: t('common.actions.refresh') || 'Refresh',
            onClick: handleRefresh,
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            ),
          },
        ]}
        rightSideActionButtons={[
          ...(hasData ? [{
            label: 'Export Report',
            variant: 'primary',
            icon: (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              </svg>
            ),
            dropdown: [
              { label: 'Excel (.xlsx)', onClick: handleExportExcel },
              { label: 'PDF (.pdf)', onClick: handleExportPdf },
              { label: 'CSV (.csv)', onClick: handleExportCsv },
            ],
          }] : []),
        ]}
      />

      <ExamTermWiseReportFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        onClearFilters={handleClearFilters}
        recordCount={reportData.length}
        loading={loading}
      />

      <div className="m-2">
      

        {/* Custom pivot table */}
        {loading ? (
         <Loading/>
        ) : !hasData ? (
          <div className="bg-blue-50 rounded border border-blue-100 flex flex-col items-center justify-center py-16 text-center">
            <p className="font-bold text-gray-700">No records available</p>
            <p className="text-sm text-gray-500 mt-1">No entries match your current query. Try changing filters or create new data.</p>
          </div>
        ) : (
          <div className="overflow-auto rounded border border-gray-200 bg-white" style={{ maxHeight: 'calc(100vh - 280px)' }}>
            <table className="text-xs border-collapse" style={{ minWidth: '100%' }}>
              <thead className="sticky top-0 z-10">
                {/* ROW 1: grouped exam type headers */}
                <tr>
                  {/* Fixed left columns */}
                  <th rowSpan={2} className="border border-gray-300 bg-gray-100 px-2 py-2 text-center whitespace-nowrap" style={{ minWidth: 45 }}>Sl No</th>
                  <th rowSpan={2} className="border border-gray-300 bg-gray-100 px-2 py-2 text-left whitespace-nowrap" style={{ minWidth: 80 }}>Adm No</th>
                  <th rowSpan={2} className="border border-gray-300 bg-gray-100 px-2 py-2 text-left whitespace-nowrap" style={{ minWidth: 160 }}>Student Name</th>

                  {/* Exam type group headers */}
                  {columnSchema.map(({ examType, subjects }) => (
                    <th
                      key={examType}
                      colSpan={subjects.length + 1} // +1 for type total
                      className="border border-gray-300 bg-primary text-white px-2 py-1.5 text-center whitespace-nowrap font-semibold"
                    >
                      {examType}
                    </th>
                  ))}

                  {/* Grand total */}
                  <th rowSpan={2} className="border border-gray-300 bg-gray-700 text-white px-2 py-2 text-center whitespace-nowrap" style={{ minWidth: 80 }}>
                    Grand Total
                  </th>
                </tr>

                {/* ROW 2: subject sub-headers */}
                <tr>
                  {columnSchema.map(({ examType, subjects }) => (
                    <React.Fragment key={examType}>
                      {subjects.map(({ subject, max_mark }) => (
                        <th
                          key={subject}
                          className="border border-gray-300 bg-blue-50 px-2 py-1.5 text-center whitespace-nowrap"
                          style={{ minWidth: 70 }}
                        >
                          <div className="font-semibold text-gray-700">{subject}</div>
                          <div className="text-gray-400 font-normal">({max_mark})</div>
                        </th>
                      ))}
                      <th
                        className="border border-gray-300 bg-blue-100 px-2 py-1.5 text-center whitespace-nowrap font-semibold text-blue-800"
                        style={{ minWidth: 70 }}
                      >
                        Total
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>

              <tbody>
                {tableRows.map((row, idx) => (
                  <tr
                    key={row.admno + idx}
                    className={idx % 2 === 0 ? 'bg-white hover:bg-blue-50' : 'bg-gray-50 hover:bg-blue-50'}
                  >
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{row._slNo}</td>
                    <td className="border border-gray-200 px-2 py-1.5">{row.admno}</td>
                    <td className="border border-gray-200 px-2 py-1.5 font-medium">{row.name}</td>

                    {columnSchema.map(({ examType, subjects }) => (
                      <React.Fragment key={examType}>
                        {subjects.map(({ subject }) => {
                          const val = row[`${examType}___${subject}`]
                          const num = parseFloat(val)
                          const color =
                            val === '-' || val === undefined || val === null ? 'text-gray-400'
                              : num >= 90 ? 'text-green-700 font-semibold'
                              : num >= 50 ? 'text-yellow-700 font-semibold'
                              : num > 0 ? 'text-red-600 font-semibold'
                              : 'text-gray-500'
                          return (
                            <td key={subject} className={`border border-gray-200 px-2 py-1.5 text-center ${color}`}>
                              {val ?? '-'}
                            </td>
                          )
                        })}
                        {/* Type total */}
                        <td className="border border-gray-200 px-2 py-1.5 text-center font-semibold text-blue-700 bg-blue-50">
                          {row[`${examType}___type_total`] ?? '-'}
                        </td>
                      </React.Fragment>
                    ))}

                    {/* Grand total */}
                    <td className="border border-gray-200 px-2 py-1.5 text-center font-bold text-gray-800 bg-gray-100">
                      {row.grand_total ?? '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default ExamTermWiseReport