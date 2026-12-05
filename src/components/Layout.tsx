import { NavLink, Outlet } from 'react-router-dom'
import { METRICS } from '../lib/metrics'
import ThemeToggle from './ThemeToggle'

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-indigo-600 text-white'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`

export default function Layout() {
  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-slate-200 bg-white p-4 print:hidden dark:border-slate-800 dark:bg-slate-900 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="mb-6 flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌸</span>
            <span className="text-lg font-semibold text-slate-900 dark:text-slate-50">Cyclewise</span>
          </div>
          <ThemeToggle />
        </div>
        <nav className="flex flex-col gap-1">
          <NavLink to="/" end className={navItemClass}>
            <span className="text-lg">📊</span> Dashboard
          </NavLink>
          <NavLink to="/pcod" className={navItemClass}>
            <span className="text-lg">🌸</span> Cycle &amp; PCOS
          </NavLink>
          <NavLink to="/coach" className={navItemClass}>
            <span className="text-lg">✨</span> Cyclewise Coach
          </NavLink>
          {METRICS.map((m) => (
            <NavLink key={m.id} to={`/metric/${m.id}`} className={navItemClass}>
              <span className="text-lg">{m.icon}</span> {m.name}
            </NavLink>
          ))}
          <NavLink to="/medications" className={navItemClass}>
            <span className="text-lg">💊</span> Medications
          </NavLink>
          <NavLink to="/report" className={navItemClass}>
            <span className="text-lg">📋</span> Doctor Report
          </NavLink>
          <div className="my-2 border-t border-slate-200 dark:border-slate-800" />
          <NavLink to="/settings" className={navItemClass}>
            <span className="text-lg">⚙️</span> Settings
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 p-4 lg:p-8 print:p-0">
        <Outlet />
      </main>
    </div>
  )
}
