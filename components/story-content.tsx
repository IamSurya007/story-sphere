/**
 * StoryContent
 * Renders story HTML with the same visual style as the editor.
 * Uses a scoped CSS class (.story-content) instead of @tailwindcss/typography
 * so we don't need an extra dependency.
 * The HTML is sanitized here because it is author-written and shown to readers.
 */

import { sanitizeStoryHtml } from '@/lib/sanitize-story-html'

interface StoryContentProps {
  html: string | null
  className?: string
}

export function StoryContent({ html, className = '' }: StoryContentProps) {
  return (
    <>
      <style
        // Set as raw CSS so quotes aren't HTML-escaped (avoids a hydration mismatch)
        dangerouslySetInnerHTML={{
          __html: `
        .story-content {
          font-size: 1.125rem;
          line-height: 1.8;
          color: #1f2937;
        }

        /* Paragraphs */
        .story-content p {
          margin-bottom: 1.25em;
        }
        .story-content p:last-child {
          margin-bottom: 0;
        }

        /* Headings */
        .story-content h2 {
          font-size: 2rem;
          font-weight: 800;
          letter-spacing: -0.025em;
          line-height: 1.2;
          color: #111827;
          margin-top: 1.75em;
          margin-bottom: 0.5em;
        }
        .story-content h3 {
          font-size: 1.5rem;
          font-weight: 700;
          letter-spacing: -0.015em;
          line-height: 1.3;
          color: #111827;
          margin-top: 1.5em;
          margin-bottom: 0.4em;
        }
        .story-content h2:first-child,
        .story-content h3:first-child {
          margin-top: 0;
        }

        /* Blockquote */
        .story-content blockquote {
          position: relative;
          border-left: 4px solid #8b5cf6;
          background: rgba(139, 92, 246, 0.05);
          border-radius: 0 0.75rem 0.75rem 0;
          padding: 1.25rem 1.25rem 1.25rem 1.5rem;
          margin: 1.5em 0;
          font-style: italic;
          color: #374151;
        }
        .story-content blockquote cite {
          display: block;
          margin-top: 0.75rem;
          font-style: normal;
          font-size: 0.875rem;
          color: #9ca3af;
        }

        /* Lists */
        .story-content ul {
          margin: 1em 0;
          padding: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 0.35em;
        }
        .story-content li {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
        }
        .story-content li::before {
          content: '';
          display: block;
          width: 0.5rem;
          height: 0.5rem;
          border-radius: 9999px;
          background: #9ca3af;
          flex-shrink: 0;
          margin-top: 0.6em;
        }

        /* Images */
        .story-content figure {
          margin: 1.5em auto;
          /* width is set inline by the editor (e.g. style="width:50%") */
        }
        .story-content figure img {
          width: 100%;
          border-radius: 0.75rem;
          display: block;
        }
        .story-content figcaption {
          margin-top: 0.5rem;
          text-align: center;
          font-size: 0.875rem;
          color: #9ca3af;
          font-style: italic;
        }

        /* Scene break */
        .story-content hr {
          border: 0;
          margin: 2em 0;
          text-align: center;
          height: auto;
        }
        .story-content hr::after {
          content: '* * *';
          letter-spacing: 0.75em;
          color: #9ca3af;
          font-size: 1.25rem;
        }

        /* Inline formatting */
        .story-content u { text-decoration: underline; text-underline-offset: 3px; }
        .story-content s { text-decoration: line-through; }
        .story-content strong { font-weight: 700; }
        .story-content em { font-style: italic; }
        .story-content a {
          color: #7c3aed;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .story-content a:hover { color: #5b21b6; }
      `,
        }}
      />
      <div
        className={`story-content ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitizeStoryHtml(html) }}
      />
    </>
  )
}
