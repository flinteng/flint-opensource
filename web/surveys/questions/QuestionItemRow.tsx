import {
  CopyOutlined,
  DeleteOutlined,
  HolderOutlined,
} from '@ant-design/icons';
import { QuestionTypeLabels } from '@shared/QuestionType';
import { IQuestion } from '@shared/questions';
import { errorColor } from '@web/app/styles/ColorStyles';
import { StopPropagation } from '@web/components/StopPropagation';
import { Column, GrowingSpacer, Row, Spacer } from '@web/components/layout';
import { Header3, Small, Text } from '@web/components/typography';
import { Button, Popconfirm, Tag, Tooltip } from 'antd';
import * as React from 'react';
import styled from 'styled-components';

export const QuestionItemRow: React.FC<{
  question: IQuestion;
  onClick?: () => void;
  onClone?: () => void;
  onDelete?: () => void;
  position: number;
  draggable?: boolean;
  counterpartQuestion?: IQuestion;
}> = ({
  question,
  onClick,
  onClone,
  onDelete,
  position,
  draggable = true,
  counterpartQuestion,
}) => {
  return (
    <SortableRow
      style={{
        cursor: 'pointer',
        position: 'relative',
      }}
      onClick={() => {
        onClick?.();
      }}
    >
      {draggable && (
        <>
          <ItemDragAnchor>
            <DragAnchor className="drag-anchor" />
          </ItemDragAnchor>
          <Spacer size={12} />
        </>
      )}
      <ItemPosition>{position}</ItemPosition>
      <Spacer size={12} />
      <Tag style={{ width: 90, minWidth: 90, textAlign: 'center' }}>
        {QuestionTypeLabels[question.type]}
      </Tag>
      <Spacer size={6} />
      <Column style={{ flex: 1 }}>
        <ItemText>
          {question.text}{' '}
          {question.required && (
            <Tooltip title="Required">
              <ItemRequired>*</ItemRequired>
            </Tooltip>
          )}
        </ItemText>
        {counterpartQuestion && (
          <>
            <Spacer size={4} />
            <CounterpartText>{counterpartQuestion.text}</CounterpartText>
          </>
        )}
      </Column>
      <GrowingSpacer />
      {onClone && (
        <StopPropagation>
          <Popconfirm
            title="Do you want to clone this question?"
            onConfirm={() => {
              onClone?.();
            }}
          >
            <Button size="small" type="text">
              <CopyOutlined />
            </Button>
          </Popconfirm>
        </StopPropagation>
      )}
      {onDelete && (
        <StopPropagation>
          <Popconfirm
            title="Do you want to delete this question?"
            onConfirm={() => {
              onDelete?.();
            }}
          >
            <Button size="small" type="text">
              <DeleteOutlined />
            </Button>
          </Popconfirm>
        </StopPropagation>
      )}
    </SortableRow>
  );
};
const ItemPosition = styled(Small)`
  height: 20px;
  width: 20px;
  min-width: 20px;
  background: #888;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  margin: 2px 0;
`;
const ItemRequired = styled(Header3)`
  line-height: 24px;
  color: ${errorColor.string()};
  display: inline-block;
`;
const ItemText = styled(Text)`
  line-height: 24px;
  white-space: pre-wrap;
`;
const CounterpartText = styled(Small)`
  color: #888;
  line-height: 18px;
  font-size: 12px;
  white-space: pre-wrap;
`;
const ItemDragAnchor = styled(Column)`
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
`;
const DragAnchor = styled(HolderOutlined)`
  font-size: 18px;
  color: #888;
  cursor: grab;
`;
const SortableRow = styled(Row)`
  align-items: flex-start;
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;

  &:last-child {
    border-bottom: 0;
  }

  &:hover {
    ${DragAnchor} {
      cursor: grab;

      &:hover {
        color: #333;
      }
    }
  }
`;
