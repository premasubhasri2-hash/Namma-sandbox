import { Route, Routes } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import ProtectedRoute from '@/auth/ProtectedRoute'
import AppShell from '@/components/AppShell'
import SignInPage from '@/pages/SignInPage'
import TwinPage from '@/pages/TwinPage'

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<SignInPage mode="login" />} />
        <Route path="/register" element={<SignInPage mode="register" />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/" element={<TwinPage />} />
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </>
  )
}
