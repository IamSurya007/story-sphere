// One-time backfill for Phase 1 (authors + chapter publishing).
//
// Chapters now have a `publishedAt` column; only published chapters are shown
// to readers. Stories that were already PUBLIC before this change had every
// chapter visible, so mark those chapters as published to keep them readable.
// Private stories are left as drafts.
//
// Run once after `npm run db:push`:  node prisma/backfill-phase1.js
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  const chapters = await prisma.chapter.findMany({
    where: { publishedAt: null, story: { visibility: 'PUBLIC' } },
    select: { id: true, createdAt: true },
  })

  for (const chapter of chapters) {
    await prisma.chapter.update({
      where: { id: chapter.id },
      data: { publishedAt: chapter.createdAt },
    })
  }

  console.log(`Marked ${chapters.length} chapters of public stories as published.`)
}

main()
  .catch((e) => {
    console.error('Backfill failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
