import html2markdown from '@backend/common/html2markdown';
import { FeedbackVisibility } from '@shared/types';

import { Emoji } from './emoji';
import { SandboxUsers } from './sandbox.service';

export class SandboxLaura {
  constructor(private readonly users: SandboxUsers) {}

  async setup() {
    const { laura, carmen, maya, marshall } = this.users;
    const accomplishment = await laura.createAccomplishment(
      {
        title: 'Streamlined Email Communication for Project Updates',
        descriptionMarkdown: html2markdown.translate(
          '<p>Revamped the project update email template, reducing its length by 50% and improving readability. This led to a 30% increase in recipient engagement and a decrease in response time by 20% in the first 3 days</p><ul><li><a href="https://docs.google.com/document/" rel="noopener noreferrer" target="_blank">Kickoff Doc</a></li></ul>',
        ),
      },
      [carmen, maya, marshall],
    );
    await accomplishment.addReaction(laura, Emoji.THUMBS_UP);
    await accomplishment.addReaction(maya, Emoji.THUMBS_UP);
    await accomplishment.addReaction(maya, Emoji.HUNDRED);
    await accomplishment.addComment(
      maya,
      "This was huge! Can't wait to see the continued impact this initiative has.",
    );
    await accomplishment.addFeedback(maya, {
      strength: {
        text: 'Your iterations have been so impactful! Thanks for always being open to feedback and providing a safe space for our team to experiment.',
        visibility: FeedbackVisibility.RECEIVER_MANAGER,
      },
    });
  }
}
