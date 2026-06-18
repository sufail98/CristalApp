import React, { useState, useRef, useEffect, forwardRef } from 'react';

/**
 * TextArea - A versatile textarea component with advanced features
 * 
 * @param {string} label - Label text for the textarea
 * @param {string} value - Controlled textarea value
 * @param {function} onChange - Change handler
 * @param {string} placeholder - Placeholder text
 * @param {string} error - Error message to display
 * @param {string} helperText - Helper text below textarea
 * @param {boolean} disabled - Disabled state
 * @param {boolean} required - Required field indicator
 * @param {string} className - Additional CSS classes
 * @param {number} rows - Number of visible rows
 * @param {number} maxLength - Maximum character count
 * @param {boolean} showCharCount - Show character counter
 * @param {boolean} autoResize - Auto-resize based on content
 * @param {number} minHeight - Minimum height in pixels (for autoResize)
 * @param {number} maxHeight - Maximum height in pixels (for autoResize)
 * @param {string} resize - CSS resize property ('none', 'vertical', 'horizontal', 'both')
 * @param {function} onFocus - Focus handler
 * @param {function} onBlur - Blur handler
 */
const TextArea = forwardRef(({
  label,
  value,
  onChange,
  placeholder = '',
  error = '',
  helperText = '',
  disabled = false,
  required = false,
  className = '',
  rows = 4,
  maxLength,
  showCharCount = false,
  autoResize = false,
  minHeight = 100,
  maxHeight = 400,
  resize = 'vertical',
  onFocus,
  onBlur,
  ...props
}, ref) => {
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef(null);
  const internalRef = ref || textareaRef;

  // Auto-resize functionality
  useEffect(() => {
    if (autoResize && internalRef.current) {
      const textarea = internalRef.current;
      // Reset height to recalculate
      textarea.style.height = 'auto';
      // Calculate new height
      const newHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight);
      textarea.style.height = `${newHeight}px`;
    }
  }, [value, autoResize, minHeight, maxHeight, internalRef]);

  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const handleChange = (e) => {
    if (maxLength && e.target.value.length > maxLength) {
      return;
    }
    onChange(e);
  };

  const charCount = value?.length || 0;
  const isNearLimit = maxLength && charCount / maxLength > 0.9;
  const isAtLimit = maxLength && charCount >= maxLength;

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between mb-1.5">
        {label && (
          <label className="block text-sm font-medium text-gray-700">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        
        {showCharCount && maxLength && (
          <span
            className={`text-xs font-medium ${
              isAtLimit
                ? 'text-red-600'
                : isNearLimit
                  ? 'text-orange-600'
                  : 'text-gray-500'
            }`}
          >
            {charCount}/{maxLength}
          </span>
        )}
      </div>
      
      <div className="relative">
        <textarea
          ref={internalRef}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          rows={autoResize ? 1 : rows}
          maxLength={maxLength}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={`
            w-full px-4 py-3
            border
            transition-all duration-200
            ${error 
              ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
              : isFocused 
                ? 'border-blue-500 ring-2 ring-blue-200' 
                : 'border-gray-300 hover:border-gray-400'
            }
            ${disabled 
              ? 'bg-gray-100 text-gray-500 cursor-not-allowed' 
              : 'bg-white text-gray-900'
            }
            ${autoResize ? 'resize-none overflow-hidden' : `resize-${resize}`}
            focus:outline-none
            placeholder:text-gray-400
            text-base
            leading-relaxed
          `}
          style={autoResize ? { minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` } : {}}
          {...props}
        />
      </div>
      
      <div className="flex items-start justify-between mt-1.5">
        {(error || helperText) && (
          <p className={`text-sm flex-1 ${error ? 'text-red-500' : 'text-gray-500'}`}>
            {error || helperText}
          </p>
        )}
        
        {showCharCount && !maxLength && (
          <span className="text-xs text-gray-500 ml-2">
            {charCount} characters
          </span>
        )}
      </div>
    </div>
  );
});

TextArea.displayName = 'TextArea';

export default TextArea;