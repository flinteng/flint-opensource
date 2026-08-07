import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import {
  RichTextBlock,
  RichTextElement,
  RichTextLink,
  RichTextList,
  RichTextPreformatted,
  RichTextQuote,
  RichTextSection,
  RichTextStyleable,
  RichTextText,
} from '@slack/types';
import { times, unescape } from 'lodash';

export const richTextBlockToMarkdown = (block: RichTextBlock) => {
  const markdownBlocks: string[] = [];
  if (!block?.elements) {
    return;
  }

  for (const element of block.elements) {
    switch (element.type) {
      case 'rich_text_section':
        markdownBlocks.push(richTextSectionToMarkdown(element));
        break;
      case 'rich_text_list':
        markdownBlocks.push(richTextListToMarkdown(element));
        break;
      case 'rich_text_quote':
        markdownBlocks.push(richTextQuoteToMarkdown(element));
        break;
      case 'rich_text_preformatted':
        markdownBlocks.push(richTextPreformattedToMarkdown(element));
        break;
      default:
        exhaustiveCheck(element);
    }
  }
  return markdownBlocks.join('');
};
const richTextListToMarkdown = (list: RichTextList) => {
  if (list.style === 'ordered') {
    return richTextOrderedListToMarkdown(list);
  } else if (list.style === 'bullet') {
    return richTextBulletListToMarkdown(list);
  }
};
const richTextOrderedListToMarkdown = (list: RichTextList) => {
  const markdownBlocks: string[] = [];
  const indentation = times(list.indent)
    .map(() => '   ')
    .join('');
  let listItemNumber = 1;
  for (const element of list.elements) {
    markdownBlocks.push(
      `${indentation}${listItemNumber}. ${richTextSectionToMarkdown(element)}`,
    );
    listItemNumber++;
  }
  return markdownBlocks.join('\n') + '\n';
};
const richTextBulletListToMarkdown = (list: RichTextList) => {
  const markdownBlocks: string[] = [];
  const indentation = times(list.indent)
    .map(() => '   ')
    .join('');
  for (const element of list.elements) {
    markdownBlocks.push(
      `${indentation}- ${richTextSectionToMarkdown(element)}`,
    );
  }
  return markdownBlocks.join('\n') + '\n';
};
const richTextQuoteToMarkdown = (quote: RichTextQuote) => {
  const markdownBlocks = richTextElementsToMarkdownBlocks(quote.elements);
  return markdownBlocks.map((block) => '> ' + block).join('\n') + '\n';
};
const richTextPreformattedToMarkdown = (preformatted: RichTextPreformatted) => {
  const markdownBlocks = richTextElementsToMarkdownBlocks(
    preformatted.elements,
  );
  return ['```', ...markdownBlocks, '```'].join('\n');
};
const richTextTextToMarkdown = (text: RichTextText) => {
  return applyStyles(unescape(text.text), text.style);
};
const richTextLinkToMarkdown = (link: RichTextLink) => {
  let markdown = `(${link.url})`;
  if (link.text) {
    markdown = `[${link.text}]${markdown}`;
  }

  return applyStyles(markdown, link.style);
};
const applyStyles = (markdown: string, style?: RichTextStyleable['style']) => {
  if (!style) {
    return markdown;
  }

  let styledMarkdown = markdown;
  if (style.bold) {
    styledMarkdown = `**${styledMarkdown}**`;
  }
  if (style.strike) {
    styledMarkdown = `~~${styledMarkdown}~~`;
  }
  if (style.italic) {
    styledMarkdown = `*${styledMarkdown}*`;
  }
  if ((style as any).code) {
    styledMarkdown = `\`${styledMarkdown}\``;
  }

  return styledMarkdown;
};
const richTextSectionToMarkdown = (section: RichTextSection) => {
  return richTextElementsToMarkdownBlocks(section.elements).join('');
};
const richTextElementsToMarkdownBlocks = (elements: RichTextElement[]) => {
  const markdownBlocks: string[] = [];
  for (const element of elements) {
    switch (element.type) {
      case 'text':
        markdownBlocks.push(richTextTextToMarkdown(element));
        break;
      case 'link':
        markdownBlocks.push(richTextLinkToMarkdown(element));
        break;
      case 'broadcast':
      case 'channel':
      case 'color':
      case 'date':
      case 'emoji':
      case 'team':
      case 'user':
      case 'usergroup':
        // TODO add support?
        break;
      default:
        exhaustiveCheck(element);
    }
  }
  return markdownBlocks;
};
