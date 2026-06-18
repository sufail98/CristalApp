import { useNavigate } from 'react-router-dom'

export default function UnderUpdation() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-center px-4">

      {/* Animated gear icon */}
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-full bg-blue-50 flex items-center justify-center">
          <svg
            className="w-12 h-12 text-blue-500 animate-spin"
            style={{ animationDuration: '4s' }}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </div>

        {/* Pulsing ring */}
        <div
          className="absolute inset-0 rounded-full border-2 border-blue-300 animate-ping"
          style={{ animationDuration: '2s' }}
        />
      </div>

      {/* Dotted progress bar */}
      <div className="flex items-center gap-2 mb-6">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s`, animationDuration: '1s' }}
          />
        ))}
      </div>

      <h1 className="text-2xl font-bold text-slate-800">Page Under Updation</h1>

      <p className="mt-3 text-slate-500 max-w-sm leading-relaxed">
        We're working on something better here. This page is currently being updated and will be available shortly.
      </p>

      <div className="mt-5 flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
        <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse flex-shrink-0" />
        <span className="text-sm text-blue-600 font-medium">Update in progress</span>
      </div>

      <div
        onClick={() => navigate(-1)}
        className="mt-8 inline-block bg-primary px-6 py-2 text-white hover:bg-primary transition cursor-pointer rounded"
      >
        Back
      </div>
    </div>
  )
}