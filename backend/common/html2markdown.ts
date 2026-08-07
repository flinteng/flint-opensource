import { NodeHtmlMarkdown, PostProcessResult } from 'node-html-markdown';

const html2markdown = new NodeHtmlMarkdown(
  {
    useInlineLinks: false,
  },
  {
    /* List Item */
    li: ({
      node,
      options: { bulletMarker },
      indentLevel,
      listKind,
      listItemNumber,
    }) => {
      let indentationLevel = +(indentLevel || 0);
      if (node.getAttribute('class') === 'ql-indent-1') {
        indentationLevel = 1;
      } else if (node.getAttribute('class') === 'ql-indent-2') {
        indentationLevel = 2;
      } else if (node.getAttribute('class') === 'ql-indent-3') {
        indentationLevel = 3;
      }

      return {
        prefix:
          '  '.repeat(+(indentationLevel || 0)) +
          (listKind === 'OL' && listItemNumber !== undefined
            ? `${listItemNumber}. `
            : `${bulletMarker} `),
        surroundingNewlines: 1,
        postprocess: ({ content }) =>
          isWhiteSpaceOnly(content)
            ? PostProcessResult.RemoveNode
            : content
                .trim()
                .replace(
                  /([^\r\n])(?:\r?\n)+/g,
                  `$1  \n${'   '.repeat(indentationLevel)}`,
                )
                .replace(/(\S+?)[^\S\r\n]+$/gm, '$1  '),
      };
    },
    span: ({ node }) => {
      let prefix = '';
      if (node.getAttribute('class') === 'ql-size-huge') {
        prefix = '# ';
      } else if (node.getAttribute('class') === 'ql-size-large') {
        prefix = '## ';
      } else if (node.getAttribute('class') === 'ql-size-medium') {
        prefix = '### ';
      }

      return {
        spaceIfRepeatingChar: true,
        prefix,
      };
    },
  },
);

const isWhiteSpaceOnly = (s: string) => !/\S/.test(s);

export default html2markdown;
