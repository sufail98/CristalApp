// // components/common/NoAccess.jsx
// import React from 'react'
// import { ShieldX, ArrowLeft, Home } from 'lucide-react'
// import { useNavigate } from 'react-router-dom'

// const NoAccess = ({ message, windowName }) => {
//   const navigate = useNavigate()

//   return (
//     <div className="flex items-center justify-center min-h-[60vh] p-6">
//       <div className="text-center max-w-md">
//         {/* Icon */}
//         <div className="flex justify-center mb-6">
//           <div className="relative">
//             <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center">
//               <ShieldX size={48} className="text-red-400" strokeWidth={1.5} />
//             </div>
//             <div className="absolute -top-1 -right-1 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center shadow-lg">
//               <span className="text-white text-lg font-bold">!</span>
//             </div>
//           </div>
//         </div>

//         {/* Title */}
//         <h2 className="text-xl font-bold text-gray-800 mb-2">
//           Access Denied
//         </h2>

//         {/* Message */}
//         <p className="text-sm text-gray-500 mb-1">
//           {message || "You don't have permission to access this page."}
//         </p>

//         {/* Window name badge */}
//         {windowName && (
//           <span className="inline-block mt-2 mb-6 px-3 py-1 bg-red-50 text-red-600 text-xs font-semibold rounded-full border border-red-100">
//             {windowName}
//           </span>
//         )}

//         {/* Action Buttons */}
//         <div className="flex items-center justify-center gap-3 mt-6">
//           <button
//             onClick={() => navigate(-1)}
//             className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer"
//           >
//             <ArrowLeft size={16} />
//             Go Back
//           </button>
//           <button
//             onClick={() => navigate('/')}
//             className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue bg-primary-dark rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
//           >
//             <Home size={16} />
//             Home
//           </button>
//         </div>
//       </div>
//     </div>
//   )
// }

// export default NoAccess
import React from 'react'

const NoAccess = () => {
  return (
    <div></div>
  )
}

export default NoAccess