import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import ElderPage from '@/pages/ElderPage'
import HelperPage from '@/pages/HelperPage'
import InvitePage from '@/pages/InvitePage'

// data router: 대화 중 뒤로가기 경고(useBlocker)에 필요
const router = createBrowserRouter([
  { path: '/', element: <InvitePage /> },
  { path: '/elder', element: <ElderPage /> },
  { path: '/helper', element: <HelperPage /> },
  { path: '/helper/:caseId', element: <HelperPage /> },
  { path: '*', element: <InvitePage /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
