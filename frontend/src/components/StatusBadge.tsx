import clsx from 'clsx'

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold',
        status === 'BLOCKED' && 'bg-red-900/40 text-red-400',
        status === 'ALLOWED' && 'bg-green-900/40 text-green-400',
        status === 'RUNNING' && 'bg-blue-900/40 text-blue-400',
        status === 'PENDING' && 'bg-gray-700 text-gray-400',
        status === 'FAILED'  && 'bg-orange-900/40 text-orange-400',
      )}
    >
      {status}
    </span>
  )
}
