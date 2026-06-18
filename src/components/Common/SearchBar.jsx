import React, { useEffect, useState } from 'react'

/**
 * Reusable SearchBar
 *
 * @param {string} value        - Controlled search value (optional)
 * @param {function} onSearch   - Callback when search changes
 * @param {string} placeholder - Placeholder text
 * @param {number} delay       - Debounce delay (ms)
 */
const SearchBar = ({
  value = '',
  onSearch,
  placeholder = 'Search...',
  delay = 300,
}) => {
  const [searchTerm, setSearchTerm] = useState(value)

  // 🔁 Sync external value (if controlled)
  useEffect(() => {
    setSearchTerm(value)
  }, [value])

  // ⏳ Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch?.(searchTerm.trim())
    }, delay)

    return () => clearTimeout(timer)
  }, [searchTerm, delay, onSearch])

  return (
    <div className="max-w-2xl mx-auto">
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-1 pl-10 pr-4 rounded-md border border-gray-300
                     focus:outline-none focus:ring-1 focus:ring-blue-500
                     focus:border-transparent"
        />

        {/* Search Icon */}
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>
    </div>
  )
}

export default SearchBar
