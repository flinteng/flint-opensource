import {
  RichTextBlock,
  RichTextLink,
  RichTextList,
  RichTextText,
} from '@slack/types';
import clc from 'cli-color';

import { markdownToRichTextBlock } from './markdownToRichTextBlock';

describe('markdownToRichTextBlock', () => {
  test('Single-paragraph plain text', () => {
    const expectedText = '1\n2';
    const block = markdownToRichTextBlock(expectedText);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0]).toBeRichTextSection();
    expect(block?.elements[0].elements[0]).toBeRichTextText(expectedText);
  });

  test('Multi-paragraph plain text', () => {
    const expectedTexts = ['1', '\n\n', '2'];

    const block = markdownToRichTextBlock(expectedTexts.join(''));

    expect(block?.elements).toHaveLength(3);
    block.elements.forEach((element, index) => {
      expect(element).toBeRichTextSection();
      expect(element.elements[0]).toBeRichTextText(expectedTexts[index]);
    });
  });

  test('Bold text', () => {
    const markdown = '**Full line bold**';
    const expectedText = markdown.slice(2, -2);
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0].elements).toHaveLength(1);
    expect(block.elements[0].elements[0]).toBeRichTextText(expectedText, {
      bold: true,
    });
  });

  test('Italic text', () => {
    const markdown = '*Full line italic*';
    const expectedText = markdown.slice(1, -1);
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0].elements).toHaveLength(1);
    expect(block.elements[0].elements[0]).toBeRichTextText(expectedText, {
      italic: true,
    });
  });

  test('Strikethrough text', () => {
    const markdown = '~~Strikethrough line~~';
    const expectedText = markdown.slice(2, -2);
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0].elements).toHaveLength(1);
    expect(block.elements[0].elements[0]).toBeRichTextText(expectedText, {
      strike: true,
    });
  });

  test('Codespan text', () => {
    const markdown = '`Codespan()`';
    const expectedText = markdown.slice(1, -1);
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0].elements).toHaveLength(1);
    expect(block.elements[0].elements[0]).toBeRichTextText(expectedText, {
      code: true,
    });
  });

  test('Link text', () => {
    const markdown = '[Link](https://flint.cc)';
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0].elements).toHaveLength(1);
    expect(block.elements[0].elements[0]).toBeRichTextLink(
      'Link',
      'https://flint.cc',
    );
  });

  test('Styled links text', () => {
    expect(
      markdownToRichTextBlock('**[Link](https://flint.cc)**').elements[0]
        .elements[0],
    ).toBeRichTextLink('Link', 'https://flint.cc', {
      bold: true,
    });
    expect(
      markdownToRichTextBlock('~~[Link](https://flint.cc)~~').elements[0]
        .elements[0],
    ).toBeRichTextLink('Link', 'https://flint.cc', {
      strike: true,
    });
    expect(
      markdownToRichTextBlock('*[Link](https://flint.cc)*').elements[0]
        .elements[0],
    ).toBeRichTextLink('Link', 'https://flint.cc', {
      italic: true,
    });
  });

  test('Mixed styling', () => {
    const normal = 'normal';
    const strikethrough = '~~strikethrough~~';
    const bold = '**bold**';
    const italic = '*italic*';
    const markdown = [normal, strikethrough, bold, italic, normal].join('');

    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0].elements).toHaveLength(5);
    expect(block.elements[0].elements[0]).toBeRichTextText(normal);
    expect(block.elements[0].elements[1]).toBeRichTextText(
      strikethrough.slice(2, -2),
      { strike: true },
    );
    expect(block.elements[0].elements[2]).toBeRichTextText(bold.slice(2, -2), {
      bold: true,
    });
    expect(block.elements[0].elements[3]).toBeRichTextText(
      italic.slice(1, -1),
      { italic: true },
    );
    expect(block.elements[0].elements[4]).toBeRichTextText(normal);
  });

  test('Unordered list', () => {
    const markdown = '- bullet 1\n- bullet 2\n- bullet 3\n';
    const expectedListItemTexts = markdown
      .split('\n')
      .map((line) => line.slice(2));

    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    const listElement: RichTextList = block.elements[0] as any;
    expect(listElement.type).toEqual('rich_text_list');
    expect(listElement.style).toEqual('bullet');
    expect(listElement.elements).toHaveLength(3);
    listElement.elements.forEach((element, index) => {
      expect(element).toBeRichTextSection();
      expect(element.elements[0]).toBeRichTextText(
        expectedListItemTexts[index],
      );
    });
  });

  test('Ordered list', () => {
    const markdown = '1. bullet 1\n2. bullet 2\n3. bullet 3\n';
    const expectedListItemTexts = markdown
      .split('\n')
      .map((line) => line.slice(3));

    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    const listElement: RichTextList = block.elements[0] as any;
    expect(listElement.type).toEqual('rich_text_list');
    expect(listElement.style).toEqual('ordered');
    expect(listElement.elements).toHaveLength(3);
    listElement.elements.forEach((element, index) => {
      expect(element).toBeRichTextSection();
      expect(element.elements[0]).toBeRichTextText(
        expectedListItemTexts[index],
      );
    });
  });

  test('Embedded link text', () => {
    const markdown = '- Embedded[Link](https://flint.cc)Line';
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    const listElement: RichTextList = block.elements[0] as any;
    expect(listElement.type).toEqual('rich_text_list');
    expect(listElement.style).toEqual('bullet');
    expect(listElement.elements).toHaveLength(1);
    expect(listElement.elements[0].elements).toHaveLength(3);
    expect(listElement.elements[0].elements[0]).toBeRichTextText('Embedded');
    expect(listElement.elements[0].elements[1]).toBeRichTextLink(
      'Link',
      'https://flint.cc',
    );
    expect(listElement.elements[0].elements[2]).toBeRichTextText('Line');
  });

  test('Blockquote text', () => {
    const expectedText = '> quote';
    const block = markdownToRichTextBlock(expectedText);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0]).toBeRichTextQuote();
    expect(block?.elements[0].elements[0]).toBeRichTextText('quote');
  });

  test('Code text', () => {
    const CODE_BLOCK = '```';
    const expectedCode = 'function test() {}';
    const expectedText = `${CODE_BLOCK}\n${expectedCode}\n${CODE_BLOCK}`;
    const block = markdownToRichTextBlock(expectedText);

    expect(block?.elements).toHaveLength(1);
    expect(block?.elements[0]).toBeRichTextPreformatted();
    expect(block?.elements[0].elements[0]).toBeRichTextText(expectedCode);
  });

  test('Github generated markdown test', () => {
    const markdown = `- Implemented autosaving for web entry feedback responses to prevent data loss. [Pull Request #1544](https://github.com/flinteng/flint/pull/1544)
- Introduced an error message to alert users when no feedback responses are given for an entry. [Pull Request #1545](https://github.com/flinteng/flint/pull/1545)
- Enabled the addition of new participants to an ongoing review cycle, improving flexibility in review management. [Pull Request #1553](https://github.com/flinteng/flint/pull/1553)
- Removed unnecessary feature flags (NATIVE_SLACK and others) for codebase optimization. [Pull Request #1556](https://github.com/flinteng/flint/pull/1556)`;
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(1);
    const listElement: RichTextList = block.elements[0] as any;
    expect(listElement.type).toEqual('rich_text_list');
    expect(listElement.style).toEqual('bullet');
    expect(listElement.elements).toHaveLength(4);
    expect(listElement.elements[0].elements[0]).toBeRichTextText(
      'Implemented autosaving for web entry feedback responses to prevent data loss. ',
    );
    expect(listElement.elements[0].elements[1]).toBeRichTextLink(
      'Pull Request #1544',
      'https://github.com/flinteng/flint/pull/1544',
    );
    expect(listElement.elements[3].elements[0]).toBeRichTextText(
      'Removed unnecessary feature flags (NATIVE_SLACK and others) for codebase optimization. ',
    );
    expect(listElement.elements[3].elements[1]).toBeRichTextLink(
      'Pull Request #1556',
      'https://github.com/flinteng/flint/pull/1556',
    );
  });

  test('Paragraphs and list test', () => {
    const markdown = `**Did this following**

1. item 1
2. item 2
3. item 3 [ Pull Request](https://github.com/flinteng/flint/pull/1591 "Pull Request")

Killed it`;
    const block = markdownToRichTextBlock(markdown);

    expect(block?.elements).toHaveLength(5);
    expect(block.elements[0]).toBeRichTextSection();
    expect(block.elements[0].elements[0]).toBeRichTextText(
      'Did this following',
      { bold: true },
    );
    expect(block.elements[1]).toBeRichTextSection();
    expect(block.elements[1].elements[0]).toBeRichTextText('\n\n');
    expect(block.elements[2].type).toEqual('rich_text_list');
    expect(block.elements[3]).toBeRichTextSection();
    expect(block.elements[3].elements[0]).toBeRichTextText('\n');
    expect(block.elements[4]).toBeRichTextSection();
    expect(block.elements[4].elements[0]).toBeRichTextText('Killed it');
  });
});

// function print(obj: any) {
//   console.log(JSON.stringify(obj, ' ' as any, 2));
// }

const gray = clc.xterm(245);
const toBeRichTextSection = (
  element: RichTextBlock['elements'][number],
  expectedChildElements = 1,
) => {
  if (!element) {
    return fail(`expected element to be truthy`);
  }
  if (element.type !== 'rich_text_section') {
    return fail(
      `${gray('Invalid RichTextSection element type')}\n\nExpected: ${clc.green(
        'rich_text_section',
      )}\nReceived: ${clc.red(element.type)}`,
    );
  }
  if (element.elements.length !== expectedChildElements) {
    return fail(
      `expected element.elements to have length ${expectedChildElements}, actual length: ${element.elements.length}`,
    );
  }

  return pass();
};

const toBeRichTextQuote = (
  element: RichTextBlock['elements'][number],
  expectedChildElements = 1,
) => {
  if (!element) {
    return fail(`expected element to be truthy`);
  }
  if (element.type !== 'rich_text_quote') {
    return fail(
      `${gray('Invalid RichTextQuote element type')}\n\nExpected: ${clc.green(
        'rich_text_quote',
      )}\nReceived: ${clc.red(element.type)}`,
    );
  }
  if (element.elements.length !== expectedChildElements) {
    return fail(
      `expected element.elements to have length ${expectedChildElements}, actual length: ${element.elements.length}`,
    );
  }

  return pass();
};

const toBeRichTextPreformatted = (
  element: RichTextBlock['elements'][number],
  expectedChildElements = 1,
) => {
  if (!element) {
    return fail(`expected element to be truthy`);
  }
  if (element.type !== 'rich_text_preformatted') {
    return fail(
      `${gray(
        'Invalid RichTextPreformatted element type',
      )}\n\nExpected: ${clc.green(
        'rich_text_preformatted',
      )}\nReceived: ${clc.red(element.type)}`,
    );
  }
  if (element.elements.length !== expectedChildElements) {
    return fail(
      `expected element.elements to have length ${expectedChildElements}, actual length: ${element.elements.length}`,
    );
  }

  return pass();
};

const toBeRichTextText = (
  element: RichTextText,
  expectedText: string,
  expectedStyled?: RichTextText['style'],
) => {
  if (!element) {
    return fail(gray(`Expected element to be truthy`));
  }

  if (element.type !== 'text') {
    return fail(
      `${gray('Invalid RichTextText element type')}\n\nExpected: ${clc.green(
        'text',
      )}\nReceived: ${clc.red(element.type)}`,
    );
  }
  expect(element.text).toEqual(expectedText);
  if (!expectedStyled && element.style) {
    return fail(
      `${gray('Expected style to be undefined')}\n\nReceived: ${clc.red(
        JSON.stringify(element.style),
      )}`,
      element.style,
      'undefined',
    );
  } else {
    expect(element.style).toEqual(expectedStyled);
  }

  return pass();
};

const toBeRichTextLink = (
  element: RichTextLink,
  expectedText: string,
  expectedUrl: string,
  expectedStyled?: RichTextLink['style'],
) => {
  if (!element) {
    return fail(gray(`Expected element to be truthy`));
  }

  if (element.type !== 'link') {
    return fail(
      `${gray('Invalid RichTextLink element type')}\n\nExpected: ${clc.green(
        'link',
      )}\nReceived: ${clc.red(element.type)}`,
    );
  }
  expect(element.text).toEqual(expectedText);
  expect(element.url).toEqual(expectedUrl);
  if (!expectedStyled && element.style) {
    return fail(
      `${gray('Expected style to be undefined')}\n\nReceived: ${clc.red(
        JSON.stringify(element.style),
      )}`,
      element.style,
      'undefined',
    );
  } else {
    expect(element.style).toEqual(expectedStyled);
  }

  return pass();
};

function pass(message?: string) {
  return {
    message: message ? () => message : undefined,
    pass: true,
  };
}

function fail(message: string, actual?: any, expected?: any) {
  return {
    message: () => message,
    pass: false,
  };
}

expect.extend({
  toBeRichTextSection,
  toBeRichTextQuote,
  toBeRichTextText,
  toBeRichTextLink,
  toBeRichTextPreformatted,
});
