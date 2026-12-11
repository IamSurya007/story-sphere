import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { isChapterLive } from '@/lib/stories'

function htmlToMarkdown(html: string): string {
  if (!html) return ''
  
  let md = html
  
  // Replace headings
  md = md.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n')
  md = md.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n')
  
  // Replace blockquotes (with possible cite)
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (match, content) => {
    let cite = ''
    const citeMatch = content.match(/<cite[^>]*>([\s\S]*?)<\/cite>/i)
    if (citeMatch) {
      cite = `\n— ${citeMatch[1]}`
      content = content.replace(/<cite[^>]*>([\s\S]*?)<\/cite>/gi, '')
    }
    // Strip other inner tags
    const cleanContent = content.replace(/<[^>]+>/g, '').trim()
    return `> ${cleanContent}${cite}\n\n`
  })
  
  // Replace lists
  md = md.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (match, listContent) => {
    const items = listContent.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || []
    const markdownItems = items.map((item: string) => {
      const cleanItem = item.replace(/<li[^>]*>([\s\S]*?)<\/li>/i, '$1').replace(/<[^>]+>/g, '').trim()
      return `- ${cleanItem}`
    })
    return `${markdownItems.join('\n')}\n\n`
  })
  
  // Replace image figures
  md = md.replace(/<figure[^>]*>([\s\S]*?)<\/figure>/gi, (match, figureContent) => {
    const srcMatch = figureContent.match(/<img[^>]*src="([^"]*)"/i)
    const captionMatch = figureContent.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)
    const src = srcMatch ? srcMatch[1] : ''
    const caption = captionMatch ? captionMatch[1] : ''
    return `![${caption}](${src})\n\n`
  })
  
  // Scene breaks
  md = md.replace(/<hr\s*\/?>/gi, '\n* * *\n\n')

  // Replace paragraphs
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (match, pContent) => {
    const clean = pContent.trim()
    return clean ? `${clean}\n\n` : ''
  })
  
  // Inline replacements
  md = md.replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
  md = md.replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**')
  md = md.replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
  md = md.replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*')
  md = md.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
  
  // Strip any remaining HTML tags
  md = md.replace(/<[^>]+>/g, '')
  
  // Clean up HTML entities
  const entities: Record<string, string> = {
    '&quot;': '"',
    '&#39;': "'",
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&nbsp;': ' ',
  }
  md = md.replace(/&[a-z0-9#]+;/gi, (entity) => entities[entity.toLowerCase()] || entity)
  
  // Remove double space artifacts
  md = md.replace(/[ \t]+/g, ' ')
  
  // Return cleaned markdown text
  return md.trim()
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    const story = await prisma.story.findUnique({
      where: { id: params.id },
      include: {
        chapters: {
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!story) {
      return new Response('Story not found', { status: 404 })
    }

    // Access check: Private stories can only be exported by the owner
    const isOwner = session?.user?.id === story.userId
    if (story.visibility === 'PRIVATE' && !isOwner) {
      return new Response('Unauthorized', { status: 401 })
    }

    // Readers may only export what is published; drafts stay with the author
    const chapters = isOwner ? story.chapters : story.chapters.filter((c) => isChapterLive(c))
    if (!isOwner && chapters.length === 0) {
      return new Response('Story not found', { status: 404 })
    }

    // Build the Markdown file content
    let fileContent = `# ${story.title || 'Untitled Story'}\n\n`
    
    if (chapters.length === 0) {
      // Fallback for the owner if there are no chapters yet
      fileContent += htmlToMarkdown(story.content || '')
    } else {
      chapters.forEach((chapter) => {
        fileContent += `## ${chapter.title}\n\n`
        fileContent += htmlToMarkdown(chapter.content) + '\n\n'
      })
    }

    // Clean up multiple trailing empty lines
    fileContent = fileContent.replace(/\n{3,}/g, '\n\n').trim() + '\n'

    // Format safe filename
    const safeFilename = (story.title || 'manuscript')
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .substring(0, 50)

    return new Response(fileContent, {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeFilename}.md"`,
      },
    })
  } catch (error) {
    console.error('Export error:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
