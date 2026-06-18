import React, { useState, useEffect, useCallback } from 'react'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const IssuedBooksFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId)
  const userId   = useSelector((state) => state.auth.userData.id)

  const [authors,     setAuthors]     = useState([])
  const [books,       setBooks]       = useState([])
  const [bookDetails, setBookDetails] = useState([])
  const [dataLoading, setDataLoading] = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  /* ─── Fetch Authors ──────────────────────────────────────────── */
  const fetchAuthors = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/libraryauthors', {
        branchId: branchId ? String(branchId) : String(1),
        userId:   String(userId),
      })
      setAuthors(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch library authors failed:', err)
      showToast.error('Failed to load library authors')
    }
  }, [branchId, userId])

  /* ─── Fetch Books ────────────────────────────────────────────── */
  const fetchBooks = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/librarybooks', {
        branchId: branchId ? String(branchId) : String(1),
        userId:   String(userId),
      })
      setBooks(Array.isArray(res.data?.books) ? res.data.books : [])
      setBookDetails(Array.isArray(res.data?.book_details) ? res.data.book_details : [])
    } catch (err) {
      console.error('Fetch library books failed:', err)
    }
  }, [branchId, userId])

  useEffect(() => {
    const loadAll = async () => {
      setDataLoading(true)
      await Promise.all([fetchAuthors(), fetchBooks()])
      setDataLoading(false)
    }
    loadAll()
  }, [fetchAuthors, fetchBooks])

  const isLoading = parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">

          {/* Book No */}
          <div className="col-span-1 -mt-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Book No
            </label>
            <select
              value={filters.BookNo || ''}
              onChange={(e) => onFilterChange('BookNo', e.target.value)}
              disabled={isLoading || dataLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-900
                         focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400
                         disabled:bg-gray-100 disabled:cursor-not-allowed hover:border-blue-400 transition-colors"
            >
              <option value="">All Books</option>
              {bookDetails.map((b) => (
                <option key={b.BookDetailsId} value={b.BookNo}>
                  {b.BookNo}
                </option>
              ))}
            </select>
          </div>

          {/* Book Title */}
          <div className="col-span-1 -mt-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Book Title
            </label>
            <select
              value={filters.BookTitle || ''}
              onChange={(e) => onFilterChange('BookTitle', e.target.value)}
              disabled={isLoading || dataLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-900
                         focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400
                         disabled:bg-gray-100 disabled:cursor-not-allowed hover:border-blue-400 transition-colors"
            >
              <option value="">All Titles</option>
              {books.map((b) => (
                <option key={b.BookId} value={b.BookTitle}>
                  {b.BookTitle}
                </option>
              ))}
            </select>
          </div>

          {/* Author */}
          <div className="col-span-1 -mt-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Author
            </label>
            <select
              value={filters.AuthorId || ''}
              onChange={(e) => onFilterChange('AuthorId', e.target.value)}
              disabled={isLoading || dataLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-900
                         focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400
                         disabled:bg-gray-100 disabled:cursor-not-allowed hover:border-blue-400 transition-colors"
            >
              <option value="">All Authors</option>
              {authors.map((a) => (
                <option key={a.AuthorId || a.authorId} value={a.AuthorId || a.authorId}>
                  {a.AuthorName || a.authorName}
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons */}
          <div className="col-span-2 flex items-end gap-2 pb-0.5">
            <button
              onClick={onSearch}
              disabled={isLoading || dataLoading}
              className="h-[28px] flex-1 px-3 bg-blue-900 hover:bg-blue-950 text-white text-sm font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {parentLoading ? (
                <><SpinnerIcon />Loading...</>
              ) : (
                <>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Search
                </>
              )}
            </button>

            <button
              onClick={onClearFilters}
              disabled={isLoading || dataLoading}
              className="h-[28px] flex-1 px-3 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm font-medium rounded transition-colors disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
          {(isLoading || dataLoading) && (
            <span className="text-xs text-blue-600 flex items-center gap-1">
              <SpinnerIcon />
              Loading...
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default IssuedBooksFilter