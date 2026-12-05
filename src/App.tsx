import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import MetricPage from './pages/MetricPage'
import Pcod from './pages/Pcod'
import Medications from './pages/Medications'
import Report from './pages/Report'
import Settings from './pages/Settings'
import Coach from './pages/Coach'
import Login from './pages/Login'
import { getTokens } from './lib/auth'
import { cloudSyncEnabled } from './lib/awsConfig'
import { pullFromCloud } from './lib/sync'

const SKIP_KEY = 'health-app:auth-skip'

function App() {
  const [ready, setReady] = useState(!cloudSyncEnabled)
  const [signedIn, setSignedIn] = useState(() => !cloudSyncEnabled || localStorage.getItem(SKIP_KEY) === 'true')

  useEffect(() => {
    if (!cloudSyncEnabled) return
    if (localStorage.getItem(SKIP_KEY) === 'true') {
      setReady(true)
      return
    }
    if (getTokens()) {
      setSignedIn(true)
      pullFromCloud().finally(() => setReady(true))
    } else {
      setReady(true)
    }
  }, [])

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D1B2A] text-sm text-slate-400">
        Loading your data…
      </div>
    )
  }

  if (cloudSyncEnabled && !signedIn) {
    return (
      <Login
        onSignedIn={() => setSignedIn(true)}
        onSkip={() => {
          localStorage.setItem(SKIP_KEY, 'true')
          setSignedIn(true)
        }}
      />
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="metric/:metricId" element={<MetricPage />} />
        <Route path="pcod" element={<Pcod />} />
        <Route path="medications" element={<Medications />} />
        <Route path="coach" element={<Coach />} />
        <Route path="report" element={<Report />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}

export default App
