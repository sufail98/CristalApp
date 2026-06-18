import React, { useState, useEffect } from 'react'
import { FaTimes, FaSearch } from 'react-icons/fa'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const StudentSelectionModal = ({ isOpen, onClose, onSelectStudent, branchId }) => {
  const [students, setStudents] = useState([])
  const [filteredStudents, setFilteredStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (isOpen) {
      fetchAllStudents()
    }
  }, [isOpen])

  useEffect(() => {
    // Filter students based on search term
    if (searchTerm.trim() === '') {
      setFilteredStudents(students)
    } else {
      const term = searchTerm.toLowerCase()
      const filtered = students.filter(
        (student) =>
          (student.Admno && student.Admno.toLowerCase().includes(term)) ||
          (student.FirstName && student.FirstName.toLowerCase().includes(term)) ||
          (student.LastName && student.LastName.toLowerCase().includes(term)) ||
          (student.ClassName && student.ClassName.toLowerCase().includes(term))||
          (student.Division && student.Division.toLowerCase().includes(term)) 
      )
      setFilteredStudents(filtered)
    }
  }, [searchTerm, students])

  const fetchAllStudents = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(`studentadmissions`, {
  branchId,
  userId: null,
})
      const data = res.data?.data || res.data || []
      
      
      // Extract student objects from the response
      const extractedStudents = data.map((item) => {
        if (item.student) {
          return {
            Admno: item.student.Admno,
            FirstName: item.student.Name,
            LastName: item.student.Father,
            ClassName: item.current_status?.StandardName,   // from current_status
      Division: item.current_status?.DivisionName,
            FatherName: item.student.Father,
            ...item.student, // Keep all original data for reference
          }
        }
        return item
      })
      
      
      setStudents(extractedStudents)
      setFilteredStudents(extractedStudents)
    } catch (err) {
      console.error('Fetch students failed:', err)
      showToast.error('Failed to load students')
      setStudents([])
      setFilteredStudents([])
    } finally {
      setLoading(false)
    }
  }

  const handleStudentDoubleClick = (student) => {
    if (student.Admno) {
      onSelectStudent(student.Admno)
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">Select Student</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            title="Close"
          >
            <FaTimes size={20} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <FaSearch className="text-gray-400" />
            <input
              type="text"
              placeholder="Search by admission no., name, or class..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <span className="text-sm text-gray-500">
              {filteredStudents.length} of {students.length}
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <div className="text-gray-600">Loading students...</div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex items-center justify-center p-8">
              <div className="text-gray-600">
                {students.length === 0 ? 'No students found' : 'No matching students'}
              </div>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Admission No</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Student Name</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Class</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Div</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Mobile No</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Iqama No</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Father Name</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student, index) => (
                  <tr
                    key={index}
                    onDoubleClick={() => handleStudentDoubleClick(student)}
                    className="border-b border-gray-100 hover:bg-blue-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-2 font-semibold text-green-700">{student.Admno}</td>
                    <td className="px-4 py-2 text-gray-800">
                      {student.FirstName} {student.LastName}
                    </td>
                    <td className="px-4 py-2 text-gray-700">{student.ClassName || '-'}</td>
                    <td className="px-4 py-2 text-gray-700">{student.Division || '-'}</td>
                    <td className="px-4 py-2 text-gray-700">{student.Mobile || '-'}</td>
                    <td className="px-4 py-2 text-gray-700">{student.IqamaNo || '-'}</td>
                    <td className="px-4 py-2 text-gray-700">{student.FatherName || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 text-xs text-gray-600">
          Double-click on a student to select
        </div>
      </div>
    </div>
  )
}

export default StudentSelectionModal
