import { CloseOutlined } from '@ant-design/icons';
import { updateRelationship } from '@client/OneOnOnesClient';
import {
  DayOfWeek,
  IOneOnOneRelationship,
  ScheduleType,
} from '@shared/one-on-one';
import { complimentaryColor } from '@web/app/styles/ColorStyles';
import { SelectDateTime } from '@web/components/SelectDateTime';
import { Row, Spacer } from '@web/components/layout';
import { Text } from '@web/components/text';
import { Header2, TypographyCss } from '@web/components/typography';
import { Button, Radio, Select, message } from 'antd';
import { addWeeks, getDay } from 'date-fns';
import { times } from 'lodash';
import * as React from 'react';
import styled, { css } from 'styled-components';

export const SchedulingBanner: React.FC<{
  relationship: IOneOnOneRelationship;
  onChange: () => void;
  onClose?: () => void;
}> = ({ onChange, onClose, relationship }) => {
  const [schedule, setSchedule] = React.useState<ScheduleType>(
    relationship.scheduleUpdatedDate ? relationship.schedule : undefined,
  );
  const [nextDate, setNextDate] = React.useState<Date>(
    initialNextDate(relationship),
  );
  const [daysOfWeek, setDaysOfWeek] = React.useState(
    relationship.daysOfWeek ?? [getDay(nextDate)],
  );

  const handleSave = async () => {
    try {
      await updateRelationship(relationship.token, {
        schedule,
        startDate: nextDate,
        scheduleUpdatedDate: new Date(),
        daysOfWeek,
      });
      onChange();
      onClose?.();
      void message.success('Success');
    } catch (error) {
      void message.error('Error');
    }
  };
  const handleNextDateChanged = (newNextDate: Date) => {
    setNextDate(newNextDate);
    setDaysOfWeek([getDay(newNextDate)]);
  };

  const isScheduled = [
    ScheduleType.WEEKLY,
    ScheduleType.BIWEEKLY,
    ScheduleType.MULTIPLE_PER_WEEK,
  ].includes(schedule);

  return (
    <SchedulingBannerContainer>
      <Header2>Schedule this 1-on-1</Header2>
      <Text>
        By adding a schedule, participants will receive helpful reminders
        leading up to each 1-on-1
      </Text>
      <Spacer size={12} />
      <Row gap={6}>
        <Radio
          checked={isScheduled}
          onClick={
            isScheduled
              ? undefined
              : () => {
                  setSchedule(ScheduleType.BIWEEKLY);
                }
          }
        />
        <OptionText style={{ width: 100 }}>Next 1-on-1</OptionText>
        <Spacer size={6} />
        <SelectDateTime
          value={nextDate}
          onChange={handleNextDateChanged}
          disabled={schedule === ScheduleType.AD_HOC}
        />
      </Row>
      <Spacer size={6} />
      <Row gap={6}>
        <Spacer size={24} />
        <OptionText style={{ width: 100 }}>Repeats</OptionText>
        <Spacer size={6} />
        <Select
          value={isScheduled ? schedule : ScheduleType.BIWEEKLY}
          onChange={setSchedule}
          style={{ width: 180 }}
          disabled={schedule === ScheduleType.AD_HOC}
        >
          <Select.Option value={ScheduleType.MULTIPLE_PER_WEEK}>
            Multiple Per Week
          </Select.Option>
          <Select.Option value={ScheduleType.WEEKLY}>Weekly</Select.Option>
          <Select.Option value={ScheduleType.BIWEEKLY}>Biweekly</Select.Option>
        </Select>
        <Spacer size={6} />
        {schedule === ScheduleType.MULTIPLE_PER_WEEK && (
          <SelectDays value={daysOfWeek} onChange={setDaysOfWeek} />
        )}
      </Row>
      <Spacer size={6} />
      <Row gap={6}>
        <Radio
          checked={ScheduleType.AD_HOC === schedule}
          onClick={() => {
            setSchedule(ScheduleType.AD_HOC);
          }}
        />
        <OptionText>{"1-on-1's aren't regularly scheduled"}</OptionText>
      </Row>
      <Spacer size={18} />
      <Row gap={6}>
        <Button type="primary" onClick={handleSave} disabled={!schedule}>
          Save
        </Button>
      </Row>
      {onClose && (
        <CloseButton onClick={onClose}>
          <CloseOutlined />
        </CloseButton>
      )}
    </SchedulingBannerContainer>
  );
};

const DAY_OF_WEEK_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const SelectDays: React.FC<{
  value: DayOfWeek[];
  onChange: (newValue: DayOfWeek[]) => void;
}> = ({ value, onChange }) => {
  const handleDayClicked = (clickedDay: DayOfWeek) => {
    const isSelected = value.includes(clickedDay);
    if (isSelected) {
      const newValue = value.filter(
        (existingDay) => existingDay !== clickedDay,
      );
      onChange(newValue);
    } else {
      const newValue = [...value, clickedDay];
      onChange(newValue);
    }
  };

  return (
    <Row gap={12}>
      {times(7).map((day: DayOfWeek) => (
        <DayOption
          key={day}
          selected={value.includes(day)}
          onClick={() => {
            handleDayClicked(day);
          }}
        >
          {DAY_OF_WEEK_LABELS[day]}
        </DayOption>
      ))}
    </Row>
  );
};

const DayOption = styled.div<{ selected?: boolean }>`
  ${TypographyCss.Small};
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: white;
  border-radius: 12px;
  border: 1px solid #d9d9d9;
  cursor: pointer;

  ${(props) =>
    props.selected
      ? css`
          background: var(--primary-color);
          border-color: var(--primary-color);
          color: white;
        `
      : ''}
`;

const SchedulingBannerContainer = styled.section`
  display: flex;
  flex-direction: column;
  padding: 12px 18px;
  background: ${complimentaryColor.lighten(0.95)};
  border: 1px solid ${complimentaryColor.lighten(0.5)};
  border-radius: var(--default-border-radius);
  position: relative;
  top: -12px;

  a {
    text-decoration: underline;
    font-weight: bold;
  }

  .ant-picker {
    border-radius: var(--default-border-radius);
  }

  .ant-btn:disabled,
  .ant-picker-disabled,
  .ant-select-disabled .ant-select-selector {
    background: white !important;
  }
`;

const OptionText = styled(Text)`
  line-height: 32px;
`;

const CloseButton = styled(Button).attrs({ type: 'text' })`
  position: absolute;
  top: 6px;
  right: 6px;
`;

const initialNextDate = (relationship?: IOneOnOneRelationship) => {
  let initial: Date;
  const now = Date.now();
  if (
    [ScheduleType.WEEKLY, ScheduleType.BIWEEKLY].includes(relationship.schedule)
  ) {
    const weekIncrement = relationship.schedule === ScheduleType.WEEKLY ? 1 : 2;
    initial = new Date(relationship.startDate);
    while (initial.getTime() < now) {
      initial = addWeeks(initial, weekIncrement);
    }
  } else {
    initial = new Date();
    initial.setHours(9);
    initial.setMinutes(0);
    initial.setMilliseconds(0);
    return initial;
  }
  return initial;
};
