import { InfoCircleOutlined } from '@ant-design/icons';
import { addQuestion, updateQuestion } from '@client/QuestionSetsClient';
import { QuestionType, QuestionTypeLabels } from '@shared/QuestionType';
import { IQuestionSet } from '@shared/questionSets';
import {
  IMultipleChoiceQuestion,
  IQuestion,
  IRatingQuestion,
  QuestionToken,
  isMultipleChoiceQuestion,
  isRatingQuestion,
} from '@shared/questions';
import { RatingScale } from '@shared/rating_scales';
import { ProductName, productDetails } from '@shared/reflections';
import { Column, Row, Spacer } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { CollapsableSection } from '@web/goals/CollapsableSection';
import {
  Checkbox,
  Input,
  Modal,
  Select,
  Tooltip,
  Typography,
  message,
} from 'antd';
import TextArea from 'antd/es/input/TextArea';
import { sortBy, times } from 'lodash';
import React, { useState } from 'react';

interface Props {
  onCancel: () => void;
  onUpdate: () => void;
  open: boolean;
  questionSet: IQuestionSet;
  question?: IQuestion;
  readonly?: boolean;
  questionTypes?: QuestionType[];
  counterpartQuestions?: IQuestion[];
  selfReflectionProductName?: ProductName;
  managerReviewProductName?: ProductName;
}

const OptionLabels = {
  [QuestionType.OPEN_ENDED]: `${
    QuestionTypeLabels[QuestionType.OPEN_ENDED]
  } question`,
  [QuestionType.RATING]: `${QuestionTypeLabels[QuestionType.RATING]} question`,
  [QuestionType.MULTIPLE_CHOICE]: `${
    QuestionTypeLabels[QuestionType.MULTIPLE_CHOICE]
  } question`,
  [QuestionType.LABEL]: QuestionTypeLabels[QuestionType.LABEL],
};

export const EditQuestionModal: React.FC<Props> = ({
  onUpdate,
  onCancel,
  open,
  questionSet,
  question,
  readonly,
  questionTypes = [
    QuestionType.OPEN_ENDED,
    QuestionType.RATING,
    QuestionType.MULTIPLE_CHOICE,
    QuestionType.LABEL,
  ],
  counterpartQuestions = [],
  selfReflectionProductName = ProductName.REFLECTION,
  managerReviewProductName = ProductName.REVIEW,
}) => {
  const [scaleLabels, setScaleLabels] = useState(
    question?.type === QuestionType.RATING ||
      question?.type === QuestionType.MULTIPLE_CHOICE
      ? flattenScale(question)
      : {},
  );
  const [text, setText] = useState(question?.text ?? '');
  const [type, setType] = useState(question?.type ?? questionTypes[0]);
  const [isSaving, setIsSaving] = React.useState(false);
  const [required, setRequired] = React.useState(
    question ? question.required : false,
  );

  // Validate that the counterpartQuestionToken references an existing question
  // If the counterpart question was deleted, treat it as None
  const validCounterpartToken = React.useMemo(() => {
    if (!question?.counterpartQuestionToken) {
      return undefined;
    }
    // Check if the counterpart question exists in the available list
    const exists = counterpartQuestions.some(
      (q) => q.token === question.counterpartQuestionToken,
    );
    return exists ? question.counterpartQuestionToken : undefined;
  }, [question?.counterpartQuestionToken, counterpartQuestions]);

  const [counterpartQuestionToken, setCounterpartQuestionToken] =
    React.useState<QuestionToken | undefined>(validCounterpartToken);

  const handleOk = async () => {
    setIsSaving(true);

    try {
      const questionAttributes: Partial<IQuestion> = {
        text: text?.trim(),
        type,
        scale: createScale(type, scaleLabels),
        required,
        counterpartQuestionToken,
      };
      const error = validateQuestion(questionAttributes);
      if (error) {
        void message.error(error);
        return;
      }

      if (question) {
        await updateQuestion(
          questionSet.token,
          question.token,
          questionAttributes,
        );
      } else {
        await addQuestion(questionSet.token, questionAttributes);
      }

      void message.success('Success');
      onUpdate();
    } catch (error) {
      console.log(error);
      void message.error('Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsSaving(false);
    setCounterpartQuestionToken(undefined);
  };

  return (
    <Modal
      title={
        readonly ? 'View Question' : question ? 'Edit Question' : 'Add Question'
      }
      open={open}
      onOk={() => {
        void handleOk();
      }}
      okButtonProps={{
        disabled: readonly,
      }}
      afterClose={handleClose}
      confirmLoading={isSaving}
      onCancel={onCancel}
      width="600px"
    >
      <Column>
        {questionTypes.length === 1 ? null : !question ? (
          <Select
            disabled={isSaving}
            value={type}
            onChange={(newType) => {
              setType(newType);
            }}
            style={{ width: 220 }}
          >
            {questionTypes.map((section) => (
              <Select.Option key={section} value={section}>
                {OptionLabels[section]}
              </Select.Option>
            ))}
          </Select>
        ) : type ? (
          <Text style={{ fontWeight: 500 }}>{OptionLabels[type]}</Text>
        ) : null}
        <Spacer size={18} />
        <Column>
          <Text>{type === QuestionType.LABEL ? `Text` : `Question Text`}</Text>
          <TextArea
            autoSize
            disabled={isSaving || readonly}
            autoFocus
            value={text}
            onChange={(e) => {
              setText(e.currentTarget.value);
            }}
          />
        </Column>
        <Spacer size={18} />
        {(type === QuestionType.RATING ||
          type === QuestionType.MULTIPLE_CHOICE) && (
          <>
            <Typography.Title level={5}>Responses</Typography.Title>
            <Column gap={12}>
              {times(5).map((index) => (
                <Input
                  key={`scale_label_${index + 1}`}
                  prefix={type === QuestionType.RATING ? `${index + 1}.` : ``}
                  disabled={isSaving || readonly}
                  value={scaleLabels[`scaleLabel${index + 1}`]}
                  onChange={(e) => {
                    const label = e.currentTarget.value;
                    setScaleLabels((labels) => {
                      return {
                        ...labels,
                        [`scaleLabel${index + 1}`]: label,
                      };
                    });
                  }}
                />
              ))}
            </Column>
          </>
        )}
        <Spacer size={12} />
        {![QuestionType.LABEL].includes(type) ? (
          <Row gap={6}>
            <Checkbox
              checked={required}
              onChange={() => {
                setRequired(!required);
              }}
              disabled={readonly}
            />
            <Text>Required</Text>
          </Row>
        ) : undefined}
        {counterpartQuestions &&
          counterpartQuestions.length > 0 &&
          ![QuestionType.LABEL].includes(type) && (
            <>
              <Spacer size={12} />
              <CollapsableSection
                title="Additional Configuration"
                startExpanded={!!counterpartQuestionToken}
              >
                <Spacer size={12} />
                <Column gap={6}>
                  <Text>
                    Counterpart Question{' '}
                    <Tooltip
                      title={`Select a question from the self ${
                        productDetails(selfReflectionProductName).lowerCase
                      } that corresponds to this manager ${
                        productDetails(managerReviewProductName).lowerCase
                      } question. The employee's response will be displayed to the manager when completing this question.`}
                    >
                      <InfoCircleOutlined />
                    </Tooltip>
                  </Text>
                  <Select
                    disabled={isSaving || readonly}
                    value={counterpartQuestionToken}
                    onChange={(newToken) => {
                      setCounterpartQuestionToken(newToken);
                    }}
                    placeholder="No counterpart question"
                    defaultValue={null}
                  >
                    <Select.Option value={null}>None</Select.Option>
                    {counterpartQuestions
                      .filter(
                        (question) =>
                          ![QuestionType.LABEL].includes(question.type),
                      )
                      .map((q) => (
                        <Select.Option key={q.token} value={q.token}>
                          {q.text}
                        </Select.Option>
                      ))}
                  </Select>
                </Column>
                <Spacer size={12} />
              </CollapsableSection>
            </>
          )}
      </Column>
    </Modal>
  );
};

interface IScaleLabels {
  scaleLabel1?: string;
  scaleLabel2?: string;
  scaleLabel3?: string;
  scaleLabel4?: string;
  scaleLabel5?: string;
}

const flattenScale = (
  question: IRatingQuestion | IMultipleChoiceQuestion,
): IScaleLabels => {
  const sortedScale = sortBy(question?.scale ?? [], 'value');
  if (isRatingQuestion(question) || isMultipleChoiceQuestion(question)) {
    return {
      scaleLabel1: sortedScale[0]?.label,
      scaleLabel2: sortedScale[1]?.label,
      scaleLabel3: sortedScale[2]?.label,
      scaleLabel4: sortedScale[3]?.label,
      scaleLabel5: sortedScale[4]?.label,
    };
  }
  return {};
};

const createScale = (
  type: QuestionType,
  scaleLabels: IScaleLabels,
): RatingScale | undefined => {
  if (type !== QuestionType.RATING && type !== QuestionType.MULTIPLE_CHOICE) {
    return undefined;
  }

  const scale: RatingScale = [];
  if (scaleLabels.scaleLabel1?.trim()) {
    scale.push({
      value: scale.length + 1,
      label: scaleLabels.scaleLabel1,
    });
  }
  if (scaleLabels.scaleLabel2?.trim()) {
    scale.push({
      value: scale.length + 1,
      label: scaleLabels.scaleLabel2,
    });
  }
  if (scaleLabels.scaleLabel3?.trim()) {
    scale.push({
      value: scale.length + 1,
      label: scaleLabels.scaleLabel3,
    });
  }
  if (scaleLabels.scaleLabel4?.trim()) {
    scale.push({
      value: scale.length + 1,
      label: scaleLabels.scaleLabel4,
    });
  }
  if (scaleLabels.scaleLabel5?.trim()) {
    scale.push({
      value: scale.length + 1,
      label: scaleLabels.scaleLabel5,
    });
  }
  return scale;
};

const validateQuestion = (question: Partial<IQuestion>) => {
  if (!question.text) {
    return 'Question text is required';
  }

  if (
    question.type === QuestionType.RATING ||
    question.type === QuestionType.MULTIPLE_CHOICE
  ) {
    if (question.scale.length < 1) {
      return 'At least one response is required';
    }
  }
};
