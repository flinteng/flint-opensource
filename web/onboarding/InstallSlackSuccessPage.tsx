import { Logo } from '@web/app/Logo/Logo';
import { useResponsive } from '@web/app/responsive';
import useFetch from '@web/common/useFetch';
import { Center, Row, Spacer } from '@web/components/layout';
import { Typography } from 'antd';
import * as React from 'react';
import styled from 'styled-components';

import SlackLogoUrl from './slack.png';

const InstallSlackSuccessPage: React.FC = () => {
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
          <Typography.Title level={5}>Success!</Typography.Title>
          <Row>
            <SlackLogo />
            <Typography.Text>
              Flint has been sucessfully added to your Slack workspace.
            </Typography.Text>
          </Row>
        </PagePane>
      </Center>
    </PageContainer>
  );
};

const PageContainer = styled.div`
  background: white;
  height: 100vh;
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
`;

const SlackLogo = styled.img.attrs({ src: SlackLogoUrl })`
  width: 32px;
  height: 32px;
  margin-right: 20px;
`;

export default InstallSlackSuccessPage;
