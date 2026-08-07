import { join } from 'path';
import { DataSource } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

import { config } from './config';

export const connectionOptions: PostgresConnectionOptions = {
  type: 'postgres',
  host: config.postgresHost,
  port: 5432,
  username: config.postgresUsername,
  password: config.postgresPassword,
  database: config.postgresDatabase,
  logging: config.typeormLogging,
  entities: [join(__dirname, '**/*.entity.{ts,js}')],
  synchronize: false,
  migrations: [join(__dirname, '**/migrations/*.{ts,js}')],
};

const dataSource = new DataSource(connectionOptions);
export default dataSource;
