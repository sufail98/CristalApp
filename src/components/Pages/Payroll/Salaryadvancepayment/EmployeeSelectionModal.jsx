import React, { useState, useEffect } from 'react'
import { FaTimes, FaSearch } from 'react-icons/fa'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'

const EmployeeSelectionModal = ({ isOpen, onClose, onSelectEmployee, branchId }) => {
  const [employees, setEmployees] = useState([])
  const [filteredEmployees, setFilteredEmployees] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (isOpen) fetchAllEmployees()
  }, [isOpen])

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredEmployees(employees)
    } else {    
      const term = searchTerm.toLowerCase()
      setFilteredEmployees(
        employees.filter(
          (e) =>
            (e.employeeCode && e.employeeCode.toLowerCase().includes(term)) ||
            (e.employeeName && e.employeeName.toLowerCase().includes(term)) ||
            (e.department   && e.department.toLowerCase().includes(term))   ||
            (e.designation  && e.designation.toLowerCase().includes(term))
        )
      )
    }
  }, [searchTerm, employees])

  const fetchAllEmployees = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.post('/employees', { branchId })
      const data = res.data?.data || res.data || []
      setEmployees(data)
      setFilteredEmployees(data)
    } catch (err) {
      console.error('Fetch employees failed:', err)
      showToast.error('Failed to load employees')
      setEmployees([])
      setFilteredEmployees([])
    } finally {
      setLoading(false)
    }
  }

  const handleDoubleClick = (employee) => {
    onSelectEmployee(employee)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">Select Employee</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <FaTimes size={20} />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <FaSearch className="text-gray-400" />
            <input
              type="text"
              placeholder="Search by code, name, department, designation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <span className="text-sm text-gray-500">
              {filteredEmployees.length} of {employees.length}
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <div className="text-gray-600">Loading employees...</div>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="flex items-center justify-center p-8">
              <div className="text-gray-600">
                {employees.length === 0 ? 'No employees found' : 'No matching employees'}
              </div>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Code</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Employee Name</th>
                  {/* <th className="px-4 py-2 text-left font-semibold text-gray-700">Department</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Designation</th> */}
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Mobile</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp, index) => (
                  <tr
                    key={emp.employeeId || emp.id || index}
                    onDoubleClick={() => handleDoubleClick(emp)}
                    className="border-b border-gray-100 hover:bg-blue-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-2 font-semibold text-green-700">{emp.employeeCode || emp.code || '-'}</td>
                    <td className="px-4 py-2 text-gray-800">{emp.employeeName || emp.name || '-'}</td>
                    {/* <td className="px-4 py-2 text-gray-700">{emp.department || '-'}</td>
                    <td className="px-4 py-2 text-gray-700">{emp.designation || '-'}</td> */}
                    <td className="px-4 py-2 text-gray-700">{emp.mobile || emp.mobileNo || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 text-xs text-gray-600">
          Double-click on an employee to select
        </div>
      </div>
    </div>
  )
}

export default EmployeeSelectionModal