import { Link, useNavigate } from 'react-router-dom'

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-center px-4">
      <h1 className="text-7xl font-bold text-gray-800">404</h1>

      <p className="mt-4 text-xl text-gray-600">
        Oops! Page not found
      </p>

      <p className="mt-2 text-gray-500">
        The page you are looking for doesn’t exist.
      </p>

      <div
        onClick={() => navigate(-1)}
        className="mt-6 inline-block bg-primary px-6 py-2 text-white hover:bg-primary transition cursor-pointer"
      >
       Back
      </div>
    </div>
  )
}
