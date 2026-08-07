import html2markdown from '@backend/common/html2markdown';
import { GoalState } from '@shared/goals';
import { addDays } from 'date-fns';

import { SandboxData } from './sandbox.service';

export class SandboxColin {
  constructor(private readonly config: SandboxData) {}

  async setup() {
    await this.setupAccomplishmentOne();
    await this.setupAccomplishmentTwo();
    await this.setupGoals();
  }

  private async setupAccomplishmentOne() {
    const { colin, marshall, lisa, jamal } = this.config.users;

    const accomplishmentDate = addDays(this.config.creationDate, -3);
    await colin.createAccomplishment(
      {
        title: 'Designed the interface for the Star service',
        descriptionMarkdown: html2markdown.translate(
          '<ul><li>Clarified requirements with stakeholders</li><li>Designed the system to be consistent with other recent cloud platforms</li><li><a href="http://Document" rel="noopener noreferrer" target="_blank">Document</a></li></ul>',
        ),
        date: accomplishmentDate,
      },
      [marshall, lisa, jamal],
      accomplishmentDate,
    );
  }

  private async setupAccomplishmentTwo() {
    const { colin, jamal, maya } = this.config.users;
    const accomplishmentDate = addDays(this.config.creationDate, -9);

    await colin.createAccomplishment(
      {
        title: 'Implemented high-availability pipeline',
        descriptionMarkdown: html2markdown.translate(
          '<p>I spearheaded the design and implementation of a robust high-availability data pipeline. So far, this has resulted in 99.999% uptime.</p>',
        ),
        date: accomplishmentDate,
      },
      [jamal, maya],
      accomplishmentDate,
    );
  }

  private async setupGoals() {
    const goals = this.config.goals;
    const { colin, maya } = this.config.users;
    const goal1 = await colin.createGoal({
      title:
        "Decrease high-severity vulnerabilities in the company's web app by 50%",
      content: `• Achieve a 50% reduction in high-severity vulnerabilities through comprehensive scans
• Rank vulnerabilities by severity, tackling high-risk issues first.`,
      isPublic: true,
      parent: goals.operationalEfficiency.token,
    });
    await goal1.update(colin, {
      state: GoalState.ON_TRACK,
    });

    const goal2 = await colin.createGoal({
      title: 'Complete manager training',
      content: `In preparation for hiring a new team, I plan to participate in the May session of our company’s Leadership Training Academy.`,
      isPublic: true,
      parent: goals.growth.token,
    });
    await goal2.update(colin, { state: GoalState.ON_TRACK });
    await goal2.addComment(
      colin,
      `I’m signed up for the session in the afternoon of May 16th.`,
    );
    await goal2.addComment(maya, '👍');

    const goal3 = await colin.createGoal({
      title: 'Begin process to hire 2 new backend engineers',
      content: `• Partner with the Talent team to create a hiring plan
• Identify members of the hiring panel
• Draft new onboarding plan to share with Maya for review
• Launch job description on careers site`,
      isPublic: true,
      parent: goals.growth.token,
    });
    await goal3.update(colin, { state: GoalState.ON_TRACK });
  }
}
