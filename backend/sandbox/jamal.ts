import html2markdown from '@backend/common/html2markdown';
import { GoalState } from '@shared/goals';
import { FeedbackVisibility } from '@shared/types';
import { addDays } from 'date-fns';

import { Emoji } from './emoji';
import { addReactions } from './reaction';
import { SandboxData } from './sandbox.service';

export class SandboxJamal {
  constructor(private readonly config: SandboxData) {}

  async setup() {
    await this.setupAccomplishmentOne();
    await this.setupAccomplishmentTwo();
    await this.setupGoals();
  }

  private async setupAccomplishmentOne() {
    const { jamal, colin, maya, lisa } = this.config.users;

    const accomplishmentDate = addDays(this.config.creationDate, -1);
    const accomplishment = await jamal.createAccomplishment(
      {
        title: 'Converted a hesitant customer',
        descriptionMarkdown: html2markdown.translate(
          "<p>I was able to address the customer's objections, build trust, and ultimately persuade them to buy a subscription. My ability to effectively communicate, empathize with the customer's concerns, and strategically close a deal were key parts to my success.</p>",
        ),
        date: accomplishmentDate,
      },
      [lisa, maya, colin],
      accomplishmentDate,
    );
    await accomplishment.addReaction(maya, Emoji.STAR_STRUCK);
    await accomplishment.addReaction(maya, Emoji.CHART_INCREASING);

    await accomplishment.addFeedback(
      maya,
      {
        strength: {
          text: `It was great to see your perseverance here! I know it wasn't easy, but this was a big accomplishment. Way to be patient!`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      addDays(accomplishmentDate, 1),
    );
  }

  private async setupAccomplishmentTwo() {
    const { jamal, laura, maya, colin, marshall, lisa } = this.config.users;

    const accomplishmentDate = addDays(this.config.creationDate, -14);
    const accomplishment = await jamal.createAccomplishment(
      {
        title: 'Completed competitive market analysis',
        descriptionMarkdown: html2markdown.translate(
          '<p>Identified the new GOLD selling points to differentiate our product. Distributed them for review.</p>',
        ),
        date: accomplishmentDate,
      },
      [laura, maya, colin, marshall, lisa],
      accomplishmentDate,
    );
    await addReactions(accomplishment, [colin, lisa], Emoji.HUNDRED);
    await addReactions(accomplishment, [colin, maya, lisa], Emoji.ROCKET);
    await accomplishment.addReaction(colin, Emoji.PRAISE_HANDS);
    await accomplishment.addReaction(maya, Emoji.GOLD_MEDAL);

    const commentOne = await accomplishment.addComment(
      colin,
      'Glad to see this come to fruition, this has been a lot of work!',
      accomplishmentDate,
    );
    await commentOne.addReaction(maya, Emoji.THUMBS_UP);

    await accomplishment.addComment(
      maya,
      'Can you share more about the strategy on slide 4?',
      accomplishmentDate,
    );
    const commentTwo = await accomplishment.addComment(
      jamal,
      "<p>Absolutely! As we talked about, the 'D' stands for 'Differentiating,' and in this instance, it is how environmentally friendly our options are, because of: </p><ul><li>Reduced environmental impact</li><li>Sustainable processes and reduced greenhouse gases</li><li>24/7 customer support</li></ul>",
      accomplishmentDate,
    );
    await commentTwo.addReaction(maya, Emoji.FOLDED_HANDS);

    await accomplishment.addFeedback(
      maya,
      {
        opportunity: {
          text: 'Next time, it may be helpful to distribute the deck prior to the meeting for the participants to familiarize themselves with the content and get initial questions answered.',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );

    const { strength, opportunity } = await accomplishment.addFeedback(
      lisa,
      {
        strength: {
          text: 'I really like the clear framing. Great job coming up with them. ',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
        opportunity: {
          text: `I'd love to better understand the frameworks that our competitors use. It would be great to include that analysis in your document. `,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
    await strength.addReaction(jamal, Emoji.PRAISE_HANDS);
    await opportunity.addReaction(jamal, Emoji.THUMBS_UP);
    await opportunity.addComment(
      jamal,
      `Great idea. I've added them as an appendix to the doc.`,
      accomplishmentDate,
    );
  }

  private async setupGoals() {
    const goals = this.config.goals;
    const jamal = this.config.users.jamal;
    const goal1 = await jamal.createGoal({
      title: 'Streamline customer acquisition workflows',
      content: `• Document lead generation and conversion strategies in partnership with CSR team
• Publish new workflows on the intranet
• Increase new customer top of funnel by 25% 
• Reduce acquisition costs per customer by 4%`,
      isPublic: true,
      parent: goals.operationalEfficiency.token,
    });
    await goal1.update(jamal, {
      state: GoalState.ON_TRACK,
    });
  }
}
