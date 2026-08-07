import { sanitizeEditorHtml } from './sanitize';

describe('sanitizeEditorHtml', () => {
  it('does no sanitization on QuillJS editor rich HTML', async () => {
    // QuillJS does not close `br` and `img` tags even when they don't have a closing pair.
    // However, sanitize-html closes unclosed `br` and `img` tags in the sanitized output so
    // the only difference between `input` and `output` is the `br` and `img` are correctly
    // self closing.
    const input = `<h1>h1</h1><h2>h2</h2><h3>h3</h3><p>normal</p><p><br></p><p><strong>bold</strong></p><p><em>italic</em></p><p><u>underline</u></p><ol><li>number list</li></ol><ul><li>point list</li><li class="ql-indent-2">indented</li></ul><p><a href="https://example.com/some-link" rel="noopener noreferrer" target="_blank">https://example.com/some-link</a></p><p><img src="data:image/png;base64,i"></p>`;
    const output = `<h1>h1</h1><h2>h2</h2><h3>h3</h3><p>normal</p><p><br /></p><p><strong>bold</strong></p><p><em>italic</em></p><p><u>underline</u></p><ol><li>number list</li></ol><ul><li>point list</li><li class="ql-indent-2">indented</li></ul><p><a href="https://example.com/some-link" rel="noopener noreferrer" target="_blank">https://example.com/some-link</a></p><p><img src="data:image/png;base64,i" /></p>`;
    expect(sanitizeEditorHtml(input)).toEqual(output);
  });
});
