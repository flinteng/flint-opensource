import html2markdown from '@backend/common/html2markdown';
import { addDays } from 'date-fns';

import { Emoji } from './emoji';
import { SandboxData } from './sandbox.service';

export class SandboxCarmen {
  constructor(private readonly config: SandboxData) {}

  async setup() {
    await this.setupAccomplishment();
  }

  private async setupAccomplishment() {
    const { carmen, laura, maya, marshall, malcolm } = this.config.users;
    await carmen.createAccomplishment(
      {
        title:
          'Spearheaded the launch of InnovateXcel and brought the product to market',
        descriptionMarkdown: html2markdown.translate(
          html2markdown.translate(
            '<p>Brought together various stakeholders to ideate, execute, and deliver on project InnovateXcel. Led weekly vision sessions, ensured consistent alignment of teams, and acted as the sponsor for this programming from Q1-Q3.</p><ul><li>Collaboration: Aligned product strategy across teams for a seamless market launch.</li><li>Market Entry: Devised a comprehensive market strategy for rapid acceptance.</li></ul>',
          ),
        ),
      },
      [laura, maya, marshall, malcolm],
    );
  }

  async setupReflections() {
    const {
      organization,
      creationDate,
      users: { carmen, maya },
    } = this.config;
    await organization.triggerReflection(
      carmen,
      addDays(creationDate, -28),
      creationDate,
    );
    const mayaReflections = await carmen.listReflections(maya);
    if (mayaReflections.length !== 1) {
      throw new Error('Unexpected sandbox reflection state');
    }
    const draftReflection = mayaReflections[0];
    const sharedReflection = await carmen.updateReflection(
      draftReflection,
      {
        privateNote: html2markdown.translate(
          `<ul><li>Maya has been getting great feedback, especially from senior partners</li><li>Consider recommending Sidney as a mentor if they are looking for suggestions</li></ul>`,
        ),
        draft: false,
        textContext: '',
        tags: [],
      },
      {
        expectations: `You've really stepped up in leading your projects and working with the team. Your push for better data security has not only helped our customers but also got people talking across the company about how we handle data internally. And the way you handled the cross-functional team during onboarding shows you're making a positive impact on how we work together and develop our skills. Great job!`,
        progress: `Ensure you consistently share documentation and information within the team, like Colin and Marshall called out. Consider putting yourself in their shoes and anticipating the questions they may ask to best support their needs. Continue to proactively engage with stakeholders from other teams, particularly the Inclusion and Diversity team, and exploring opportunities to collaborate with others when you can.`,
        additionalThoughts: `It may be a good idea to consider finding you a mentor within the company. Is there anyone specific on your list you'd like to connect with? Or maybe there are particular skills you're keen on getting mentorship for? I'm also happy to make a recommendation on potential matches.`,
      },
    );

    await sharedReflection.expectationsResponse.addReaction(
      maya,
      Emoji.CAT_HEART_EYES,
    );
    await sharedReflection.progressResponse.addReaction(
      maya,
      Emoji.CHECKMARK_BUTTON,
    );
    await sharedReflection.additionalThoughtsResponse.addComment(
      maya,
      `<p>This is a great idea! I've been considering reaching out to Sidney about a mentorship, and would love an introduction. What do you think?</p>`,
    );
  }
}
