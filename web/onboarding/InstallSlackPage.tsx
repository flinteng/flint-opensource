import { Logo } from '@web/app/Logo/Logo';
import { IF_MOBILE, useResponsive } from '@web/app/responsive';
import useFetch from '@web/common/useFetch';
import { Center, Spacer } from '@web/components/layout';
import { Button, Typography } from 'antd';
import * as React from 'react';
import styled from 'styled-components';

import SlackLogoUrl from './slack.png';

const InstallSlackPage: React.FC = () => {
  const { data: installSlackUrl } = useFetch<{ url: string }>('/slack/install');
  const { isMobile } = useResponsive();

  if (!installSlackUrl) {
    return null;
  }

  return (
    <PageContainer>
      <Spacer size={!isMobile ? 100 : 0} />
      <Center>
        <PagePane>
          <Logo />
          <Spacer size={20} />
          <Typography.Title level={5}>Welcome!</Typography.Title>
          <Typography.Text>
            Get started by adding Flint to your Slack workspace
          </Typography.Text>
          <Spacer size={20} />
          <a href={installSlackUrl.url}>
            <Button type="default" icon={<SlackLogo />}>
              <Typography.Title level={5}>Add to Slack</Typography.Title>
            </Button>
          </a>
          <Spacer size={40} />
        </PagePane>
      </Center>
    </PageContainer>
  );
};

const PageContainer = styled.div`
  background: white;
  height: 100vh;

  ${IF_MOBILE} {
    background: white;
  }
`;

const PagePane = styled.section`
  width: 700px;
  padding: 30px;
  display: flex;
  flex-direction: column;
  align-items: center;

  .ant-btn {
    width: 250px;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;

    h5 {
      margin: 0;
    }
  }

  ${IF_MOBILE} {
    box-shadow: none;
    border: 0;
  }
`;

const SlackLogo = styled.img.attrs({ src: SlackLogoUrl })`
  width: 20px;
  height: 20px;
  margin-right: 10px;
`;

export default InstallSlackPage;
