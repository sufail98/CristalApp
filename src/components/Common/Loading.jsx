import React from 'react'
import Box from '@mui/material/Box'
import LinearProgress from '@mui/material/LinearProgress'

const Loading = ({
  height = '4px',
  fullScreen = false,
  message = '',
}) => {
  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white">
        <Box sx={{ width: '50%' }}>
          <LinearProgress />
        </Box>
        {message && (
          <p className="mt-4 text-sm text-gray-600">{message}</p>
        )}
      </div>
    )
  }

  return (
    <Box sx={{ width: '100%' }}>
      <LinearProgress sx={{ height }} />
      {message && (
        <p className="mt-2 text-sm text-gray-500 text-center">
          {message}
        </p>
      )}
    </Box>
  )
}

export default Loading
