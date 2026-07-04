export default function StoryDetailLoading() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 animate-pulse">
      <article className="rounded-2xl border border-gray-100 bg-white p-8 md:p-12">
        {/* Tags + date */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <div className="h-6 w-16 rounded-full bg-gray-100" />
            <div className="h-6 w-20 rounded-full bg-gray-100" />
          </div>
          <div className="h-4 w-24 rounded bg-gray-100" />
        </div>

        {/* Title */}
        <div className="h-10 w-3/4 rounded-xl bg-gray-200 mb-8" />

        {/* Content lines */}
        <div className="space-y-3">
          <div className="h-5 w-full rounded bg-gray-100" />
          <div className="h-5 w-full rounded bg-gray-100" />
          <div className="h-5 w-5/6 rounded bg-gray-100" />
          <div className="h-5 w-full rounded bg-gray-100" />
          <div className="h-5 w-4/5 rounded bg-gray-100" />
        </div>

        {/* Blockquote block */}
        <div className="my-8 border-l-4 border-violet-200 bg-violet-50/40 rounded-r-xl p-5">
          <div className="space-y-2">
            <div className="h-5 w-full rounded bg-violet-100" />
            <div className="h-5 w-3/4 rounded bg-violet-100" />
          </div>
        </div>

        {/* More content */}
        <div className="space-y-3">
          <div className="h-5 w-full rounded bg-gray-100" />
          <div className="h-5 w-5/6 rounded bg-gray-100" />
          <div className="h-5 w-2/3 rounded bg-gray-100" />
        </div>

        {/* Footer */}
        <div className="mt-8 border-t border-gray-100 pt-6 flex justify-between">
          <div className="h-4 w-24 rounded bg-gray-100" />
          <div className="h-4 w-16 rounded bg-gray-100" />
        </div>
      </article>
    </div>
  )
}
