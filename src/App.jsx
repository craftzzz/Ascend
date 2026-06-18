import { useState } from 'react'
import DailyPulse from './pages/DailyPulse'

const NAV_ITEMS = [
  { id: 'pulse', label: 'Daily Pulse', icon: '⚡', active: true },
  { id: 'fitness', label: 'Fitness & Body', icon: '🏋️', active: false },
  { id: 'nutrition', label: 'Nutrition', icon: '🥗', active: false },
  { id: 'habits', label: 'Habits & Growth', icon: '🌱', active: false },
  { id: 'projects', label: 'Projects', icon: '📁', active: false },
  { id: 'retro', label: 'Weekly Retro', icon: '📊', active: false },
  { id: 'accountability', label: 'Accountability', icon: '🤝', active: false },
  { id: 'settings', label: 'Settings', icon: '⚙️', active: false },
]

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('pulse')

  return (
    <div className="flex h-screen bg-[#0f0f0f]">

      {/* Sidebar */}
      <aside className="w-56 bg-[#1a1a1a] border-r border-[#2a2a2a] flex flex-col py-6 px-3 shrink-0">
        <div className="px-3 mb-8">
          <h1 className="text-lg font-semibold tracking-widest text-[#7F77DD] uppercase">
            Ascend
          </h1>
          <p className="text-xs text-[#888780] mt-1">your operating system</p>
        </div>

        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map(item => {
            const isActive = item.id === currentScreen
            const isLocked = !item.active && item.id !== 'pulse'

            return (
              <button
                key={item.id}
                onClick={() => item.active && setCurrentScreen(item.id)}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left transition-all
                  ${isActive
                    ? 'bg-[#7F77DD]/20 text-[#7F77DD] font-medium'
                    : isLocked
                    ? 'text-[#444441] cursor-not-allowed'
                    : 'text-[#888780] hover:bg-[#2a2a2a] hover:text-[#e8e8e8]'
                  }
                `}
              >
                <span className={isLocked ? 'opacity-30' : ''}>{item.icon}</span>
                <span>{item.label}</span>
                {isLocked && (
                  <span className="ml-auto text-[10px] text-[#444441]">locked</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="mt-auto px-3">
          <div className="border-t border-[#2a2a2a] pt-4">
            <p className="text-[11px] text-[#444441] uppercase tracking-wider">Phase 1</p>
            <p className="text-xs text-[#888780] mt-1">Daily Pulse only</p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {currentScreen === 'pulse' && <DailyPulse />}
      </main>

    </div>
  )
}