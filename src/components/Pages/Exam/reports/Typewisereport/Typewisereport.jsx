import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { apps } from '../../../../../utils/menuData'
import { useLocation } from 'react-router-dom'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import TypeWiseReportFilter from './TypeWiseReportFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const TypeWiseReport = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const examApp = apps.find((a) => a.nameKey === 'apps.exam')

  const branchId = useSelector((state) => state.auth.userData.branchId)
  const userId = useSelector((state) => state.auth.userData?.id)

  const { canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('typeWiseReport')

  const {
    exportGenericToExcel,
    exportGenericToPdf,
    exportGenericToCsv,
  } = useReportExport()

  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)
  const [classCharge, setClassCharge] = useState('')

  const [filters, setFilters] = useState({
    AccYear: null,
    Standard: null,
    Division: null,
    ExamTerm: null,
    ExamType: null,
    Admno: '',
  })

  /* ================= BUILD PAYLOAD ================= */

  const buildPayload = (f) => ({
  acc_year:     f.AccYear  || null,
  standard_id:  f.Standard ? Number(f.Standard) : null,
  division_id:  f.Division ? Number(f.Division) : null,
  exam_term_id: f.ExamTerm ? Number(f.ExamTerm) : null,
  exam_type_id: f.ExamType ? Number(f.ExamType) : null,
  order_by:     "Admno",
})

  /* ================= FETCH ================= */

  const fetchReport = async (currentFilters = filters) => {
    console.log('Fetching report with filters:', currentFilters)

    try {
      setLoading(true)

      const payload = buildPayload(currentFilters)

      console.log('Payload sent to API:', payload)

      const res = await axiosInstance.post(
        'exam-type-wise-report',
        {
          ...payload,
          userId: String(userId),
        }
      )

      console.log('API Full Response:', res)
      console.log('API Data:', res.data)

      // Set class charge info
      setClassCharge(res.data?.class_charge || '')

      // Transform nested subjects into flattened rows
      const rawData = res.data?.data || res.data || []
      const flattened = []
      
      rawData.forEach((student) => {
        if (student.subjects && student.subjects.length > 0) {
          student.subjects.forEach((subject) => {
            flattened.push({
              admno: student.admno,
              name: student.name,
              subjectName: subject.short_name,
              maxMark: parseInt(subject.max) || 0,
              obtainedMark: parseInt(subject.mark) || 0,
              grade: subject.grade,
              total: student.total,
              percentage: student.percentage,
              failed: student.failed,
            })
          })
        }
      })
      
      setReportData(flattened)
    } catch (err) {
      console.error('Error fetching type wise report:', err)
      showToast.error('Failed to load type wise report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport()
  }, [])

  /* ================= GROUP + INSERT SUBTOTALS ================= */
  const processedData = useMemo(
    () => {
      if (!reportData.length) return []

      const toNum = (v) => parseFloat(v || 0)

      // Group by student (admno + name)
      const groupMap = new Map()
      reportData.forEach((row) => {
        const key = `${row.admno}|${row.name}`
        if (!groupMap.has(key)) groupMap.set(key, [])
        groupMap.get(key).push(row)
      })

      const result = []
      let grandObtained = 0
      let grandMax = 0
      let grandTotal = 0
      let slCounter = 1

      groupMap.forEach((rows) => {
        // Add each subject row - only first row gets the SL number
        rows.forEach((row, rowIdx) => {
          result.push({
            ...row,
            _slNo: rowIdx === 0 ? slCounter : '', // SL number only on first row
            admno: rowIdx === 0 ? row.admno : '', // Suppress duplicate admno
            name: rowIdx === 0 ? row.name : '',    // Suppress duplicate name
          })
        })
        slCounter++ // Increment only after processing all subjects of this student

        // Subtotal for this student
        if (rows.length > 0) {
          const subObtained = rows.reduce((s, r) => s + toNum(r.obtainedMark), 0)
          const subMax = rows.reduce((s, r) => s + toNum(r.maxMark), 0)
          const subTotal = rows[0].total || 0

          result.push({
            ...rows[0],
            _slNo: '',
            admno: '',
            name: '',
            subjectName: 'Subtotal',
            obtainedMark: subObtained,
            maxMark: subMax,
            total: subTotal,
            percentage: subMax > 0 ? (subObtained / subMax) * 100 : 0,
            grade: '',
            _isSubtotal: true,
          })

          grandObtained += subObtained
          grandMax += subMax
          grandTotal += subTotal
        }
      })

      // Grand Total row
      result.push({
        ...reportData[0],
        _slNo: '',
        admno: '',
        name: 'GRAND TOTAL',
        subjectName: '',
        obtainedMark: grandObtained,
        maxMark: grandMax,
        total: grandTotal,
        percentage: grandMax > 0 ? (grandObtained / grandMax) * 100 : 0,
        grade: '',
        _isGrandTotal: true,
      })

      return result
    },
    [reportData]
  )

  /* ================= FILTER HANDLERS ================= */

  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleRefresh = () => fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = {
      AccYear: null,
      Standard: null,
      Division: null,
      ExamTerm: null,
      ExamType: null,
      Admno: '',
    }

    setFilters(cleared)
    fetchReport(cleared)
  }

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    {
      key: '_slNo',
      label: 'Sl No',
      align: 'center',
      width: '60px',
      render: (v, row) => {
        if (row._isSubtotal || row._isGrandTotal) return ''
        return v
      },
    },
    {
      key: 'admno',
      label: 'Adm No',
      align: 'left',
      width: '100px',
      render: (v, row) => {
        if (row._isSubtotal || row._isGrandTotal) return ''
        return v || ''
      },
    },
    {
      key: 'name',
      label: 'Student Name',
      align: 'left',
      width: '200px',
      render: (v, row) => {
        if (row._isGrandTotal) return <span style={{ fontWeight: 700, color: '#1e293b' }}>GRAND TOTAL</span>
        if (row._isSubtotal) return <span style={{ fontWeight: 600, color: '#1d4ed8' }}>Subtotal</span>
        return v || ''
      },
    },
    {
      key: 'subjectName',
      label: 'Subject',
      align: 'left',
      width: '140px',
      render: (v, row) => {
        if (row._isSubtotal || row._isGrandTotal) return ''
        return v || '-'
      },
    },
    {
      key: 'maxMark',
      label: 'Max Mark',
      align: 'center',
      width: '90px',
      render: (v, row) => {
        if (row._isGrandTotal) {
          return <span style={{ fontWeight: 700, color: '#1e293b' }}>{v ?? '-'}</span>
        }
        if (row._isSubtotal) {
          return <span style={{ fontWeight: 600, color: '#1d4ed8' }}>{v ?? '-'}</span>
        }
        return v ?? '-'
      },
    },
    {
      key: 'obtainedMark',
      label: 'Obtained',
      align: 'center',
      width: '90px',
      render: (v, row) => {
        if (v === null || v === undefined) return '-'

        const num = parseFloat(v)
        let color = 'text-red-700'
        
        if (row._isGrandTotal) {
          color = ''
          return <span style={{ fontWeight: 700, color: '#1e293b' }}>{v}</span>
        }
        if (row._isSubtotal) {
          return <span style={{ fontWeight: 600, color: '#1d4ed8' }}>{v}</span>
        }

        color = num >= 90 ? 'text-green-700' : num >= 50 ? 'text-yellow-700' : 'text-red-700'
        return <span className={`font-semibold ${color}`}>{v}</span>
      },
    },
    {
      key: 'grade',
      label: 'Grade',
      align: 'center',
      width: '70px',
      render: (v, row) => {
        if (row._isSubtotal || row._isGrandTotal) return ''
        return v || '-'
      },
    },
    {
      key: 'total',
      label: 'Total',
      align: 'center',
      width: '80px',
      render: (v, row) => {
        if (row._isGrandTotal) {
          return <span style={{ fontWeight: 700, color: '#1e293b' }}>{v ?? '-'}</span>
        }
        if (row._isSubtotal) {
          return <span style={{ fontWeight: 600, color: '#1d4ed8' }}>{v ?? '-'}</span>
        }
        return v ?? '-'
      },
    },
    {
      key: 'percentage',
      label: 'Percentage',
      align: 'center',
      width: '100px',
      render: (v, row) => {
        if (v === null || v === undefined) return '-'
        if (row._isGrandTotal) {
          return <span style={{ fontWeight: 700, color: '#1e293b' }}>{parseFloat(v).toFixed(2)}%</span>
        }
        if (row._isSubtotal) {
          return <span style={{ fontWeight: 600, color: '#1d4ed8' }}>{parseFloat(v).toFixed(2)}%</span>
        }
        return <span className="font-semibold">{parseFloat(v).toFixed(2)}%</span>
      },
    },
  ]

  /* ================= ROW STYLING ================= */

  const getRowClassName = (row) => {
    if (row._isGrandTotal) return 'bg-slate-100 border-t-2 border-slate-400 font-bold'
    if (row._isSubtotal) return 'bg-blue-50 border-t border-blue-200'
    return ''
  }

  /* ================= EXPORT (uses raw filteredRaw, not grouped) ================= */

  const exportColumns = [
    { key: '_slNo', label: 'Sl No', align: 'center', width: 8 },
    { key: 'admno', label: 'Adm No', align: 'left', width: 14 },
    { key: 'name', label: 'Student Name', align: 'left', width: 24 },
    { key: 'subjectName', label: 'Subject', align: 'left', width: 20 },
    { key: 'maxMark', label: 'Max Mark', align: 'center', width: 12 },
    { key: 'obtainedMark', label: 'Obtained', align: 'center', width: 12 },
    { key: 'grade', label: 'Grade', align: 'center', width: 10 },
    { key: 'total', label: 'Total', align: 'center', width: 12 },
    { key: 'percentage', label: 'Percentage', align: 'center', width: 14 },
  ]

  const getExportOptions = () => ({
    fileName: 'Type_Wise_Report',
    title: 'Type Wise Report',
    subtitle: classCharge ? `Class: ${classCharge}` : '',
    columns: exportColumns,
    data: reportData, // Use raw data for export (not grouped)
    theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!reportData.length)
      return showToast.error('No data to export')

    exportGenericToExcel(getExportOptions())
  }

  const handleExportPdf = () => {
    if (!reportData.length)
      return showToast.error('No data to export')

    exportGenericToPdf({
      ...getExportOptions(),
      orientation: 'landscape',
    })
  }

  const handleExportCsv = () => {
    if (!reportData.length)
      return showToast.error('No data to export')

    exportGenericToCsv(getExportOptions())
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
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={examApp?.menus || menus}
        pageTitle={t('apps.exam') || 'Exam'}
        appIcon={examApp?.icon}
        subTitle={classCharge ? `Class Charge: ${classCharge}` : 'Type Wise Report'}
        actionButtons={[
          {
            label: t('common.actions.refresh') || 'Refresh',
            onClick: handleRefresh,
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            ),
          },
        ]}
        rightSideActionButtons={[
          ...(reportData.length > 0
            ? [
                {
                  label: 'Export Report',
                  variant: 'primary',
                  icon: (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                  ),
                  dropdown: [
                    {
                      label: 'Excel (.xlsx)',
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-emerald-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="2"
                          />
                          <path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: 'PDF (.pdf)',
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-red-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: 'CSV (.csv)',
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-blue-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line
                            x1="12"
                            y1="15"
                            x2="12"
                            y2="3"
                          />
                        </svg>
                      ),
                      onClick: handleExportCsv,
                    },
                  ],
                },
              ]
            : []),
        ]}
      />

      <TypeWiseReportFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        onClearFilters={handleClearFilters}
        recordCount={reportData.length}
        loading={loading}
      />

      <div>
        <ContentTable
          columns={columns}
          data={processedData}
          actions={[]}
          loading={loading}
          emptyMessage="No records found"
          maxHeight="56vh"
          rowClassName={getRowClassName}
        />
      </div>
    </div>
  )
}

export default TypeWiseReport