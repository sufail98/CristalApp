import React, { useState } from 'react'
import { FaUser, FaGraduationCap, FaPhone, FaVenusMars, FaUsers, FaBus, FaMapMarkerAlt } from 'react-icons/fa'

/* ─── skeleton loader ─────────────────────────────────────── */
const Skeleton = () => (
  <div className="p-2 space-y-2 animate-pulse">
    <div className="flex items-center gap-3 mb-3 p-2 bg-blue-50 rounded-lg border border-blue-100">
      <div className="w-14 h-14 rounded-full bg-gray-200 shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-gray-200 rounded w-3/4" />
        <div className="h-2.5 bg-gray-200 rounded w-1/2" />
        <div className="h-2.5 bg-gray-200 rounded w-1/3" />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="h-10 bg-gray-100 rounded" />
      ))}
    </div>
  </div>
)

/* ─── empty state ─────────────────────────────────────────── */
const EmptyState = () => (
  <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2">
    <FaUser size={32} className="opacity-30" />
    <p className="text-sm">No student selected</p>
  </div>
)

/* ─── main component ──────────────────────────────────────── */
const FeeSettingRightPanel = ({ studentData, isLoadingStudent }) => {
  const fields = studentData
    ? [
        { label: 'Gender',         value: studentData.Gender,        icon: FaVenusMars    },
        { label: 'Father',         value: studentData.Father,        icon: FaUsers        },
        { label: 'Mother',         value: studentData.Mother,        icon: FaUsers        },
        { label: 'Mobile',         value: studentData.Mobile,        icon: FaPhone        },
        { label: 'Class',          value: [studentData.Standard, studentData.Division].filter(Boolean).join(' — '), icon: FaGraduationCap },
        { label: 'Concession',     value: studentData.ConsessionType || 'NA',             icon: FaUser         },
        { label: 'Vehicle',        value: studentData.VehicleNo      || 'NA',             icon: FaBus          },
        { label: 'Fare',           value: studentData.Fare ? `₹ ${studentData.Fare}` : 'NA', icon: null       },
        { label: 'Route',          value: studentData.Route          || 'NA',             icon: FaMapMarkerAlt },
        { label: 'Boarding Point', value: studentData.BoardingPoint  || 'NA',             icon: FaMapMarkerAlt },
      ]
    : []

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">

      {/* Header — identical to RightPanel */}
      <div className="bg-[#0f2a4a] px-3 py-2.5">
        <h3 className="text-white font-bold text-sm tracking-wide">Student Details</h3>
      </div>

      {/* Body */}
      <div className="overflow-y-auto flex-1" style={{ maxHeight: 'calc(100vh - 160px)' }}>
        {isLoadingStudent && <Skeleton />}

        {!isLoadingStudent && !studentData && <EmptyState />}

        {!isLoadingStudent && studentData && (
          <div className="p-2">

            {/* Avatar + name card — same as ProfileTab */}
            <div className="flex items-center gap-3 mb-3 p-2 bg-blue-50 rounded-lg border border-blue-100">
              <div className="w-14 h-14 rounded-full bg-blue-200 flex items-center justify-center overflow-hidden shrink-0 border-2 border-blue-300">
                {studentData.Image ? (
                  <img
                    src={studentData.Image}
                    alt={studentData.Name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.style.display = 'none' }}
                  />
                ) : (
                  <FaUser className="text-blue-400" size={24} />
                )}
              </div>
              <div>
                <p className="font-bold text-gray-800 text-sm leading-tight">
                  {studentData.Name || '—'}
                </p>
                <p className="text-xs text-gray-500">
                  {studentData.Standard}{studentData.Division && ` ${studentData.Division}`}
                </p>
                <p className="text-xs text-blue-600 font-medium">
                  {studentData.AccYear}
                </p>
              </div>
            </div>

            {/* 2-column grid — identical pattern to ProfileTab */}
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
              {fields.map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded p-1.5 border border-gray-100">
                  <p className="text-xs text-gray-400 leading-none mb-0.5">{label}</p>
                  <p className="text-xs font-semibold text-gray-700 truncate">{value || 'NA'}</p>
                </div>
              ))}
            </div>

          </div>
        )}
      </div>
    </div>
  )
}

export default FeeSettingRightPanel