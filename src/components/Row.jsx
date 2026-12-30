export default function Row({ label, value, warn }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-[13px] text-slate-500 shrink-0">{label}</span>
      <span className={`text-sm font-semibold text-right ${warn ? 'text-red-600' : 'text-slate-800'}`}>{value}</span>
    </div>
  )
}
