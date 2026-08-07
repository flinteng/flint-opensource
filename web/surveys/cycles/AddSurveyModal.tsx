import { createSurvey } from '@client/SurveyCyclesClient';
import { IGoalList } from '@shared/goals';
import { ISurveyCycle } from '@shared/surveys';
import { Column, Row } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { Checkbox, Form, Input, Modal, message } from 'antd';
import React from 'react';
import styled from 'styled-components';

interface Props {
  onCancel: () => void;
  onAdd: (survey: ISurveyCycle) => void;
}

export const AddSurveyModal: React.FC<Props> = ({ onAdd, onCancel }) => {
  const [form] = Form.useForm<IGoalList>();
  const [isSaving, setIsSaving] = React.useState(false);
  const [name, setName] = React.useState('');
  const [anonymous, setAnonymous] = React.useState(false);

  const handleSave = async () => {
    if (!name?.trim() || isSaving) {
      return;
    }

    setIsSaving(true);
    try {
      const survey = await createSurvey(name.trim(), anonymous);
      void message.success('Success');
      onAdd(survey);
    } catch (error) {
      void message.error('Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsSaving(false);
    form.resetFields();
  };

  return (
    <Modal
      title="Add Survey"
      open={true}
      onOk={() => {
        void handleSave();
      }}
      afterClose={handleClose}
      confirmLoading={isSaving}
      onCancel={onCancel}
      width="400px"
      okText="Add"
      okButtonProps={{
        disabled: !name?.trim(),
      }}
    >
      <Column gap={12}>
        <FormElement>
          <Text>Name</Text>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
            autoFocus
          />
        </FormElement>
        <FormElement>
          <Row gap={6}>
            <Checkbox
              checked={anonymous}
              onChange={() => {
                setAnonymous(!anonymous);
              }}
            />{' '}
            <Text>Survey responses are anonymous</Text>
          </Row>
        </FormElement>
      </Column>
    </Modal>
  );
};

const FormElement = styled(Column)`
  gap: 6px;
  max-width: 600px;
`;
