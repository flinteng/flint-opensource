import { HomeOutlined } from '@ant-design/icons';
import { Pane } from '@web/components/Pane';
import { Button, Result } from 'antd';
import * as React from 'react';
import { Link } from 'react-router-dom';

import { PageContent } from './Page';

export const NotFoundPage: React.FC = () => {
  return (
    <PageContent>
      <Pane>
        <Result
          status={404}
          title="This page does not exist"
          extra={
            <Link to="/home">
              <Button>
                <HomeOutlined /> Return home
              </Button>
            </Link>
          }
        />
      </Pane>
    </PageContent>
  );
};
