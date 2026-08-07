import { unescape } from 'lodash';

const LINK_REGEX = /<(.+)\|(.+)>/g;
export const slackMarkdownToText = (text: string) => {
  text = text = unescape(text);
  const links = findSlackMarkdownLinks(text);
  for (const link of links) {
    if (link.text) {
      text = text.replaceAll(link.original, link.text);
    }
  }
  text = text.replaceAll('•', '-');
  return text;
};

export interface Link {
  original: string;
  url: string;
  text?: string;
}

// TODO: Correctly handle links w/o text.
export const findSlackMarkdownLinks = (text: string): Link[] => {
  const links: Link[] = [];
  for (const match of text.matchAll(LINK_REGEX)) {
    if (match[0]) {
      const urlText = match[2];
      links.push({
        original: match[0],
        url: match[1],
        text: urlText,
      });
    }
  }
  return links;
};
