import React from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { MotionConfig, AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import { OfflineIndicator } from './components/PWAInstallButton.jsx'
import { SeoHead } from './components/SeoHead.jsx'
import { PageTransition } from './components/MotionPrimitives.jsx'
import { PredictiveSubNav } from './components/PredictiveSubNav.jsx'
import { SentinelChatbot } from './components/SentinelChatbot.jsx'
import { isPredictiveSubdomainHost } from './lib/predictivePortal.js'
import { useAuth } from './lib/AuthContext.jsx'
import {
  RequireAuth,
  RequireAdmin,
} from './components/RouteGuards.jsx'

import Landing from './pages/Landing.jsx'
import AboutUs from './pages/AboutUs.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import StaffSignup from './pages/StaffSignup.jsx'
import AiDoctor from './pages/AiDoctor.jsx'
import HealthServices from './pages/HealthServices.jsx'
import PatientProfile from './pages/PatientProfile.jsx'
import Hospitals from './pages/Hospitals.jsx'
import NaturalRemedies from './pages/NaturalRemedies.jsx'
import MediaResources from './pages/MediaResources.jsx'
import PredictivePortal from './pages/PredictivePortal.jsx'
import Simulate from './pages/Simulate.jsx'
import SpatialMap from './pages/SpatialMap.jsx'
import History from './pages/History.jsx'
import RunDetail from './pages/RunDetail.jsx'
import Subscribe from './pages/Subscribe.jsx'
import MockPay from './pages/MockPay.jsx'
import Redeem from './pages/Redeem.jsx'
import Support from './pages/Support.jsx'
import SupportThread from './pages/SupportThread.jsx'
import AdminConsole from './pages/AdminConsole.jsx'
import TermsOfService from './pages/TermsOfService.jsx'
import NotFound from './pages/NotFound.jsx'

function InstitutionalFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="bg-[var(--surface)] border-t border-[var(--border)] text-[var(--text-subtle)] text-xs mt-auto">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <span>© {year} Sentinel Institutional · Admin-Protected SEIRD Epidemiology Portal</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/terms" className="hover:text-[var(--text)] transition-colors">
            Terms of Service
          </Link>
          <Link to="/?portal=main" className="hover:text-[var(--text)] transition-colors">
            Return to Standard Portal
          </Link>
          <Link
            to="/profile?tab=account#opt-out-section"
            className="text-[var(--danger)] hover:underline font-medium transition-colors"
          >
            Opt out &amp; delete account
          </Link>
        </div>
      </div>
    </footer>
  )
}

function isInstitutionalPath(pathname) {
  return (
    pathname === '/institutional' ||
    pathname.startsWith('/institutional/') ||
    pathname === '/predict' ||
    pathname.startsWith('/predict/') ||
    pathname === '/simulate' ||
    pathname === '/map' ||
    pathname === '/history' ||
    pathname.startsWith('/history/')
  )
}

export default function App() {
  const location = useLocation()
  const { isAdmin } = useAuth()
  const onPredictiveSubdomain =
    isPredictiveSubdomainHost() && !location.search.includes('portal=main')
  const isInstitutionalRoute =
    onPredictiveSubdomain || isInstitutionalPath(location.pathname)
  const showInstitutionalChrome = isInstitutionalRoute && isAdmin

  return (
    <MotionConfig reducedMotion="user">
      <SeoHead />
      <div className="min-h-[100dvh] flex flex-col bg-[var(--bg)] text-[var(--text)] overflow-x-clip">
        {showInstitutionalChrome ? <PredictiveSubNav /> : <Navbar />}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <PageTransition key={location.pathname}>
              <Routes location={location}>
                <Route
                  path="/"
                  element={
                    onPredictiveSubdomain ? (
                      <RequireAdmin>
                        <PredictivePortal />
                      </RequireAdmin>
                    ) : (
                      <Landing />
                    )
                  }
                />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/login" element={<Login />} />
                <Route path="/login/individual" element={<Login />} />
                <Route path="/login/staff" element={<Login />} />
                <Route path="/login/institution" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/signup/staff" element={<StaffSignup />} />
                <Route path="/register/staff" element={<StaffSignup />} />

                {/* Standard User E-Health Portal */}
                <Route path="/doctor" element={<AiDoctor />} />
                <Route path="/services" element={<HealthServices />} />
                <Route path="/profile" element={<RequireAuth><PatientProfile /></RequireAuth>} />
                <Route path="/hospitals" element={<Hospitals />} />
                <Route path="/remedies" element={<NaturalRemedies />} />
                <Route path="/media" element={<MediaResources />} />

                {/* Protected Institutional SEIRD Dashboard (Admin-Level Authentication Required) */}
                <Route
                  path="/institutional"
                  element={
                    <RequireAdmin>
                      <PredictivePortal />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="/institutional/simulate"
                  element={
                    <RequireAdmin>
                      <Simulate />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="/institutional/map"
                  element={
                    <RequireAdmin>
                      <SpatialMap />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="/institutional/history"
                  element={
                    <RequireAdmin>
                      <History />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="/institutional/history/:id"
                  element={
                    <RequireAdmin>
                      <RunDetail />
                    </RequireAdmin>
                  }
                />

                {/* Institutional path aliases (Also strictly Admin-protected) */}
                <Route path="/predict" element={<RequireAdmin><PredictivePortal /></RequireAdmin>} />
                <Route path="/predict/simulate" element={<RequireAdmin><Simulate /></RequireAdmin>} />
                <Route path="/predict/map" element={<RequireAdmin><SpatialMap /></RequireAdmin>} />
                <Route path="/predict/history" element={<RequireAdmin><History /></RequireAdmin>} />
                <Route path="/predict/history/:id" element={<RequireAdmin><RunDetail /></RequireAdmin>} />
                <Route path="/simulate" element={<RequireAdmin><Simulate /></RequireAdmin>} />
                <Route path="/map" element={<RequireAdmin><SpatialMap /></RequireAdmin>} />
                <Route path="/history" element={<RequireAdmin><History /></RequireAdmin>} />
                <Route path="/history/:id" element={<RequireAdmin><RunDetail /></RequireAdmin>} />

                {/* Account, Billing & Support */}
                <Route path="/subscribe" element={<RequireAuth><Subscribe /></RequireAuth>} />
                <Route path="/subscribe/pay" element={<RequireAuth><MockPay /></RequireAuth>} />
                <Route path="/redeem" element={<RequireAuth><Redeem /></RequireAuth>} />
                <Route path="/support" element={<RequireAuth><Support /></RequireAuth>} />
                <Route path="/support/:id" element={<RequireAuth><SupportThread /></RequireAuth>} />

                <Route path="/admin" element={<RequireAdmin><AdminConsole /></RequireAdmin>} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </PageTransition>
          </AnimatePresence>
        </main>
        {showInstitutionalChrome ? <InstitutionalFooter /> : <Footer />}
        <SentinelChatbot isInstitutionalScope={showInstitutionalChrome} />
        <OfflineIndicator />
      </div>
    </MotionConfig>
  )
}
