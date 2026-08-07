import { Column } from '@web/components/layout';
import { Small, Text } from '@web/components/typography';
import { Button, Modal } from 'antd';
import React from 'react';

export const GetAlignedButton: React.FC<{
  ctaText: string;
  actionButtonText: string;
  onActionButtonClick: () => void;
}> = ({ ctaText, actionButtonText, onActionButtonClick }) => {
  const [open, setOpen] = React.useState(false);
  const openModal = () => {
    setOpen(true);
  };
  const closeModal = () => {
    setOpen(false);
  };

  const handleActionButtonClick = () => {
    onActionButtonClick();
    closeModal();
  };
  return (
    <Column>
      <Button style={{ maxWidth: '150px' }} size="small" onClick={openModal}>
        <Small>Get Aligned</Small>
      </Button>
      <Modal
        title="Get Aligned"
        open={open}
        onCancel={closeModal}
        onOk={closeModal}
        okText="Done"
        footer={() => null}
      >
        <Column>
          <Text>{ctaText}</Text>
          <Button onClick={handleActionButtonClick}>{actionButtonText}</Button>
        </Column>
      </Modal>
    </Column>
  );
};
