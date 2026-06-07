import type { KellySystem } from '../../db/types'
import './KellySelector.css'

interface KellySelectorProps {
  value: KellySystem
  onChange: (system: KellySystem) => void
}

const OPTIONS: { key: KellySystem; label: string; mult: string }[] = [
  { key: 'quarter', label: 'Quarter Kelly', mult: '¼' },
  { key: 'half',    label: 'Half Kelly',    mult: '½' },
  { key: 'full',    label: 'Full Kelly',    mult: '1x' },
]

export default function KellySelector({ value, onChange }: KellySelectorProps) {
  return (
    <div className="kelly-selector">
      <span className="kelly-label">Kelly System</span>
      <div className="kelly-options">
        {OPTIONS.map(opt => (
          <button
            key={opt.key}
            className={`kelly-btn ${value === opt.key ? 'active' : ''}`}
            onClick={() => onChange(opt.key)}
          >
            <span className="kelly-mult">{opt.mult}</span>
            <span className="kelly-name">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
