export default function StoriesLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="h-9 w-52 rounded-lg bg-gray-200 mb-3" />
          <div className="h-4 w-72 rounded bg-gray-100" />
        </div>
        <div className="h-10 w-36 rounded-full bg-gray-200" />
      </div>

      {/* Filter bar */}
      <div className="flex gap-3 mb-8">
        {[80, 64, 72, 56].map((w, i) => (
          <div key={i} className="h-7 rounded-full bg-gray-100" style={{ width: w }} />
        ))}
      </div>

      {/* Story cards */}
      <div className="space-y-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-gray-100 bg-white p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="h-6 w-64 rounded-lg bg-gray-200" />
              <div className="h-4 w-20 rounded bg-gray-100" />
            </div>
            <div className="space-y-2 mb-4">
              <div className="h-4 w-full rounded bg-gray-100" />
              <div className="h-4 w-5/6 rounded bg-gray-100" />
              <div className="h-4 w-4/6 rounded bg-gray-100" />
            </div>
            <div className="flex gap-2">
              {[48, 56, 40].map((w, j) => (
                <div key={j} className="h-5 rounded-full bg-gray-100" style={{ width: w }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
