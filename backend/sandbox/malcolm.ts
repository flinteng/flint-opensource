import html2markdown from '@backend/common/html2markdown';
import { FeedbackVisibility } from '@shared/types';

import { Emoji } from './emoji';
import { addReactions } from './reaction';
import { SandboxUsers } from './sandbox.service';

export class SandboxMalcolm {
  constructor(private readonly users: SandboxUsers) {}

  async setup() {
    const { malcolm, carmen, maya, marshall, lisa } = this.users;
    const accomplishment = await malcolm.createAccomplishment(
      {
        title: 'Established a Sales Training Program',
        descriptionMarkdown: html2markdown.translate(
          '<p>I worked with Lisa to establish key elements of our new sales training program, "Mega Sales Mastery," including:</p><ul><li><a href="https://docs.google.com/document/" rel="noopener noreferrer" target="_blank">Customized curriculum</a></li><li>Hands-on workshops</li><li><a href="https://docs.google.com/document/" rel="noopener noreferrer" target="_blank">Mentorship initiatives</a></li><li>Technology integration</li></ul>',
        ),
      },
      [carmen, maya, marshall, lisa],
    );
    await addReactions(
      accomplishment,
      [carmen, marshall, lisa],
      Emoji.CHART_INCREASING,
    );
    await accomplishment.addReaction(carmen, Emoji.BOOK_STACK);
    await addReactions(accomplishment, [carmen, lisa], Emoji.FIRE);
    await accomplishment.addReaction(lisa, Emoji.PRAISE_HANDS);

    await accomplishment.addComment(
      lisa,
      'I really enjoyed working with you on this project, thank you for letting me get hands on!',
    );

    const comment = await accomplishment.addComment(
      marshall,
      'Malcolm, can you share your initial proposal for visibility?',
    );
    await comment.addReaction(malcolm, Emoji.THUMBS_UP);

    await accomplishment.addComment(
      malcolm,
      'Check it out here: https://docs.google.com/document/',
    );

    accomplishment.addFeedback(lisa, {
      strength: {
        text: `I loved the way that you collaborated on this project. While the program contains ideas from both of us, it's put together very seamlessly.`,
        visibility: FeedbackVisibility.RECEIVER_MANAGER,
      },
    });
  }
}
