export default function WriteLoading() {
  return (
    <div className="min-h-screen bg-white animate-pulse">
      {/* Sticky top bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-100 bg-white px-8 py-3">
        <div className="h-4 w-12 rounded bg-gray-200" />
        <div className="flex items-center gap-3">
          <div className="h-8 w-32 rounded-full bg-gray-100" />
          <div className="h-8 w-24 rounded-full bg-violet-100" />
        </div>
      </div>

      {/* Document area */}
      <div className="mx-auto max-w-3xl px-4 pt-10">
        {/* Title */}
        <div className="h-14 w-2/3 rounded-xl bg-gray-200 mb-8" />

        {/* Editor card */}
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
          {/* Toolbar */}
          <div className="border-b border-gray-100 px-4 py-2 flex gap-3">
            {[36, 28, 28, 40, 32, 36].map((w, i) => (
              <div key={i} className="h-6 rounded-md bg-gray-100" style={{ width: w }} />
            ))}
          </div>
          {/* Content area */}
          <div className="px-16 py-8 space-y-4">
            <div className="h-5 w-full rounded bg-gray-100" />
            <div className="h-5 w-5/6 rounded bg-gray-100" />
            <div className="h-5 w-3/4 rounded bg-gray-100" />
          </div>
        </div>
      </div>
    </div>
  )
}
