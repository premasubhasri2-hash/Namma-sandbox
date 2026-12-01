import { Route, Routes } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import ProtectedRoute from '@/auth/ProtectedRoute'
import SignInPage from '@/pages/SignInPage'
import HomePage from '@/pages/HomePage'

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<SignInPage mode="login" />} />
        <Route path="/register" element={<SignInPage mode="register" />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  )
}
