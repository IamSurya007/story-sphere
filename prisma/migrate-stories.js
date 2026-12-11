const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  console.log('🚀 Starting one-time migration to wrap story content into chapters...')

  // Find all stories
  const stories = await prisma.story.findMany({
    include: {
      chapters: true
    }
  })

  let migratedCount = 0

  for (const story of stories) {
    if (story.chapters.length === 0) {
      console.log(`Migrating story "${story.title}" (ID: ${story.id})...`)
      
      const content = story.content || '<p></p>'
      
      await prisma.$transaction([
        // Create the default chapter
        prisma.chapter.create({
          data: {
            storyId: story.id,
            title: 'Chapter 1',
            order: 1,
            content: content,
            createdAt: story.createdAt,
            updatedAt: story.updatedAt,
          }
        }),
        // Update the story content to synchronize it with the new chapter layout
        prisma.story.update({
          where: { id: story.id },
          data: {
            content: `<h2>Chapter 1</h2>${content}`
          }
        })
      ])
      
      migratedCount++
    }
  }

  console.log(`\n✅ Migration complete. Migrated ${migratedCount} stories.`)
}

main()
  .catch(e => {
    console.error('❌ Migration failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
