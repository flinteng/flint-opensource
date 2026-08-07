import {
  RichTextBlock,
  RichTextLink,
  RichTextList,
  RichTextPreformatted,
  RichTextQuote,
  RichTextSection,
  RichTextText,
} from '@slack/types';
import { decode } from 'html-entities';
import { times } from 'lodash';
import { marked } from 'marked';

export const markdownToRichTextBlock = (markdown: string): RichTextBlock => {
  const richTextBlock: RichTextBlock = {
    type: 'rich_text',
    elements: [],
  };

  const tokens = marked.lexer(markdown);
  richTextBlock.elements = tokens
    .flatMap(createBlockElementFromToken)
    .filter((element) => !!element)
    .slice(0, -1);
  return richTextBlock;
};

const createBlockElementFromToken = (
  token: marked.TokensList[number],
): Array<RichTextBlock['elements'][number]> => {
  switch (token.type) {
    case 'list':
      return [createListFromToken(token), createNewLineSection(1)];
    case 'paragraph':
      return [createSectionFromTokens(token.tokens), createNewLineSection(2)];
    case 'blockquote':
      return [createQuoteFromTokens(token.tokens), createNewLineSection(1)];
    case 'code':
      return [createPreformattedFromText(token.text), createNewLineSection(1)];
  }

  return [];
};

const createNewLineSection = (num = 2): RichTextSection => ({
  type: 'rich_text_section',
  elements: [
    {
      type: 'text',
      text: times(num)
        .map(() => '\n')
        .join(''),
    },
  ],
});

const createListFromToken = (token: marked.Tokens.List): RichTextList => {
  const list: RichTextList = {
    style: token.ordered ? 'ordered' : 'bullet',
    type: 'rich_text_list',
    elements: token.items.map((item) => createSectionFromTokens(item.tokens)),
  };
  return list;
};

const createSectionFromTokens = (tokens: marked.Token[]): RichTextSection => {
  const section: RichTextSection = {
    type: 'rich_text_section',
    elements: tokens.flatMap((token) => createSectionElementsFromToken(token)),
  };
  return section;
};
const createQuoteFromTokens = (tokens: marked.Token[]): RichTextQuote => {
  const section: RichTextQuote = {
    type: 'rich_text_quote',
    elements: tokens.flatMap((token) => createSectionElementsFromToken(token)),
  };
  return section;
};
const createPreformattedFromText = (text: string): RichTextPreformatted => {
  const section: RichTextPreformatted = {
    type: 'rich_text_preformatted',
    elements: [
      {
        type: 'text',
        text: decode(text),
      },
    ],
  };
  return section;
};

const createSectionElementsFromToken = (
  token: any, // marked.TokensList[number],
  style: any = {},
): Array<RichTextText | RichTextLink> => {
  const newStyle = { ...style };
  switch (token.type) {
    case 'em':
      newStyle.italic = true;
      break;
    case 'codespan':
      newStyle.code = true;
      break;
    case 'strong':
      newStyle.bold = true;
      break;
    case 'del':
      newStyle.strike = true;
      break;
  }
  const hasStyle = Object.keys(newStyle).length > 0;

  if (token.type === 'link') {
    return [
      {
        type: 'link',
        url: token.href,
        text: decode(token.text),
        style: hasStyle ? newStyle : undefined,
      },
    ];
  } else if (token.tokens) {
    return token.tokens.flatMap((token) =>
      createSectionElementsFromToken(token, newStyle),
    );
  } else if (token.text) {
    return [
      {
        type: 'text',
        text: decode(token.text),
        style: hasStyle ? newStyle : undefined,
      },
    ];
  }

  return [];
};
