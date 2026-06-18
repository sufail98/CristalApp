import React, { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

const Modal = ({
  isOpen,
  title,
  children,
  onClose,
  onSave,
  isSaving = false,
  mode = 'add',
  showSave = true,
  width = 'max-w-3xl',
}) => {
  const modalRef = useRef(null)
  const { t } = useTranslation()

  /* ================= KEYBOARD EVENTS ================= */
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose?.()
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (mode !== 'view') {
          onSave?.()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, onSave, mode])

  /* ================= AUTO FOCUS ================= */
  useEffect(() => {
    if (!isOpen || mode === 'view') return

    const focusFirstInput = () => {
      const input = modalRef.current?.querySelector(
        'input:not([readonly]):not([disabled]), textarea:not([readonly]), select:not([disabled])'
      )
      input?.focus()
    }

    requestAnimationFrame(focusFirstInput)
  }, [isOpen, mode])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      
      {/* ⭐ Auto Size Modal */}
      <div
        ref={modalRef}
        className={`bg-white rounded-xl w-full ${width} p-6 shadow-lg`}
      >

        {/* BODY */}
        <div>{children}</div>

        {/* FOOTER */}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200"
            onClick={onClose}
            disabled={isSaving}
          >
            {t('common.actions.close')}
          </button>

          {mode !== 'view' && showSave && (
            <button
              type="button"
              className={`px-4 py-2 rounded text-white ${
                isSaving
                  ? 'bg-primary cursor-not-allowed'
                  : 'bg-primary hover:bg-primary'
              }`}
              onClick={onSave}
              disabled={isSaving}
            >
              {isSaving
                ? t('common.loading')
                : t('common.actions.save')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default Modal
