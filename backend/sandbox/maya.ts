import html2markdown from '@backend/common/html2markdown';
import { GoalState } from '@shared/goals';
import { FeedbackVisibility } from '@shared/types';
import { addDays } from 'date-fns';

import { Emoji } from './emoji';
import { addReactions } from './reaction';
import { SandboxData } from './sandbox.service';

export class SandboxMaya {
  constructor(private readonly config: SandboxData) {}

  async setup() {
    await this.setupAccomplishmentOne();
    await this.setupAccomplishmentTwo();
    await this.setupAccomplishmentThree();
    await this.setupAccomplishmentFour();
    await this.setupGoals();
  }

  async setupReflections() {
    const {
      organization,
      creationDate,
      users: { maya, lisa },
    } = this.config;
    await organization.triggerReflection(
      maya,
      addDays(creationDate, -28),
      creationDate,
    );
    const lisaReflections = await maya.listReflections(lisa);
    if (lisaReflections.length !== 1) {
      throw new Error('Unexpected sandbox reflection state');
    }
    const draftReflection = lisaReflections[0];
    const sharedReflection = await maya.updateReflection(
      draftReflection,
      {
        privateNote: html2markdown.translate(
          `<ul><li>Lisa's onboarding well and taking initiative</li><li>Continue to give her opportunities to gain visibility</li><li>She's going to have a lot of impact on data initiatives</li></ul>`,
        ),
        draft: false,
        textContext: '',
        tags: [],
      },
      {
        expectations: `You're doing great since joining the team! I've been impressed with your ability to take on new tasks and drive towards solutions, especially when you have limited context. Between the feedback from Colin and Jamal, it's clear that the work you're doing is high quality, and will continue to have a cross-functional impact.\n\nSpecifically, your focus on collaboration has been a huge asset to the team. I was impressed with your approach to the New Hire training updates and how you sought feedback from a variety of people, and think it's something you can continue to help our team level up on.`,
        progress: `First, I'd like you to focus on taking in everything you can as you continue to onboard into this role. Keep asking questions, meeting new team members, and gaining context on how we support the organization's success. There will be plenty of projects to dive into when you're ready!\n\nThe other thing I'd like you to focus on is sharing knowledge with your peers. There were a couple of pieces of feedback that encouraged you to share your knowledge and insights with the team. It's important to clearly communicate information to others, to ensure everyone is on the same page. Consider different ways to share knowledge - can you take advantage of times when people are together, such as during team meetings?`,
        additionalThoughts: `If there is anything I can do to help you get more comfortable on the team, let me know! You're doing a great job so far.`,
      },
    );

    await sharedReflection.expectationsResponse.addReaction(
      lisa,
      Emoji.HUNDRED,
    );
    await sharedReflection.expectationsResponse.addReaction(lisa, Emoji.DIZZY);
    await sharedReflection.progressResponse.addComment(
      lisa,
      `Thank you for this advice- I'll work on communicating more intentionally with the team and finding opportunities to share what I've learned.`,
    );
    await sharedReflection.additionalThoughtsResponse.addReaction(
      lisa,
      Emoji.PRAISE_HANDS,
    );
  }

  private async setupAccomplishmentFour() {
    const { maya, colin, carmen, laura, malcolm, jamal } = this.config.users;
    const accomplishmentDate = addDays(this.config.creationDate, -1);

    const accomplishment = await maya.createAccomplishment(
      {
        title: 'Improved security of sensitive user data',
        descriptionMarkdown: html2markdown.translate(
          html2markdown.translate(
            '<p>I led a cross-functional team to effectively reinforce the security of our systems, particularly in safeguarding sensitive user data.</p><p>Key improvements from this effort include:</p><ul><li>Faster penetration testing</li><li>Strengthened data encryption</li><li>More transparent access controls</li><li>Adherence with compliance standards</li></ul>',
          ),
        ),
        date: accomplishmentDate,
      },
      [colin, carmen, laura, malcolm, jamal],
      accomplishmentDate,
    );
    await accomplishment.addReaction(malcolm, Emoji.HUNDRED);
    await accomplishment.addReaction(malcolm, Emoji.PARTY_POPPER);

    await accomplishment.addFeedback(
      malcolm,
      {
        strength: {
          text: 'This is a big win for our customers. Thanks for always keeping their interests top of mind!',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
  }

  private async setupAccomplishmentThree() {
    const { maya, carmen, laura, colin, malcolm, jamal } = this.config.users;
    const accomplishmentDate = addDays(this.config.creationDate, -9);

    const accomplishment = await maya.createAccomplishment(
      {
        title: 'Analyzed user tracking issues',
        descriptionMarkdown: html2markdown.translate(
          '<p>The <a href="https://docs.google.com/document/" rel="noopener noreferrer" target="_blank">User Tracking Issues</a> exercise involved a thorough assessment of user challenges and inconsistencies related to tracking. My work highlighted the complexities of monitoring and assessing user behavior across different digital platforms.</p><p><br /></p><p>The main areas of focus for this exercise were:</p><ul><li>Data Discrepancies</li><li>User Privacy</li><li>Technical Challenges</li><li>Future Outlook</li></ul>',
        ),
        date: accomplishmentDate,
      },
      [colin, carmen, laura, malcolm, jamal],
      accomplishmentDate,
    );
    await addReactions(accomplishment, [maya, carmen, colin], Emoji.GOLD_MEDAL);
    await addReactions(accomplishment, [carmen, colin], Emoji.INPUT_NUMBERS);
    await accomplishment.addReaction(carmen, Emoji.FIRE);
    await accomplishment.addReaction(carmen, Emoji.HEART_EYES);

    const comment = await accomplishment.addComment(
      carmen,
      'Where can we see the raw data?',
      accomplishmentDate,
    );
    await comment.addReaction(jamal, Emoji.PLUS);

    await accomplishment.addComment(
      colin,
      'This is going to be such an impactful initiative! Thank you for your hard work here!',
      accomplishmentDate,
    );

    await accomplishment.addComment(
      maya,
      'Check out the raw data here: https://docs.google.com/document/',
      accomplishmentDate,
    );

    const { opportunity } = await accomplishment.addFeedback(
      jamal,
      {
        opportunity: {
          text: 'It would be great for you to always attach documentation so that we can easily access it.',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
    await opportunity.addReaction(maya, Emoji.FOLDED_HANDS);
    await opportunity.addComment(maya, 'Great call out!', accomplishmentDate);
  }

  private async setupAccomplishmentTwo() {
    const { maya, carmen, laura, marshall, colin } = this.config.users;
    const accomplishmentDate = addDays(this.config.creationDate, -15);

    const accomplishment = await maya.createAccomplishment(
      {
        title: 'Finalized materials for new team member onboarding',
        descriptionMarkdown: html2markdown.translate(
          '<p>Partnered with Marshall to establish foundational documentation to welcome our new team member, Lisa. This onboarding process was designed to ensure a smooth transition for Lisa and to help her quickly integrate into the team and understand her role and responsibilities.</p><ul><li><a href="http://Team vision" rel="noopener noreferrer" target="_blank">Team vision</a></li><li><a href="http://OKR doc" rel="noopener noreferrer" target="_blank">OKR doc</a></li><li><a href="http://Laura\'s onboarding doc" rel="noopener noreferrer" target="_blank">Lisa\'s onboarding doc</a></li></ul>',
        ),
        date: accomplishmentDate,
      },
      [laura, colin, marshall, carmen],
      accomplishmentDate,
    );
    await addReactions(accomplishment, [maya, carmen], Emoji.THUMBS_UP);
    await addReactions(accomplishment, [maya, marshall], Emoji.ROCKET);
    await addReactions(accomplishment, [maya, colin], Emoji.HUNDRED);
    await accomplishment.addReaction(colin, Emoji.STAR_STRUCK);

    const comment = await accomplishment.addComment(
      colin,
      `I can't wait to see this in action!`,
      accomplishmentDate,
    );
    await comment.addReaction(marshall, Emoji.HEART);
    await comment.addReaction(carmen, Emoji.HEART);

    await accomplishment.addComment(
      marshall,
      'It was great working with you on this project! Thank you for your collaboration here.',
      accomplishmentDate,
    );

    await accomplishment.addFeedback(
      carmen,
      {
        strength: {
          text: `Teaming up with Marshall to create documents for Lisa's onboarding was a fantastic move. I love the emphasis on making everyone feel welcomed and appreciated right from the beginning. Nice job!`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
        opportunity: {
          text: 'To make onboarding even better, think about adding interactive pieces to the mix. For next time, you could set up team-building activities, have informal virtual meetings with key people, and give your new team member a chance to dive into some hands-on team projects. That way, they can build stronger connections and get a better grasp of how things work around here.',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );

    await accomplishment.addFeedback(
      marshall,
      {
        opportunity: {
          text: `Next time, I'd love to get a standing update on the calendar so that we can keep everyone in the loop better. I think we did a good job, but if we are more intentional with communication, things will go even more smoothly.`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
  }

  private async setupAccomplishmentOne() {
    const { maya, carmen, laura, marshall, malcolm } = this.config.users;
    const accomplishmentDate = addDays(this.config.creationDate, -19);

    const accomplishment = await maya.createAccomplishment(
      {
        title: 'Implemented a cross-functional mentorship program',
        descriptionMarkdown: html2markdown.translate(
          '<p>I introduced a mentorship program directed at enhancing employee skills and productivity. We paired 4 experienced team members with 8 individual contributors who were seeking guidance and opportunities for growth. This program focused on providing opportunities for skill development, career advice, and increased success.</p><p><br /></p><p>Resource center: <a href="https://docs.google.com/document/" rel="noopener noreferrer" target="_blank">https://docs.google.com/document/</a></p>',
        ),
        date: accomplishmentDate,
      },
      [carmen, laura, marshall, malcolm],
      accomplishmentDate,
    );
    await accomplishment.addReaction(laura, Emoji.FLEX);
    await accomplishment.addReaction(carmen, Emoji.FLEX);
    await accomplishment.addReaction(laura, Emoji.DANCE);
    await accomplishment.addReaction(laura, Emoji.CLAP);

    const comment1 = await accomplishment.addComment(
      laura,
      `This was so much fun to participate in as a mentor! I can't wait for the next cohort, I would love to be involved again.`,
      accomplishmentDate,
    );
    await comment1.addReaction(carmen, '❤️');

    await accomplishment.addComment(
      carmen,
      `Is there anyone else you'd like to see involved as a mentor in the next cohort?`,
      accomplishmentDate,
    );
    await accomplishment.addComment(
      maya,
      `I know that Eric from Marketing wants to be in the next cohort as a mentor!`,
      accomplishmentDate,
    );

    await accomplishment.addFeedback(
      laura,
      {
        strength: {
          text: `This was such a cool initiative. Please let me know how I can help you facilitate the next cohort.`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
        opportunity: {
          text: `Don't be afraid to bring us in to help you earlier!`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
    const { opportunity } = await accomplishment.addFeedback(
      carmen,
      {
        strength: {
          text: `You should be really proud of what you have accomplished, this is going to impact more than just our team. Can't wait to watch this grow.`,
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
        opportunity: {
          text: 'Have you considered how you would bring in stakeholders from other teams to make this more impactful? What did you learn this time around, and what would you do differently?',
          visibility: FeedbackVisibility.RECEIVER_MANAGER,
        },
      },
      accomplishmentDate,
    );
    const comment = await opportunity.addComment(
      maya,
      `These are good questions- I'd like to get the Inclusion and Diversity team onboard for the next iteration as main stakeholders, so will reach out to Christina and their team soon. I think next time I would involve the mentors in creating the program more, and plan to lean more into that with the next cohort.`,
      accomplishmentDate,
    );
    await comment.addReaction(carmen, Emoji.FIRE);
    await comment.addReaction(carmen, Emoji.CLAP);
  }

  private async setupGoals() {
    const goals = this.config.goals;
    const { maya, carmen } = this.config.users;
    const goal1 = await maya.createGoal({
      title: 'Lead Tiger team for efficiency sprint',
      content: `• Automate ticketing request process
• Streamline ticket assignment workflows
• Create and execute training and resource updates
• Present updates to leadership team`,
      isPublic: true,
      parent: goals.operationalEfficiency.token,
    });
    await goal1.update(maya, {
      state: GoalState.ON_TRACK,
    });

    const goal2 = await maya.createGoal({
      title: 'Create a sustainable feedback cadence',
      content: `• Identify 1 stretch goal for each team member & ensure they input it into Flint
• Conduct monthly team member coaching sessions
• Exchange 2 pieces of feedback with each team member`,
      isPublic: true,
      parent: goals.cultureOfFeedback.token,
    });
    await goal2.update(maya, { state: GoalState.ON_TRACK });
    await goal2.addComment(
      carmen,
      'It’ll be interesting to see the kinds of impacts this has. How are the stretch goal conversations going?',
    );
    await goal2.addComment(
      maya,
      'The conversations have been great! I can see people getting motivated by the ideas, especially Lisa. I plan to set up follow up conversations with everyone next month.',
    );

    const goal3 = await maya.createGoal({
      title: 'Attend a professional conference as a speaker',
      content: `I’d love to get invited to speak at an innovation summit about what our Tiger teams are accomplishing and how the efforts are improving both the overall company’s efficiency and customer satisfaction scores`,
      isPublic: true,
      parent: goals.growth.token,
    });
    await goal3.update(maya, { state: GoalState.AT_RISK });
    await goal3.addComment(
      carmen,
      'What’s your blocker for finding a speaking gig? How can I support? Let’s talk about this in our next 1:1.',
    );
  }
}
