import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { SiteLayout } from './components/SiteLayout'
import { Spinner } from './components/ui'
import Apply from './pages/Apply'
import CheckIn from './pages/CheckIn'
import Contact from './pages/Contact'
import DeansList from './pages/DeansList'
import EventDetail from './pages/EventDetail'
import Events from './pages/Events'
import Home from './pages/Home'
import Login from './pages/Login'
import Members from './pages/Members'
import NotFound from './pages/NotFound'
import Resources from './pages/Resources'
import SignUp from './pages/SignUp'
import StudentGuide from './pages/StudentGuide'
import ThreadDetail from './pages/ThreadDetail'
import { RequireCouncil } from './pages/portal/RequireCouncil'

const PortalLayout = lazy(() => import('./pages/portal/PortalLayout'))
const Dashboard = lazy(() => import('./pages/portal/Dashboard'))
const Applications = lazy(() => import('./pages/portal/Applications'))
const DeansListAdmin = lazy(() => import('./pages/portal/DeansListAdmin'))
const StudentSearch = lazy(() => import('./pages/portal/StudentSearch'))
const MergedList = lazy(() => import('./pages/portal/MergedList'))
const ManageMembers = lazy(() => import('./pages/portal/ManageMembers'))
const EventsAdmin = lazy(() => import('./pages/portal/EventsAdmin'))
const EventAdmin = lazy(() => import('./pages/portal/EventAdmin'))
const ContactSettings = lazy(() => import('./pages/portal/ContactSettings'))

const suspend = (node: ReactNode) => (
  <Suspense
    fallback={
      <div className="flex justify-center py-24 text-council">
        <Spinner className="size-6" />
      </div>
    }
  >
    {node}
  </Suspense>
)

export const router = createBrowserRouter(
  [
    {
      element: <SiteLayout />,
      children: [
        { path: '/', element: <Home /> },
        { path: '/members', element: <Members /> },
        { path: '/deans-list', element: <DeansList /> },
        { path: '/events', element: <Events /> },
        { path: '/events/:id', element: <EventDetail /> },
        { path: '/check-in/:token', element: <CheckIn /> },
        { path: '/apply', element: <Apply /> },
        { path: '/contact', element: <Contact /> },
        { path: '/contact/:id', element: <ThreadDetail /> },
        { path: '/resources', element: <Resources /> },
        { path: '/resources/student-guide', element: <StudentGuide /> },
        { path: '/login', element: <Login /> },
        { path: '/signup', element: <SignUp /> },
        {
          path: '/portal',
          element: <RequireCouncil>{suspend(<PortalLayout />)}</RequireCouncil>,
          children: [
            { index: true, element: suspend(<Dashboard />) },
            { path: 'applications', element: suspend(<Applications />) },
            { path: 'deans-list', element: suspend(<DeansListAdmin />) },
            { path: 'student-search', element: suspend(<StudentSearch />) },
            { path: 'merged-list', element: suspend(<MergedList />) },
            { path: 'members', element: suspend(<ManageMembers />) },
            { path: 'events', element: suspend(<EventsAdmin />) },
            { path: 'events/:id', element: suspend(<EventAdmin />) },
            { path: 'contact', element: suspend(<ContactSettings />) },
          ],
        },
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
)
