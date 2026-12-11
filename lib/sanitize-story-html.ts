import sanitizeHtml from 'sanitize-html'

// ── HTML sanitizing ─────────────────────────────────────────────────────────
// Chapter HTML is written by authors and rendered for other readers, so strip
// anything the editor does not produce (scripts, event handlers, iframes…).

export const sanitizeStoryHtml = (html: string | null | undefined) =>
  sanitizeHtml(html ?? '', {
    allowedTags: [
      'p', 'h2', 'h3', 'blockquote', 'cite', 'ul', 'ol', 'li',
      'figure', 'figcaption', 'img', 'br', 'hr',
      'strong', 'b', 'em', 'i', 'u', 's', 'a', 'span',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'loading'],
      '*': ['style'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    allowedStyles: {
      '*': {
        'font-family': [/^[\w\s,\-"'()]+$/],
        'font-size': [/^\d+(\.\d+)?(px|rem|em|%)$/],
        'font-weight': [/^\d{3}$/],
        'text-align': [/^(left|right|center|justify)$/],
        width: [/^\d{1,3}%$/],
      },
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer nofollow', target: '_blank' }),
    },
  })
