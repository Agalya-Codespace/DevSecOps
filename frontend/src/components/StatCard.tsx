import clsx from 'clsx'

interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  color?: 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'default'
  icon?: React.ReactNode
}

const colorMap = {
  red:    'text-red-400 bg-red-900/20 border-red-800/40',
  yellow: 'text-yellow-400 bg-yellow-900/20 border-yellow-800/40',
  green:  'text-green-400 bg-green-900/20 border-green-800/40',
  blue:   'text-blue-400 bg-blue-900/20 border-blue-800/40',
  purple: 'text-purple-400 bg-purple-900/20 border-purple-800/40',
  default:'text-gray-100 bg-gray-800/50 border-gray-700/50',
}

export default function StatCard({ label, value, sub, color = 'default', icon }: StatCardProps) {
  return (
    <div className={clsx('border rounded-xl p-5', colorMap[color])}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider opacity-70">{label}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {sub && <p className="text-xs mt-1 opacity-60">{sub}</p>}
        </div>
        {icon && <div className="opacity-60">{icon}</div>}
      </div>
    </div>
  )
}
