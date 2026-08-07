/* eslint-disable @typescript-eslint/no-unnecessary-boolean-literal-compare */
import {
  Feature,
  IFeatureDetailsResponse,
  IFeatureOverride,
  IFeatureValue,
  IUpdateFeatureOverridesRequest,
} from '@shared/features';
import { IOrganization } from '@shared/types';
import { patch } from '@web/common/api';
import { IS_PRODUCTION } from '@web/common/const';
import { useApi } from '@web/common/useApi';
import { useModalConfirm } from '@web/common/useModalConfirm';
import { Column } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { Button, Form, Select, message } from 'antd';
import React from 'react';

const { Option } = Select;

interface Props {
  organization: IOrganization;
}

export const OrganizationFeatureFlags: React.FC<Props> = ({ organization }) => {
  const { confirm, contextHolder } = useModalConfirm();
  const { data: flagDetails, mutate: reloadFlags } =
    useApi<IFeatureDetailsResponse>(
      `/features/organization/${organization.token}`,
    );
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = React.useState(false);

  if (!flagDetails) {
    return null;
  }

  const initialValues = (
    Object.keys(flagDetails.featureDefaults) as Feature[]
  ).reduce((initial, feature) => {
    initial[feature] =
      JSON.stringify(flagDetails.featureOverrides[feature]?.booleanValue) ??
      'default';
    return initial;
  }, {});

  const onFinish = async (values: Record<Feature, string>) => {
    const changes: Array<Partial<IFeatureOverride>> = [];
    for (const feature of Object.values(Feature)) {
      if (initialValues[feature] !== values[feature]) {
        changes.push({
          feature,
          entityToken: organization.token,
          booleanValue:
            values[feature] === 'default'
              ? undefined
              : JSON.parse(values[feature]),
        });
      }
    }

    if (changes.length === 0) {
      return;
    }
    const confirmed = await confirm(
      <UpdateConfirmation organization={organization} changes={changes} />,
    );
    if (!confirmed) {
      return;
    }

    setIsSaving(true);
    const body: IUpdateFeatureOverridesRequest = {
      overrides: changes,
    };
    try {
      await patch<IUpdateFeatureOverridesRequest>(
        `/internal/organization/${organization.token}/features`,
        body,
      );
      await reloadFlags();
      void message.success('Successfully updated feature flags');
    } catch (error) {
      void message.error('Failed to update feature flags');
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <Form
      form={form}
      initialValues={initialValues}
      name="basic"
      onFinish={onFinish}
      disabled={isSaving}
    >
      {(Object.keys(flagDetails.featureDefaults) as Feature[]).map(
        (feature) => (
          <FeatureFlagItem
            key={feature}
            flagName={feature}
            defaultValue={flagDetails.featureDefaults[feature]}
          />
        ),
      )}
      <Form.Item>
        <Button type="primary" htmlType="submit">
          Update
        </Button>
      </Form.Item>
      {contextHolder}
    </Form>
  );
};

interface FeatureFlagItemProps {
  flagName: Feature;
  defaultValue: IFeatureValue;
}
export const FeatureFlagItem: React.FC<FeatureFlagItemProps> = ({
  flagName,
  defaultValue,
}) => {
  return (
    <Form.Item label={flagName} name={flagName}>
      {defaultValue.booleanValue !== undefined ? (
        <Select>
          <Option value="true">true</Option>
          <Option value="false">false</Option>
          <Option value="default">
            Default ({`${defaultValue.booleanValue}`})
          </Option>
        </Select>
      ) : (
        <></>
      )}
    </Form.Item>
  );
};

const UpdateConfirmation: React.FC<{
  organization: IOrganization;
  changes: Array<Partial<IFeatureOverride>>;
}> = ({ organization, changes }) => {
  return (
    <Column gap={12}>
      <Text>
        Please confirm that you wish to update the following feature flags for{' '}
        <strong>{organization.name}</strong>:
      </Text>
      <ul style={{ margin: 0, paddingLeft: 20 }}>
        {changes.map((change) => (
          <li key={change.feature}>
            {change.feature} ={' '}
            {change.booleanValue === true
              ? 'true'
              : change.booleanValue === false
              ? 'false'
              : 'Default (false)'}
          </li>
        ))}
      </ul>
      {IS_PRODUCTION && (
        <Text style={{ color: 'red', textAlign: 'center', fontWeight: 'bold' }}>
          🚨🚨🚨 THIS IS PRODUCTION 🚨🚨🚨
        </Text>
      )}
    </Column>
  );
};
