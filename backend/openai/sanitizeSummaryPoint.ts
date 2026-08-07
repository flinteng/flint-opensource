import { IUser } from '@shared/types';

export function sanitizeSummaryPoint(
  summaryPoint: string,
  collaborators: IUser[],
) {
  let fixed = sanitizeString(summaryPoint);
  for (const collaborator of collaborators) {
    if (collaborator?.slackId) {
      fixed = fixed.replace(
        `<@${collaborator.slackId}>`,
        `${collaborator.name}`,
      );
    }
  }

  return fixed;
}
export function sanitizeString(text: string) {
  return text
    .replace('Title: ', '')
    .replace(/^[0-9]\. /g, '')
    .replace(/^[•\- ]+/, '')
    .replace(/^[* ]+/, '')
    .replace(/[.,?!: "'`]+$/, '')
    .replace(/^[.,?!: "'`]+/, '');
}

export function sanitizeDescription(description: string) {
  const descriptionLines = description.split('\n');
  const sanitizedLines = descriptionLines
    .map(sanitizeDescriptionLine)
    .filter((line) => !!line);
  return sanitizedLines.join('\n');
}

export function sanitizeDescriptionLine(text: string) {
  return text.replace('Description:', '');
}
