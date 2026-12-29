import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { StoreProvider } from './context/StoreContext'
import { CustomerAuthProvider } from './context/CustomerAuthContext'
import MainLayout from './layouts/MainLayout'
import CustomerDashboardLayout from './layouts/CustomerDashboardLayout'
import ProtectedCustomerRoute from './components/customer/ProtectedCustomerRoute'
import Home from './pages/Home'
import About from './pages/About'
import Gallery from './pages/Gallery'
import Nutrition from './pages/Nutrition'
import Contact from './pages/Contact'
import Booking from './pages/Booking'
import AdminPage from './pages/admin/AdminPage'
import CustomerAuthPage from './pages/customer/CustomerAuthPage'
import CustomerProfilePage from './pages/customer/CustomerProfilePage'
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage'
import CustomerSupportPage from './pages/customer/CustomerSupportPage'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <CustomerAuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/admin" element={<AdminPage />} />

              {/* Unified Customer Auth & Protected Dashboard */}
              <Route path="/customer/login" element={<CustomerAuthPage />} />
              <Route
                path="/customer"
                element={
                  <ProtectedCustomerRoute>
                    <CustomerDashboardLayout />
                  </ProtectedCustomerRoute>
                }
              >
                <Route index element={<Navigate to="/customer/orders" replace />} />
                <Route path="profile" element={<CustomerProfilePage />} />
                <Route path="orders" element={<CustomerOrdersPage />} />
                <Route path="support" element={<CustomerSupportPage />} />
                <Route path="*" element={<Navigate to="/customer/orders" replace />} />
              </Route>

              {/* Preserved Public Storefront */}
              <Route element={<MainLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/nutrition" element={<Nutrition />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/booking" element={<Booking />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CustomerAuthProvider>
      </StoreProvider>
    </MotionConfig>
  )
}
