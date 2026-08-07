import { LoginOutlined } from '@ant-design/icons';
import { Typography } from 'antd';
import * as React from 'react';
import { Link } from 'react-router-dom';

export const Login: React.FC = () => {
  return (
    <Link to="/auth/login">
      <Typography.Title level={5} style={{ color: 'white', cursor: 'pointer' }}>
        <LoginOutlined style={{ marginRight: '5px' }} />
        Sign In
      </Typography.Title>
    </Link>
  );
};
