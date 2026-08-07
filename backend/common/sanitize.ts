import sanitizeHtml from 'sanitize-html';

export const sanitizeEditorHtmlTransformer = {
  to(value: string) {
    return sanitizeEditorHtml(value);
  },
  from(value: string) {
    return sanitizeEditorHtml(value);
  },
};

export const sanitizeEditorHtml = (dirtyHtml: string) =>
  sanitizeHtml(dirtyHtml, {
    allowedTags: [
      'h1',
      'h2',
      'h3',
      'p',
      'strong',
      'blockquote',
      'em',
      'u',
      'ol',
      'li',
      'ul',
      'a',
      'img',
      'br',
      'span',
    ],
    selfClosing: ['br', 'img'],
    nonBooleanAttributes: ['href', 'rel', 'target', 'class'],
    allowedAttributes: {
      a: ['href', 'rel', 'target'],
      li: ['class'],
      span: ['class'],
      img: ['src'],
    },
    allowedSchemes: ['data', 'http', 'https'],
  });
