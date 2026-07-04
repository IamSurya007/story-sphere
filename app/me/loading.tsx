export default function MyJournalLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="h-9 w-40 rounded-lg bg-gray-200 mb-3" />
          <div className="h-4 w-80 rounded bg-gray-100" />
        </div>
        <div className="h-10 w-40 rounded-full bg-violet-100" />
      </div>

      {/* Search bar */}
      <div className="h-10 w-full rounded-xl bg-gray-100 mb-4" />

      {/* Tag filters */}
      <div className="flex gap-2 mb-8">
        {[40, 64, 56, 48, 72].map((w, i) => (
          <div key={i} className="h-7 rounded-full bg-gray-100" style={{ width: w }} />
        ))}
      </div>

      {/* Story cards */}
      <div className="space-y-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-gray-100 bg-white p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="h-6 w-56 rounded-lg bg-gray-200" />
              <div className="h-4 w-24 rounded bg-gray-100" />
            </div>
            <div className="space-y-2 mb-4">
              <div className="h-4 w-full rounded bg-gray-100" />
              <div className="h-4 w-3/4 rounded bg-gray-100" />
            </div>
            <div className="flex gap-2">
              {[52, 44, 60].map((w, j) => (
                <div key={j} className="h-5 rounded-full bg-gray-100" style={{ width: w }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
