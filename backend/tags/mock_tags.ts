import { ITagGroup } from '@shared/tags';

const valuesGroup: ITagGroup = {
  token: 'tgg_values',
  name: 'Company Values',
  tags: [
    {
      token: 'tg_value_teamwork',
      label: 'Teamwork',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_accountability',
      label: 'Accountability',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_courage',
      label: 'Courage',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_innovation',
      label: 'Innovation',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_curiosity',
      label: 'Curiosity',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_perserverance',
      label: 'Perserverance',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_creativity',
      label: 'Creativity',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
  ],
};

const ratingsGroup: ITagGroup = {
  token: 'tgg_ratings',
  name: 'Ratings',
  tags: [
    {
      token: 'tg_exceeds_expectations',
      label: 'Exceeds Expectations',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_meets_expectations',
      label: 'Meets Expectations',
      position: 1,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_below_expectations',
      label: 'Below Expectations',
      position: 2,
      description: '',
      createdDate: new Date(),
    },
  ],
};

const l5CompetenciesGroup: ITagGroup = {
  token: 'tgg_l5_competencies',
  name: 'Level 5 Competencies',
  tags: [
    {
      token: 'tg_scope_impact',
      label: 'L5 Scope & Impact',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_technical_expertise',
      label: 'L5 Technical Expertise',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_teamwork',
      label: 'L5 Teamwork',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
    {
      token: 'tg_leadership',
      label: 'L5 Leadership',
      position: 0,
      description: '',
      createdDate: new Date(),
    },
  ],
};

export const mockGroups = [valuesGroup, ratingsGroup, l5CompetenciesGroup];
