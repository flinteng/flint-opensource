import { createCycle } from '@client/ReviewCyclesClient';
import { IReviewCycle } from '@shared/review-cycles';
import { Column } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { Input, Modal, message } from 'antd';
import React from 'react';
import styled from 'styled-components';

interface Props {
  onCancel: () => void;
  onAdd: (survey: IReviewCycle) => void;
}

export const AddCycleModal: React.FC<Props> = ({ onAdd, onCancel }) => {
  const [isSaving, setIsSaving] = React.useState(false);
  const [name, setName] = React.useState('');

  const handleSave = async () => {
    if (!name?.trim() || isSaving) {
      return;
    }

    setIsSaving(true);
    try {
      const cycle = await createCycle(name.trim());
      void message.success('Success');
      onAdd(cycle);
    } catch (error) {
      void message.error('Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsSaving(false);
    setName('');
  };

  return (
    <Modal
      title="Add Cycle"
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
      </Column>
    </Modal>
  );
};

const FormElement = styled(Column)`
  gap: 6px;
  max-width: 600px;
`;
