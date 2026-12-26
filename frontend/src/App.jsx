import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, Link, useLocation } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { AuthProvider, ToastProvider, useAuth } from './app-state';
import { SiteShell, Loading } from './components';

const lazyNamed = (loader, name) => lazy(() => loader().then(module => ({ default: module[name] })));
const publicModule = () => import('./public-pages.jsx');
const dashboardModule = () => import('./dashboard-pages.jsx');
const AuthPage = lazyNamed(publicModule, 'AuthPage');
const AuthPreviewPage = lazyNamed(publicModule, 'AuthPreviewPage');
const CategoriesPage = lazyNamed(publicModule, 'CategoriesPage');
const CompaniesPage = lazyNamed(publicModule, 'CompaniesPage');
const CompanyDetailPage = lazyNamed(publicModule, 'CompanyDetailPage');
const HomePage = lazyNamed(publicModule, 'HomePage');
const InfoPage = lazyNamed(publicModule, 'InfoPage');
const JobDetailPage = lazyNamed(publicModule, 'JobDetailPage');
const JobsPage = lazyNamed(publicModule, 'JobsPage');
const AdminPage = lazyNamed(dashboardModule, 'AdminPage');
const AiToolsPage = lazyNamed(dashboardModule, 'AiToolsPage');
const ApplicationsPage = lazyNamed(dashboardModule, 'ApplicationsPage');
const CandidateOverview = lazyNamed(dashboardModule, 'CandidateOverview');
const DashboardLayout = lazyNamed(dashboardModule, 'DashboardLayout');
const EditProfilePage = lazyNamed(dashboardModule, 'EditProfilePage');
const NotificationsPage = lazyNamed(dashboardModule, 'NotificationsPage');
const PostJobPage = lazyNamed(dashboardModule, 'PostJobPage');
const ProfilePage = lazyNamed(dashboardModule, 'ProfilePage');
const RecruiterCandidatesPage = lazyNamed(dashboardModule, 'RecruiterCandidatesPage');
const RecruiterCompanyPage = lazyNamed(dashboardModule, 'RecruiterCompanyPage');
const RecruiterJobsPage = lazyNamed(dashboardModule, 'RecruiterJobsPage');
const RecruiterOverview = lazyNamed(dashboardModule, 'RecruiterOverview');
const ResumesPage = lazyNamed(dashboardModule, 'ResumesPage');
const SavedJobsPage = lazyNamed(dashboardModule, 'SavedJobsPage');
const SettingsPage = lazyNamed(dashboardModule, 'SettingsPage');

function Protected({ roles, children }) {
  const { user, ready, firebaseReady, demoMode } = useAuth(); const location = useLocation();
  if (!firebaseReady && !demoMode) return <FirebaseSetup />;
  if (!ready) return <div className="route-loading"><Loading label="Opening your workspace…" /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user.suspendedAt && user.role !== 'ADMIN') return <div className="route-loading"><div className="suspension-card"><ShieldCheck size={26} /><h2>Account temporarily unavailable</h2><p>Please contact TechNexa support if you need help accessing your account.</p></div></div>;
  if (roles && !roles.includes(user.role)) return <Navigate to={user.role === 'ADMIN' ? '/dashboard/admin' : user.role === 'RECRUITER' ? '/dashboard/recruiter' : '/dashboard'} replace />;
  return children || <Outlet />;
}
function FirebaseSetup() {
  return <div className="firebase-setup-page"><div className="setup-mark"><span className="brand-symbol"><span /><span /><span /></span></div><div className="eyebrow">One small setup step</div><h1>Connect your Firebase project.</h1><p>TechNexa uses Firebase Authentication and Cloud Firestore for accounts, jobs, and applications. Add your web app config to start using the live workspace.</p><div className="setup-instructions"><b>In <code>frontend/.env.local</code></b><pre>{`VITE_FIREBASE_API_KEY=…\nVITE_FIREBASE_AUTH_DOMAIN=…\nVITE_FIREBASE_PROJECT_ID=…\nVITE_FIREBASE_APP_ID=…`}</pre></div><Link to="/" className="text-link">Back to the site <ArrowRight size={15} /></Link></div>;
}
function AppRoutes() {
  return <SiteShell><Suspense fallback={<div className="route-loading"><Loading /></div>}><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/jobs" element={<JobsPage />} />
    <Route path="/jobs/:id" element={<JobDetailPage />} />
    <Route path="/categories" element={<CategoriesPage />} />
    <Route path="/companies" element={<CompaniesPage />} />
    <Route path="/companies/:slug" element={<CompanyDetailPage />} />
    <Route path="/login" element={import.meta.env.VITE_DEMO_MODE === 'true' ? <AuthPreviewPage mode="login" /> : <AuthPage mode="login" />} />
    <Route path="/register" element={import.meta.env.VITE_DEMO_MODE === 'true' ? <AuthPreviewPage mode="register" /> : <AuthPage mode="register" />} />
    <Route path="/about" element={<InfoPage kind="about" />} />
    <Route path="/contact" element={<InfoPage kind="contact" />} />
    <Route path="/privacy" element={<InfoPage kind="privacy" />} />
    <Route path="/terms" element={<InfoPage kind="terms" />} />

    <Route element={<Protected roles={['CANDIDATE']} />}>
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<CandidateOverview />} />
        <Route path="/dashboard/profile" element={<ProfilePage />} />
        <Route path="/dashboard/profile/edit" element={<EditProfilePage />} />
        <Route path="/dashboard/resumes" element={<ResumesPage />} />
        <Route path="/dashboard/saved-jobs" element={<SavedJobsPage />} />
        <Route path="/dashboard/applications" element={<ApplicationsPage />} />
        <Route path="/dashboard/notifications" element={<NotificationsPage />} />
        <Route path="/dashboard/ai-tools" element={<AiToolsPage />} />
        <Route path="/dashboard/settings" element={<SettingsPage />} />
      </Route>
    </Route>
    <Route element={<Protected roles={['RECRUITER']} />}>
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard/recruiter" element={<RecruiterOverview />} />
        <Route path="/dashboard/recruiter/jobs" element={<RecruiterJobsPage />} />
        <Route path="/dashboard/recruiter/post-job" element={<PostJobPage />} />
        <Route path="/dashboard/recruiter/candidates" element={<RecruiterCandidatesPage />} />
        <Route path="/dashboard/recruiter/company" element={<RecruiterCompanyPage />} />
        <Route path="/dashboard/recruiter/notifications" element={<NotificationsPage />} />
        <Route path="/dashboard/recruiter/settings" element={<SettingsPage />} />
      </Route>
    </Route>
    <Route element={<Protected roles={['ADMIN']} />}>
      <Route element={<DashboardLayout />}><Route path="/dashboard/admin" element={<AdminPage />} /></Route>
    </Route>
    <Route path="*" element={<div className="page-wrap container"><div className="not-found"><span className="eyebrow">404 · A different direction</span><h1>That page took a different path.</h1><p>Let’s find you somewhere good to go next.</p><Link to="/" className="button button-primary">Back to home <ArrowRight size={15} /></Link></div></div>} />
  </Routes></Suspense></SiteShell>;
}
export default function App() { return <AuthProvider><ToastProvider><AppRoutes /></ToastProvider></AuthProvider>; }
