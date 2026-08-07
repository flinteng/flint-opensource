// A jira representation of formatted text.
// https://stackoverflow.com/questions/71693304/parse-description-fields-from-json-response-returned-by-jira-rest-api
export interface IJiraDocument {
  version: 1;
  type: 'doc';
  content: IJiraDocumentContent;
}

export type IJiraDocumentContent =
  | IJiraDocumentParagraph
  | IJiraDocumentBulletList;

export interface IJiraDocumentBulletList {
  type: 'bulletList';
  content: IJiraListItem[];
}

export interface IJiraListItem {
  type: 'listItem';
  content: IJiraDocumentParagraph[];
}

export interface IJiraDocumentParagraph {
  type: 'paragraph';
  content: IParagraphContent[];
}

export interface IJiraDocumentText {
  type: 'text';
  text: string;
}

export type IParagraphContent = IJiraDocumentText;
