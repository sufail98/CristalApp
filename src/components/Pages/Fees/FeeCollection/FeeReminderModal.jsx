import React, { useEffect, useRef, useState } from 'react'
import { FaBell, FaTimes, FaExclamationTriangle, FaClock, FaCheck, FaSpinner, FaRedo } from 'react-icons/fa'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'

const FeeReminderModal = ({ isOpen, onClose, reminders = [], studentName = '', onStatusUpdate }) => {
  const modalRef = useRef(null)
  const [localReminders, setLocalReminders] = useState([])
  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => { setLocalReminders(reminders) }, [reminders])

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape' && isOpen) onClose() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  useEffect(() => {
    if (isOpen && modalRef.current) modalRef.current.focus()
  }, [isOpen])

  if (!isOpen || localReminders.length === 0) return null

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    } catch { return dateStr }
  }

  const updateStatus = async (reminder, newStatus) => {
    if (updatingId === reminder.studentfeeremainderid) return

    const isDeactivating = !newStatus

    const result = await Swal.fire({
      title: isDeactivating ? 'Mark as Inactive?' : 'Mark as Active?',
      text: isDeactivating
        ? `"${reminder.reminderhead || 'This reminder'}" will be resolved.`
        : `"${reminder.reminderhead || 'This reminder'}" will be re-activated.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: isDeactivating ? '#16a34a' : '#f59e0b',
      cancelButtonColor: '#6b7280',
      confirmButtonText: isDeactivating ? 'Yes, Mark Inactive' : 'Yes, Reactivate',
      cancelButtonText: 'Cancel',
      customClass: { popup: 'rounded-xl' },
    })

    if (!result.isConfirmed) return

    setUpdatingId(reminder.studentfeeremainderid)
    try {
      await axiosInstance.post('student-fee-reminder/update-status', {
        studentfeeremainderid: reminder.studentfeeremainderid,
        status: newStatus,
      })

      setLocalReminders((prev) =>
        prev.map((r) =>
          r.studentfeeremainderid === reminder.studentfeeremainderid
            ? { ...r, status: newStatus }
            : r
        )
      )

      showToast.success(
        isDeactivating ? 'Reminder marked as inactive' : 'Reminder re-activated successfully'
      )

      if (onStatusUpdate) onStatusUpdate(reminder.studentfeeremainderid, newStatus)
    } catch (err) {
      console.error('Failed to update reminder status:', err)
      showToast.error('Failed to update reminder status')
    } finally {
      setUpdatingId(null)
    }
  }

  const activeCount   = localReminders.filter((r) => r.status !== false).length
  const resolvedCount = localReminders.filter((r) => r.status === false).length

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
        onClick={onClose}
      >
        <div
          ref={modalRef}
          tabIndex={-1}
          className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 outline-none"
          style={{
            animation: 'feeReminderSlideIn 0.25s cubic-bezier(0.34,1.56,0.64,1)',
            border: '2px solid #f59e0b',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className="flex items-center gap-3 px-5 py-4 rounded-t-xl"
            style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' }}
          >
            <div
              className="flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0"
              style={{ background: '#f59e0b', animation: 'bellShake 0.6s ease-in-out 0.3s 3' }}
            >
              <FaBell className="text-white" size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-amber-900 text-base leading-tight">Fee Reminder</h2>
              {studentName && (
                <p className="text-amber-700 text-xs truncate mt-0.5">{studentName}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="flex items-center justify-center w-7 h-7 rounded-full hover:bg-amber-200 transition-colors flex-shrink-0"
              title="Close"
            >
              <FaTimes size={13} className="text-amber-700" />
            </button>
          </div>

          {/* Warning strip */}
          <div
            className="flex items-center gap-2 px-5 py-2"
            style={{ background: '#fffbeb', borderBottom: '1px solid #fde68a' }}
          >
            <FaExclamationTriangle size={12} className="text-amber-500 flex-shrink-0" />
            <span className="text-xs text-amber-700 font-medium">
              {activeCount} active reminder{activeCount !== 1 ? 's' : ''} —{' '}
              {activeCount > 0
                ? <><span className="font-bold">Mark Inactive</span> to resolve</>
                : 'all reminders resolved'
              }
            </span>
          </div>

          {/* Reminder list */}
          <div className="px-5 py-4 space-y-3 overflow-y-auto" style={{ maxHeight: '340px' }}>
            {localReminders.map((reminder, idx) => {
              const isActive   = reminder.status !== false
              const isUpdating = updatingId === reminder.studentfeeremainderid

              return (
                <div
                  key={reminder.studentfeeremainderid || idx}
                  className="rounded-lg p-3 border transition-all"
                  style={{
                    background:   isActive ? '#fafafa' : '#f9fafb',
                    borderColor:  isActive ? '#e5e7eb' : '#d1d5db',
                    borderLeft:   `3px solid ${isActive ? '#f59e0b' : '#9ca3af'}`,
                    opacity:      isActive ? 1 : 0.6,
                  }}
                >
                  {/* Row 1: title + badge */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-sm" style={{ color: isActive ? '#1f2937' : '#6b7280' }}>
                      {reminder.reminderhead || 'Fee Reminder'}
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full flex-shrink-0 font-medium"
                      style={{
                        background: isActive ? '#fef9c3' : '#f3f4f6',
                        color:      isActive ? '#854d0e' : '#6b7280',
                      }}
                    >
                      {isActive ? 'Pending' : 'Inactive'}
                    </span>
                  </div>

                  {/* Notes */}
                  {reminder.notes && (
                    <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">{reminder.notes}</p>
                  )}

                  {/* Row 2: meta + action */}
                  <div className="flex items-center justify-between gap-2 mt-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      {reminder.accyear && (
                        <span className="text-xs text-gray-400">
                          Year: <span className="text-gray-600 font-medium">{reminder.accyear}</span>
                        </span>
                      )}
                      {reminder.createddate && (
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                          <FaClock size={10} />
                          {formatDate(reminder.createddate)}
                        </span>
                      )}
                    </div>

                    {/* ── Action button ── */}
                    {isActive ? (
                      // Mark Inactive
                      <button
                        onClick={() => updateStatus(reminder, false)}
                        disabled={isUpdating}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex-shrink-0"
                        style={{
                          background:   isUpdating ? '#e5e7eb' : '#dcfce7',
                          color:        isUpdating ? '#9ca3af' : '#166534',
                          border:       `1px solid ${isUpdating ? '#d1d5db' : '#bbf7d0'}`,
                          cursor:       isUpdating ? 'not-allowed' : 'pointer',
                        }}
                        onMouseEnter={(e) => {
                          if (!isUpdating) {
                            e.currentTarget.style.background   = '#166534'
                            e.currentTarget.style.color        = '#fff'
                            e.currentTarget.style.borderColor  = '#166534'
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isUpdating) {
                            e.currentTarget.style.background   = '#dcfce7'
                            e.currentTarget.style.color        = '#166534'
                            e.currentTarget.style.borderColor  = '#bbf7d0'
                          }
                        }}
                      >
                        {isUpdating ? <FaSpinner size={10} className="animate-spin" /> : <FaCheck size={10} />}
                        {isUpdating ? 'Updating...' : 'Mark Inactive'}
                      </button>
                    ) : (
                      // Mark Active
                      <button
                        onClick={() => updateStatus(reminder, true)}
                        disabled={isUpdating}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all flex-shrink-0"
                        style={{
                          background:   isUpdating ? '#e5e7eb' : '#eff6ff',
                          color:        isUpdating ? '#9ca3af' : '#1d4ed8',
                          border:       `1px solid ${isUpdating ? '#d1d5db' : '#bfdbfe'}`,
                          cursor:       isUpdating ? 'not-allowed' : 'pointer',
                        }}
                        onMouseEnter={(e) => {
                          if (!isUpdating) {
                            e.currentTarget.style.background   = '#1d4ed8'
                            e.currentTarget.style.color        = '#fff'
                            e.currentTarget.style.borderColor  = '#1d4ed8'
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isUpdating) {
                            e.currentTarget.style.background   = '#eff6ff'
                            e.currentTarget.style.color        = '#1d4ed8'
                            e.currentTarget.style.borderColor  = '#bfdbfe'
                          }
                        }}
                      >
                        {isUpdating ? <FaSpinner size={10} className="animate-spin" /> : <FaRedo size={10} />}
                        {isUpdating ? 'Updating...' : 'Mark Active'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Footer */}
          <div
            className="px-5 py-3 flex items-center justify-between rounded-b-xl"
            style={{ background: '#fafafa', borderTop: '1px solid #f3f4f6' }}
          >
            <span className="text-xs text-gray-400">
              {resolvedCount} of {localReminders.length} resolved
            </span>
            <button
              onClick={onClose}
              className="px-5 py-1.5 rounded-lg text-sm font-semibold transition-all"
              style={{ background: '#f59e0b', color: '#fff', boxShadow: '0 2px 6px rgba(245,158,11,0.35)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#d97706')}
              onMouseLeave={(e) => (e.currentTarget.style.background = '#f59e0b')}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes feeReminderSlideIn {
          from { opacity: 0; transform: scale(0.88) translateY(-16px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes bellShake {
          0%,100% { transform: rotate(0deg); }
          20%      { transform: rotate(-18deg); }
          40%      { transform: rotate(18deg); }
          60%      { transform: rotate(-12deg); }
          80%      { transform: rotate(10deg); }
        }
      `}</style>
    </>
  )
}

export default FeeReminderModal
