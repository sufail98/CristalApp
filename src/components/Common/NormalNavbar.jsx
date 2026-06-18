import React, { useState, useRef, useEffect } from 'react'
import SearchBar from './SearchBar'
import TextInput from '../Common/LayOut/Textinput'

const ActionButton = ({ btn, index }) => (
  btn.dropdown ? (
    <DropdownButton key={index} btn={btn} />
  ) : (
    <button
      key={index}
      onClick={btn.onClick}
      disabled={btn.disabled}
      className={`px-3 py-1.5 text-xs rounded-[5px] font-medium
        transition-all duration-200 ease-in-out
        transform hover:scale-105 hover:shadow-md
        ${btn.variant === 'outline'
          ? 'border border-primary text-primary hover:bg-primary/10'
          : btn.variant === 'danger'
            ? 'bg-red-500 text-white hover:bg-red-600'
            : 'bg-primary text-white hover:bg-primary/80'
        }
        ${btn.disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      <span className="flex items-center gap-1">
        {btn.icon && btn.icon}
        {btn.label}
      </span>
    </button>
  )
)

const NormalNavbar = ({
  actionButtons = [],
  rightSideActionButtons = [],
  subTitle = '',
  search,
  filter,
  exportConfig,
}) => {
  return (
    <div className="px-4 pb-1 flex items-center gap-2 bg-white flex-wrap">

      {/* LEFT — action buttons */}
      {actionButtons.map((btn, i) => (
        <ActionButton key={i} btn={btn} index={i} />
      ))}

      {/* EXPORT BUTTONS */}
      {exportConfig && (
        <div className="flex items-center gap-1.5">
          {exportConfig.onExportExcel && (
            <button
              onClick={exportConfig.onExportExcel}
              disabled={exportConfig.disabled}
              className={`px-3 py-1.5 text-xs rounded-[5px] font-medium bg-emerald-600 text-white
                ${exportConfig.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-emerald-700'}`}
            >
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 9h18M3 15h18M9 3v18" />
                </svg>
                Excel
              </span>
            </button>
          )}

          {exportConfig.onExportPdf && (
            <button
              onClick={exportConfig.onExportPdf}
              disabled={exportConfig.disabled}
              className={`px-3 py-1.5 text-xs rounded-[5px] font-medium bg-red-500 text-white
                ${exportConfig.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-600'}`}
            >
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                PDF
              </span>
            </button>
          )}

          {exportConfig.onExportCsv && (
            <button
              onClick={exportConfig.onExportCsv}
              disabled={exportConfig.disabled}
              className={`px-3 py-1.5 text-xs rounded-[5px] font-medium bg-blue-500 text-white
                ${exportConfig.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-600'}`}
            >
              <span className="flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                CSV
              </span>
            </button>
          )}
        </div>
      )}

      {subTitle && (
        <span className="text-sm font-bold text-black whitespace-nowrap">
          {subTitle}
        </span>
      )}

      {/* SPACER — pushes right-side elements to the far right */}
      <div className="flex-1" />

      {/* RIGHT — date filter */}
      {filter && (
        <div className="flex items-center gap-1.5">
          <label className="text-xs text-gray-500 whitespace-nowrap">From</label>
          <TextInput
            type="date"
            value={filter.fromDate}
            onChange={(e) => filter.onFromDateChange(e.target.value)}
            size="sm"
          />
          <label className="text-xs text-gray-500 whitespace-nowrap">To</label>
          <TextInput
            type="date"
            value={filter.toDate}
            onChange={(e) => filter.onToDateChange(e.target.value)}
            size="sm"
          />
        </div>
      )}

      {/* RIGHT — search bar */}
      {search && (
        <div className="w-48">
          <SearchBar
            value={search.value}
            onSearch={search.onChange}
            placeholder={search.placeholder}
          />
        </div>
      )}

      {/* RIGHT — right side action buttons */}
      {rightSideActionButtons.map((btn, i) => (
        <ActionButton key={i} btn={btn} index={i} />
      ))}

    </div>
  )
}

const DropdownButton = ({ btn }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const timeoutRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div
      className="relative"
      ref={ref}
      onMouseEnter={() => {
        clearTimeout(timeoutRef.current)
        setOpen(true)
      }}
      onMouseLeave={() => {
        timeoutRef.current = setTimeout(() => {
          setOpen(false)
        }, 300)
      }}
    >
      <button
        onClick={() => {}}
        disabled={btn.disabled}
        className={`px-3 py-1.5 text-xs rounded-[5px] font-medium
          transition-all duration-200 ease-in-out
          transform hover:scale-105 hover:shadow-md
          ${btn.variant === 'outline'
            ? 'border border-primary text-primary hover:bg-primary/10'
            : btn.variant === 'danger'
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'bg-primary text-white hover:bg-primary/80'
          }
          ${btn.disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <span className="flex items-center gap-1">
          {btn.icon && btn.icon}
          {btn.label}
          <svg
            className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </button>

      {open && !btn.disabled && (
        <div className="absolute right-0 mt-1 bg-white shadow-lg border border-gray-100 rounded-md w-44 z-50 translate-x-10">
          {btn.dropdown.map((item, idx) => (
            <div
              key={idx}
              onClick={() => {
                item.onClick()
                setOpen(false)
              }}
              className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-black text-sm whitespace-nowrap"
            >
              <span className="flex items-center gap-2">
                {item.icon && item.icon}
                {item.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default NormalNavbar