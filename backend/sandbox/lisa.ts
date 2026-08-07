import html2markdown from '@backend/common/html2markdown';
import { GoalState } from '@shared/goals';
import { FeedbackVisibility } from '@shared/types';
import { addDays } from 'date-fns';

import { Emoji } from './emoji';
import { addReactions } from './reaction';
import { SandboxData } from './sandbox.service';

export class SandboxLisa {
  constructor(private readonly config: SandboxData) {}

  async setup() {
    await this.setupAccomplishmentOne();
    await this.setupAccomplishmentTwo();
    await this.setupAccomplishmentThree();
    await this.setupGoals();
  }

  private async setupAccomplishmentThree() {
    const { lisa, jamal, maya, laura } = this.config.users;

    const accomplishmentDate = addDays(this.config.creationDate, -1);
    const accomplishment = await lisa.createAccomplishment(
      {
        title:
          'Completed the onboarding for my Certified Cloud Management course',
        descriptionMarkdown: html2markdown.translate(
          '<p>I successfully completed the onboarding tasks associated with my cloud management course. This included attending a kick off with others going through the certification, meeting my coach, and submitting all of the exercises in Chapters 1 &amp; 2 of our booklets.</p>',
        ),
        date: accomplishmentDate,
      },
      [jamal, maya, laura],
      accomplishmentDate,
    );
    await accomplishment.addReaction(jamal, Emoji.HUNDRED);

    await accomplishment.addFeedback(
      maya,
      {
        strength: {
          text: `Great job jumping into this. I can't wait to learn about your take-aways.`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
        opportunity: {
          text: `Can you add this as an item to our team agenda, and you can give us an overview of what you're learning?`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      addDays(accomplishmentDate, 1),
    );
  }

  private async setupAccomplishmentTwo() {
    const { lisa, jamal, laura } = this.config.users;

    const accomplishmentDate = addDays(this.config.creationDate, -12);
    const accomplishment = await lisa.createAccomplishment(
      {
        title: 'Process improvement for data entry',
        descriptionMarkdown: html2markdown.translate(
          "<p>I identified an opportunity for process improvement within our data entry procedures. Recognizing the recurring errors and inefficiencies that were impacting our team's productivity, I took the initiative to address these issues. I am most proud of:</p><ul><li>Error Reduction: By analyzing the existing data entry process, I identified common sources of errors and devised a more efficient and error-resistant workflow.</li><li>Standardization: I introduced standardized data entry templates and guidelines, ensuring consistency and accuracy across all data inputs.</li></ul>",
        ),
        date: accomplishmentDate,
      },
      [jamal, laura],
      accomplishmentDate,
    );
    await accomplishment.addReaction(jamal, Emoji.PRAISE_HANDS);
    await accomplishment.addReaction(jamal, Emoji.CHART_INCREASING);
    await accomplishment.addReaction(jamal, Emoji.HUNDRED);

    await accomplishment.addFeedback(
      jamal,
      {
        strength: {
          text: 'The reduction in errors is going to make a huge difference to the accuracy of my analysis. Thanks!',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
        opportunity: {
          text: 'Can you share with the team how you discovered the pattern in the errors? It might help us avoid similar issues in the future.',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
  }

  private async setupAccomplishmentOne() {
    const { lisa, laura, jamal, colin, maya } = this.config.users;

    const accomplishmentDate = addDays(this.config.creationDate, -16);
    const accomplishment = await lisa.createAccomplishment(
      {
        title: 'Delivered New Hire training updates',
        descriptionMarkdown: html2markdown.translate(
          '<p>After auditing our New Hire training program, I made improvements through:</p><ul><li>Senior level participation and buy-in</li><li>Pitching a new onboarding tool</li><li>Updating the training <a href="http://deck" rel="noopener noreferrer" target="_blank">deck</a></li></ul>',
        ),
        date: accomplishmentDate,
      },
      [laura, jamal, colin],
      accomplishmentDate,
    );
    await addReactions(accomplishment, [maya, jamal], Emoji.ROCKET);
    await accomplishment.addReaction(jamal, Emoji.HUNDRED);

    const comment = await accomplishment.addComment(
      jamal,
      'Your proactive approach, along with your clear pitch for a new onboarding tool and the streamlined update of the training deck was excellent. Thank you for all of your hard work!',
      accomplishmentDate,
    );
    await comment.addReaction(maya, Emoji.HEART);

    await accomplishment.addFeedback(
      colin,
      {
        strength: {
          text: 'Excellent work on finalizing the updates to the New Hire training! I really like the way you got feedback from a variety of people when making the updates. This is a big win for future hires.',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
  }

  private async setupGoals() {
    const goals = this.config.goals;
    const { lisa, maya } = this.config.users;
    const goal1 = await lisa.createGoal({
      title: 'Identify tool for calendar management',
      content: `• Conduct market research and schedule >5 demos
• Create proposal and share with leadership team for approval
• Get approval from partner teams prior to tool implementation`,
      isPublic: true,
      parent: goals.operationalEfficiency.token,
    });
    await goal1.update(lisa, {
      state: GoalState.ON_TRACK,
    });

    const goal2 = await lisa.createGoal({
      title: 'Suggest 1 new Journal entry for a peer each week',
      content: `I want to be better at recognizing my peers for their work, so I am committing to suggesting 1 journal entry for a peer every week.`,
      isPublic: true,
      parent: goals.cultureOfFeedback.token,
    });
    await goal2.update(lisa, { state: GoalState.OFF_TRACK });
    await goal2.addComment(
      maya,
      `Looks like you’ve fallen behind the last couple of weeks. If possible, can you prioritize this for next week? I’ll add this to our next 1:1 conversation agenda to talk through it live. 

      In the meantime, maybe consider if there is something more tangible that you want to update this goal to?`,
    );

    await lisa.createGoal({
      title: 'Complete project management training',
      content: `There’s a free 3-hour course on Project Management that I’m interested in completing. It’s free and comes with a certificate at the end!`,
      isPublic: true,
      parent: goals.growth.token,
    });
  }
}
