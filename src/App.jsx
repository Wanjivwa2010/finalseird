import React, { Suspense, lazy } from 'react'
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { MotionConfig, AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import { OfflineIndicator } from './components/PWAInstallButton.jsx'
import { SeoHead } from './components/SeoHead.jsx'
import { PageTransition } from './components/MotionPrimitives.jsx'
import { PredictiveSubNav } from './components/PredictiveSubNav.jsx'
import { SentinelChatbot } from './components/SentinelChatbot.jsx'
import { EmailVerificationModal } from './components/EmailVerificationModal.jsx'
import { PageLoader } from './components/PageLoader.jsx'
import { ErrorBoundary } from './components/ErrorBoundary.jsx'
import { isPredictiveSubdomainHost } from './lib/predictivePortal.js'
import { useAuth } from './lib/AuthContext.jsx'
import {
  RequireAuth,
  RequireAdmin,
  RequirePredictiveRole,
} from './components/RouteGuards.jsx'

import Landing from './pages/Landing.jsx'

const AboutUs = lazy(() => import('./pages/AboutUs.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Signup = lazy(() => import('./pages/Signup.jsx'))
const StaffSignup = lazy(() => import('./pages/StaffSignup.jsx'))
const AiDoctor = lazy(() => import('./pages/AiDoctor.jsx'))
const HealthServices = lazy(() => import('./pages/HealthServices.jsx'))
const PatientProfile = lazy(() => import('./pages/PatientProfile.jsx'))
const VisitCardViewer = lazy(() => import('./pages/VisitCardViewer.jsx'))
const Hospitals = lazy(() => import('./pages/Hospitals.jsx'))
const NaturalRemedies = lazy(() => import('./pages/NaturalRemedies.jsx'))
const MediaResources = lazy(() => import('./pages/MediaResources.jsx'))
const HealthBulletins = lazy(() => import('./pages/HealthBulletins.jsx'))
const PredictivePortal = lazy(() => import('./pages/PredictivePortal.jsx'))
const InstitutionalBulletins = lazy(() => import('./pages/InstitutionalBulletins.jsx'))
const Simulate = lazy(() => import('./pages/Simulate.jsx'))
const SpatialMap = lazy(() => import('./pages/SpatialMap.jsx'))
const History = lazy(() => import('./pages/History.jsx'))
const RunDetail = lazy(() => import('./pages/RunDetail.jsx'))
const Subscribe = lazy(() => import('./pages/Subscribe.jsx'))
const MockPay = lazy(() => import('./pages/MockPay.jsx'))
const Redeem = lazy(() => import('./pages/Redeem.jsx'))
const Support = lazy(() => import('./pages/Support.jsx'))
const SupportThread = lazy(() => import('./pages/SupportThread.jsx'))
const AdminConsole = lazy(() => import('./pages/AdminConsole.jsx'))
const TermsOfService = lazy(() => import('./pages/TermsOfService.jsx'))
const PilotRequest = lazy(() => import('./pages/PilotRequest.jsx'))
const Institutions = lazy(() => import('./pages/Institutions.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

function InstitutionalFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="bg-[var(--surface)] border-t border-[var(--border)] text-[var(--text-subtle)] text-xs mt-auto">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <span>© {year} Sentinel Institutional · Admin-Protected Adaptive Outbreak Forecasting Portal</span>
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
  const navigate = useNavigate()
  const { user, profile, canAccessPredictor, requiresEmailVerification } = useAuth()
  const onPredictiveSubdomain =
    isPredictiveSubdomainHost() && !location.search.includes('portal=main')
  const isInstitutionalRoute =
    onPredictiveSubdomain || isInstitutionalPath(location.pathname)
  const showInstitutionalChrome = isInstitutionalRoute && canAccessPredictor
  const isDoctorRoute = location.pathname === '/doctor' && !requiresEmailVerification

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <SeoHead />
      <div
        className={`${
          isDoctorRoute ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
        } flex flex-col bg-[var(--bg)] text-[var(--text)] overflow-x-clip`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#1F3D2B] focus:text-[#EDE6DB] focus:text-xs focus:font-medium focus:tracking-wider focus:uppercase focus:outline focus:outline-2 focus:outline-[#C9A227]"
        >
          Skip to main content
        </a>
        {showInstitutionalChrome ? <PredictiveSubNav /> : <Navbar />}
        {requiresEmailVerification ? (
          <main id="main-content" className="flex-1">
            <EmailVerificationModal
              open
              email={user?.email || ''}
              autoSend={false}
              allowDeletePending={profile?.status === 'pending_verification'}
              onVerified={() => {
                if (
                  location.pathname.startsWith('/login') ||
                  location.pathname.startsWith('/signup') ||
                  location.pathname.startsWith('/register')
                ) {
                  navigate(profile?.is_admin ? '/institutional' : '/doctor', { replace: true })
                }
              }}
              onCancel={() => {
                navigate('/login', { replace: true })
              }}
            />
          </main>
        ) : (
        <main id="main-content" className={isDoctorRoute ? 'flex-1 min-h-0 flex flex-col' : 'flex-1'}>
          <AnimatePresence mode="wait">
            <PageTransition
              key={location.pathname}
              className={isDoctorRoute ? 'flex-1 min-h-0 flex flex-col' : ''}
            >
              <Suspense fallback={<PageLoader label="Loading page…" />}>
              <Routes location={location}>
                <Route
                  path="/"
                  element={
                    onPredictiveSubdomain ? (
                      <RequirePredictiveRole>
                        <PredictivePortal />
                      </RequirePredictiveRole>
                    ) : (
                      <Landing />
                    )
                  }
                />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/institutions" element={<Institutions />} />
                <Route path="/pilot" element={<PilotRequest />} />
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
                <Route path="/visit-card" element={<VisitCardViewer />} />
                <Route path="/hospitals" element={<Hospitals />} />
                <Route path="/remedies" element={<NaturalRemedies />} />
                <Route path="/media" element={<MediaResources />} />
                <Route path="/bulletins" element={<HealthBulletins />} />

                {/* Protected Institutional Outbreak Forecasting Dashboard (Admin & Verified Institutional Roles) */}
                <Route
                  path="/institutional"
                  element={
                    <RequirePredictiveRole>
                      <PredictivePortal />
                    </RequirePredictiveRole>
                  }
                />
                <Route
                  path="/institutional/simulate"
                  element={
                    <RequirePredictiveRole>
                      <Simulate />
                    </RequirePredictiveRole>
                  }
                />
                <Route
                  path="/institutional/map"
                  element={
                    <RequirePredictiveRole>
                      <SpatialMap />
                    </RequirePredictiveRole>
                  }
                />
                <Route
                  path="/institutional/history"
                  element={
                    <RequirePredictiveRole>
                      <History />
                    </RequirePredictiveRole>
                  }
                />
                <Route
                  path="/institutional/history/:id"
                  element={
                    <RequirePredictiveRole>
                      <RunDetail />
                    </RequirePredictiveRole>
                  }
                />
                <Route
                  path="/institutional/publish"
                  element={
                    <RequirePredictiveRole>
                      <InstitutionalBulletins />
                    </RequirePredictiveRole>
                  }
                />

                {/* Institutional path aliases */}
                <Route path="/predict" element={<RequirePredictiveRole><PredictivePortal /></RequirePredictiveRole>} />
                <Route path="/predict/simulate" element={<RequirePredictiveRole><Simulate /></RequirePredictiveRole>} />
                <Route path="/predict/map" element={<RequirePredictiveRole><SpatialMap /></RequirePredictiveRole>} />
                <Route path="/predict/history" element={<RequirePredictiveRole><History /></RequirePredictiveRole>} />
                <Route path="/predict/history/:id" element={<RequirePredictiveRole><RunDetail /></RequirePredictiveRole>} />
                <Route path="/simulate" element={<RequirePredictiveRole><Simulate /></RequirePredictiveRole>} />
                <Route path="/map" element={<RequirePredictiveRole><SpatialMap /></RequirePredictiveRole>} />
                <Route path="/history" element={<RequirePredictiveRole><History /></RequirePredictiveRole>} />
                <Route path="/history/:id" element={<RequirePredictiveRole><RunDetail /></RequirePredictiveRole>} />

                {/* Account, Billing & Support */}
                <Route path="/subscribe" element={<RequireAuth><Subscribe /></RequireAuth>} />
                <Route path="/subscribe/pay" element={<RequireAuth><MockPay /></RequireAuth>} />
                <Route path="/redeem" element={<RequireAuth><Redeem /></RequireAuth>} />
                <Route path="/support" element={<RequireAuth><Support /></RequireAuth>} />
                <Route path="/support/:id" element={<RequireAuth><SupportThread /></RequireAuth>} />

                <Route path="/admin" element={<RequireAdmin><AdminConsole /></RequireAdmin>} />

                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
            </PageTransition>
          </AnimatePresence>
        </main>
        )}
        {!isDoctorRoute && !requiresEmailVerification && (showInstitutionalChrome ? <InstitutionalFooter /> : <Footer />)}
        {!isDoctorRoute && !requiresEmailVerification && <SentinelChatbot isInstitutionalScope={showInstitutionalChrome} />}
        <OfflineIndicator />
      </div>
      </MotionConfig>
    </ErrorBoundary>
  )
}
