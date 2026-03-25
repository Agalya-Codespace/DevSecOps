import clsx from 'clsx'

export default function RiskBadge({ level }: { level: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide',
        level === 'HIGH'   && 'bg-red-900/40 text-red-400 border border-red-700/50',
        level === 'MEDIUM' && 'bg-yellow-900/40 text-yellow-400 border border-yellow-700/50',
        level === 'LOW'    && 'bg-green-900/40 text-green-400 border border-green-700/50',
      )}
    >
      {level}
    </span>
  )
}
