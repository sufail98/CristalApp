import React, { useState, useRef, forwardRef, useCallback, useEffect } from 'react';

const TextInput = forwardRef(({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  error = '',
  helperText = '',
  disabled = false,
  readOnly = false,
  required = false,
  className = '',
  icon = null,
  iconPosition = 'left',
  size = 'md',
  onFocus,
  onBlur,
  ...props
}, ref) => {
  const [isFocused, setIsFocused] = useState(false);
  const [activeSegment, setActiveSegment] = useState(null); // 'day' | 'month' | 'year' | 'hour' | 'minute'
  const [typingBuffer, setTypingBuffer] = useState('');

  const hiddenDateRef = useRef(null);
  const hiddenDateTimeRef = useRef(null);
  const visibleInputRef = useRef(null);
  const hiddenMonthRef = useRef(null);

  const sizeClasses = {
    sm: 'h-7 text-xs px-3',
    md: 'h-7 text-xs px-4',
    lg: 'h-7 text-base px-5'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  // Clear typing buffer whenever active segment changes
  useEffect(() => {
    setTypingBuffer('');
  }, [activeSegment]);

  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setTimeout(() => {
      setIsFocused(false);
      setActiveSegment(null);
    }, 200);
    onBlur?.(e);
  };

  // ── Open native date pickers ──────────────────────────────
  const openDatePicker = useCallback(() => {
    if (disabled) return;
    const el = hiddenDateRef.current;
    if (!el) return;
    try { el.showPicker?.(); } catch { el.focus(); }
  }, [disabled]);

  const openDateTimePicker = useCallback(() => {
    if (disabled) return;
    const el = hiddenDateTimeRef.current;
    if (!el) return;
    try { el.showPicker?.(); } catch { el.focus(); }
  }, [disabled]);

  const openMonthPicker = useCallback(() => {
  if (disabled) return;
  const el = hiddenMonthRef.current;
  if (!el) return;
  try { el.showPicker?.(); } catch { el.focus(); }
}, [disabled]);

  // ── Helpers ───────────────────────────────────────────────
  const getDaysInMonth = (month1Based, year) =>
    new Date(year, month1Based, 0).getDate();

  const getDateFromValue = useCallback(() => {
    if (!value) return new Date();
    // Append T00:00:00 for date-only strings to avoid UTC offset issues
    const dateStr = type === 'date' ? `${value}T00:00:00`
              : type === 'month' ? `${value}-01T00:00:00`
              : value;
    const d = new Date(dateStr);
    return isNaN(d) ? new Date() : d;
  }, [value, type]);

  const buildOutputValue = useCallback((date) => {
    if (type === 'month') return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const y = date.getFullYear();
    const mo = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    let out = `${y}-${mo}-${d}`;
    if (type === 'datetime-local') {
      const h = String(date.getHours()).padStart(2, '0');
      const mi = String(date.getMinutes()).padStart(2, '0');
      out += `T${h}:${mi}`;
    }
    return out;
  }, [type]);

  // ── Apply a typed numeric value to a specific segment ─────
  const applySegmentValue = useCallback((segment, numVal) => {
    const date = getDateFromValue();
    switch (segment) {
      case 'day': {
        const max = getDaysInMonth(date.getMonth() + 1, date.getFullYear());
        date.setDate(Math.min(Math.max(1, numVal), max));
        break;
      }
      case 'month': {
        const m0 = Math.min(Math.max(0, numVal - 1), 11);
        const max = getDaysInMonth(m0 + 1, date.getFullYear());
        date.setDate(Math.min(date.getDate(), max)); // clamp day to new month
        date.setMonth(m0);
        break;
      }
      case 'year': {
        date.setFullYear(numVal);
        const max = getDaysInMonth(date.getMonth() + 1, numVal);
        date.setDate(Math.min(date.getDate(), max)); // clamp day after leap-year change
        break;
      }
      case 'hour':
        date.setHours(Math.min(Math.max(0, numVal), 23));
        break;
      case 'minute':
        date.setMinutes(Math.min(Math.max(0, numVal), 59));
        break;
    }
    onChange({ target: { value: buildOutputValue(date) } });
  }, [getDateFromValue, buildOutputValue, onChange]);

  // ── Increment / decrement via arrow keys ──────────────────
  const adjustSegment = useCallback((segment, direction) => {
    if (!value) return;
    const date = getDateFromValue();
    switch (segment) {
      case 'day': {
        const max = getDaysInMonth(date.getMonth() + 1, date.getFullYear());
        let d = date.getDate() + direction;
        if (d < 1) d = max;
        if (d > max) d = 1;
        date.setDate(d);
        break;
      }
      case 'month': {
        let m = (date.getMonth() + direction + 12) % 12;
        const max = getDaysInMonth(m + 1, date.getFullYear());
        date.setDate(Math.min(date.getDate(), max));
        date.setMonth(m);
        break;
      }
      case 'year':
        date.setFullYear(date.getFullYear() + direction);
        break;
      case 'hour':
        date.setHours((date.getHours() + direction + 24) % 24);
        break;
      case 'minute':
        date.setMinutes((date.getMinutes() + direction + 60) % 60);
        break;
    }
    onChange({ target: { value: buildOutputValue(date) } });
  }, [value, getDateFromValue, buildOutputValue, onChange]);

  const getSegments = useCallback(() =>
    type === 'month'          ? ['month', 'year']
  : type === 'datetime-local' ? ['day', 'month', 'year', 'hour', 'minute']
  :                             ['day', 'month', 'year'],
  [type]);

  const advanceToNextSegment = useCallback((fromSegment) => {
    const segments = getSegments();
    const idx = segments.indexOf(fromSegment);
    if (idx < segments.length - 1) setActiveSegment(segments[idx + 1]);
  }, [getSegments]);

  // ── Keyboard handler ──────────────────────────────────────
  const handleKeyDown = useCallback((e) => {
    if (!activeSegment) return;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      adjustSegment(activeSegment, 1);
      setTypingBuffer('');
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      adjustSegment(activeSegment, -1);
      setTypingBuffer('');
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const segments = getSegments();
      const idx = segments.indexOf(activeSegment);
      if (idx > 0) setActiveSegment(segments[idx - 1]);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      advanceToNextSegment(activeSegment);
      return;
    }
    if (e.key === 'Tab') {
      setActiveSegment(null);
      return;
    }
    if (e.key === 'Backspace') {
      e.preventDefault();
      setTypingBuffer(prev => prev.slice(0, -1));
      return;
    }

    if (!/^[0-9]$/.test(e.key)) return;
    e.preventDefault();

    const digit = parseInt(e.key, 10);
    const newBuffer = typingBuffer + e.key;

    // ── DAY ──
    if (activeSegment === 'day') {
      const date = getDateFromValue();
      const maxDay = getDaysInMonth(date.getMonth() + 1, date.getFullYear());

      if (typingBuffer === '') {
        if (digit === 0) {
          setTypingBuffer('0'); // wait — "0" alone is invalid, user must continue
        } else if (digit > 3) {
          // 4-9: definitely single-digit day
          applySegmentValue('day', digit);
          advanceToNextSegment('day');
        } else {
          // 1, 2, 3 — could be first digit of 10-31, wait
          setTypingBuffer(e.key);
        }
      } else {
        // Second digit
        const val = parseInt(newBuffer, 10);
        if (val === 0) {
          // "00" invalid — reset buffer
          setTypingBuffer('0');
        } else if (val > maxDay) {
          // Exceeds month limit — apply first digit as day if valid
          const fallback = parseInt(typingBuffer, 10);
          applySegmentValue('day', fallback >= 1 ? fallback : 1);
          setTypingBuffer('');
          advanceToNextSegment('day');
        } else {
          applySegmentValue('day', val);
          setTypingBuffer('');
          advanceToNextSegment('day');
        }
      }
      return;
    }

    // ── MONTH ──
    if (activeSegment === 'month') {
      if (typingBuffer === '') {
        if (digit === 0) {
          setTypingBuffer('0');
        } else if (digit > 1) {
          // 2-9: single-digit month
          applySegmentValue('month', digit);
          advanceToNextSegment('month');
        } else {
          // digit === 1: could be 10, 11, 12, wait
          setTypingBuffer('1');
        }
      } else {
        const val = parseInt(newBuffer, 10);
        if (val === 0) {
          setTypingBuffer('0');
        } else if (val > 12) {
          // Invalid — apply first digit as month if valid
          const fallback = parseInt(typingBuffer, 10);
          applySegmentValue('month', fallback >= 1 ? fallback : 1);
          setTypingBuffer('');
          advanceToNextSegment('month');
        } else {
          applySegmentValue('month', val);
          setTypingBuffer('');
          advanceToNextSegment('month');
        }
      }
      return;
    }

    // ── YEAR (4 digits) ──
    if (activeSegment === 'year') {
      const nb = typingBuffer + e.key;
      setTypingBuffer(nb);
      if (nb.length === 4) {
        const y = parseInt(nb, 10);
        if (y >= 1000 && y <= 9999) applySegmentValue('year', y);
        setTypingBuffer('');
        advanceToNextSegment('year');
      }
      return;
    }

    // ── HOUR ──
    if (activeSegment === 'hour') {
      if (typingBuffer === '') {
        if (digit > 2) {
          applySegmentValue('hour', digit);
          advanceToNextSegment('hour');
        } else {
          setTypingBuffer(e.key);
        }
      } else {
        const val = parseInt(newBuffer, 10);
        if (val > 23) {
          applySegmentValue('hour', parseInt(typingBuffer, 10));
          setTypingBuffer('');
          advanceToNextSegment('hour');
        } else {
          applySegmentValue('hour', val);
          setTypingBuffer('');
          advanceToNextSegment('hour');
        }
      }
      return;
    }

    // ── MINUTE ──
    if (activeSegment === 'minute') {
      if (typingBuffer === '') {
        if (digit > 5) {
          applySegmentValue('minute', digit);
          // last segment, no advance
        } else {
          setTypingBuffer(e.key);
        }
      } else {
        const val = parseInt(newBuffer, 10);
        if (val > 59) {
          applySegmentValue('minute', parseInt(typingBuffer, 10));
          setTypingBuffer('');
        } else {
          applySegmentValue('minute', val);
          setTypingBuffer('');
        }
      }
    }
  }, [activeSegment, typingBuffer, adjustSegment, applySegmentValue,
    advanceToNextSegment, getSegments, getDateFromValue]);

  // ── Formatters ────────────────────────────────────────────
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const formatToDDMmmYYYY = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(`${dateStr}T00:00:00`);
    if (isNaN(date)) return '';
    return date.toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    }).replace(/ /g, '-');
  };

  const formatToDateTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date)) return '';
    const datePart = date.toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    }).replace(/ /g, '-');
    return `${datePart} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  };

  const formatToMonthYear = (val) => {
    if (!val) return '';
    const date = new Date(`${val}-01T00:00:00`);
    if (isNaN(date)) return '';
    return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }).replace(/ /g, '-');
  };

  // ── Styles ────────────────────────────────────────────────
  const isDateType = type === 'date';
  const isDateTimeType = type === 'datetime-local';
  const isMonthType = type === 'month';

  const borderClass = error
    ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-200'
    : isFocused
      ? 'border-blue-500 ring-2 ring-blue-200'
      : 'border-gray-300 hover:border-gray-400';

  const inputClass = `
    w-full ${sizeClasses[size]}
    ${icon && iconPosition === 'left' ? 'pl-10' : ''}
    ${icon && iconPosition === 'right' ? 'pr-10' : ''}
    border transition-all duration-200
    ${borderClass}
    ${disabled ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-white text-gray-900'}
    focus:outline-none placeholder:text-gray-400
  `;

  // ── Render clickable date segments ────────────────────────
  const renderDateSegments = (formattedValue, includeTime = false) => {
    if (!formattedValue) {
      return (
        <span className="text-gray-400 select-none">
          {includeTime ? 'DD-MMM-YYYY HH:MM' : 'DD-MMM-YYYY'}
        </span>
      );
    }

    const parts = formattedValue.split(' ');
    const [day, month, year] = parts[0].split('-');
    const timePart = parts[1]; // "HH:MM" or undefined

    const segCls = (seg) => `
      px-0.5 rounded cursor-pointer transition-colors select-none
      ${activeSegment === seg ? 'bg-blue-500 text-white' : 'hover:bg-blue-100'}
    `;

    const focusSeg = (seg) => (e) => {
      e.stopPropagation();
      setActiveSegment(seg);
      visibleInputRef.current?.focus();
    };

    // While typing, show the live buffer; otherwise show the formatted value
    const dispDay = (activeSegment === 'day' && typingBuffer) ? typingBuffer.padStart(2, '0') : day;
    const dispMonth = (activeSegment === 'month' && typingBuffer) ? typingBuffer : month;
    const dispYear = (activeSegment === 'year' && typingBuffer) ? typingBuffer.padEnd(4, '_') : year;
    const dispHour = timePart ? ((activeSegment === 'hour' && typingBuffer) ? typingBuffer.padStart(2, '0') : timePart.split(':')[0]) : '';
    const dispMin = timePart ? ((activeSegment === 'minute' && typingBuffer) ? typingBuffer.padStart(2, '0') : timePart.split(':')[1]) : '';

    return (
      <span className="flex items-center">
        <span className={segCls('day')} onClick={focusSeg('day')}>{dispDay}</span>
        <span className="select-none">-</span>
        <span className={segCls('month')} onClick={focusSeg('month')}>{dispMonth}</span>
        <span className="select-none">-</span>
        <span className={segCls('year')} onClick={focusSeg('year')}>{dispYear}</span>
        {includeTime && timePart && (
          <>
            <span className="mx-1 select-none"> </span>
            <span className={segCls('hour')} onClick={focusSeg('hour')}>{dispHour}</span>
            <span className="select-none">:</span>
            <span className={segCls('minute')} onClick={focusSeg('minute')}>{dispMin}</span>
          </>
        )}
      </span>
    );
  };

  // ── Calendar icon ─────────────────────────────────────────
  const CalendarIcon = ({ hiddenRef, value: iconValue, onChange: iconOnChange, type: iconType, disabled: iconDisabled }) => (
    <div className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400" style={{ position: 'absolute' }}>
      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <rect x="3" y="4" width="18" height="18" rx="2" strokeWidth="2" />
        <path strokeLinecap="round" strokeWidth="2" d="M16 2v4M8 2v4M3 10h18" />
      </svg>
      {/* Transparent native input overlaid on the icon — required for mobile tap-to-open */}
      <input
      
        ref={hiddenRef}
        type={iconType}
        value={iconValue || ''}
        onChange={iconOnChange}
        disabled={iconDisabled}
        tabIndex={-1}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          width: '100%',
          height: '100%',
          cursor: 'pointer',
        }}
      />
    </div>
  );

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-xs font-medium text-gray-700 mb-0.5">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        {icon && iconPosition === 'left' && (
          <div className={`absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 ${iconSizes[size]}`}>
            {icon}
          </div>
        )}

        {/* ── type="date" ── */}
{isDateType && (
  <>
    <div
      ref={visibleInputRef}
      tabIndex={disabled ? -1 : 0}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onClick={openDatePicker}
      className={inputClass + ' pr-8 flex items-center cursor-text'}
      style={{ outline: 'none' }}
    >
      {renderDateSegments(formatToDDMmmYYYY(value), false)}
    </div>
            <CalendarIcon
              hiddenRef={(node) => { hiddenDateRef.current = node; if (typeof ref === 'function') ref(node); else if (ref) ref.current = node; }}
              type="date"
              iconType="date"
              value={value}
              onChange={onChange}
              disabled={disabled}
            />
            <input
  ref={(node) => {
    hiddenDateRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }}
  type="date"
  value={value || ''}
  onChange={onChange}
  disabled={disabled}
  tabIndex={-1}
  style={{
    position: 'absolute',
    opacity: 0,
    pointerEvents: 'none',
    width: '100%',
    height: '100%',
  }}
  {...props}
/>
          </>
        )}

        {/* ── type="datetime-local" ── */}
        {isDateTimeType && (
          <>
            <div
              ref={visibleInputRef}
              tabIndex={disabled ? -1 : 0}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              onClick={openDateTimePicker}  
              className={inputClass + ' pr-8 flex items-center cursor-text'}
              style={{ outline: 'none' }}
            >
              {renderDateSegments(formatToDateTime(value), true)}
            </div>
            <CalendarIcon
  hiddenRef={(node) => {
    hiddenDateTimeRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }}
  type="datetime-local"
  iconType="datetime-local"
  value={value}
  onChange={onChange}
  disabled={disabled}
/>
            <input
              ref={(node) => {
                hiddenDateTimeRef.current = node;
                if (typeof ref === 'function') ref(node);
                else if (ref) ref.current = node;
              }}
              type="datetime-local"
              value={value || ''}
              onChange={onChange}
              disabled={disabled}
              tabIndex={-1}
              className="sr-only"
              {...props}
            />
          </>
        )}

        {isMonthType && (
          <>
            <div
              ref={visibleInputRef}
              tabIndex={disabled ? -1 : 0}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              onClick={openMonthPicker}
              className={inputClass + ' pr-8 flex items-center cursor-text'}
              style={{ outline: 'none' }}
            >
              {(() => {
                const formatted = formatToMonthYear(value);
                if (!formatted) return <span className="text-gray-400 select-none">MMM-YYYY</span>;
                const [month, year] = formatted.split('-');
                const segCls = (seg) => `px-0.5 rounded cursor-pointer transition-colors select-none ${activeSegment === seg ? 'bg-blue-500 text-white' : 'hover:bg-blue-100'}`;
                const focusSeg = (seg) => (e) => { e.stopPropagation(); setActiveSegment(seg); visibleInputRef.current?.focus(); };
                const dispMonth = (activeSegment === 'month' && typingBuffer) ? typingBuffer : month;
                const dispYear  = (activeSegment === 'year'  && typingBuffer) ? typingBuffer.padEnd(4, '_') : year;
                return (
                  <span className="flex items-center">
                    <span className={segCls('month')} onClick={focusSeg('month')}>{dispMonth}</span>
                    <span className="select-none">-</span>
                    <span className={segCls('year')}  onClick={focusSeg('year')}>{dispYear}</span>
                  </span>
                );
              })()}
            </div>
            <CalendarIcon
  hiddenRef={hiddenMonthRef}
  type="month"
  iconType="month"
  value={value}
  onChange={onChange}
  disabled={disabled}
/>
            <input
              ref={hiddenMonthRef}
              type="month"
              value={value || ''}
              onChange={onChange}
              disabled={disabled}
              tabIndex={-1}
              style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: '100%', height: '100%' }}
              {...props}
            />
          </>
        )}

        {/* ── All other input types ── */}
        {!isDateType && !isDateTimeType && !isMonthType && (
          <input
          
            ref={ref}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            onFocus={handleFocus}
            onBlur={handleBlur}
            className={inputClass}
            {...props}
          />
        )}

        {icon && iconPosition === 'right' && (
          <div className={`absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 ${iconSizes[size]}`}>
            {icon}
          </div>
        )}
      </div>

      {(error || helperText) && (
        <p className={`mt-1.5 text-sm ${error ? 'text-red-500' : 'text-gray-500'}`}>
          {error || helperText}
        </p>
      )}
    </div>
  );
});

TextInput.displayName = 'TextInput';
export default TextInput;