import { config as dotenvConfig } from 'dotenv';
import { clone } from 'lodash';

dotenvConfig();
if (process.env.NODE_ENV === 'development') {
  dotenvConfig({ path: `.env.local`, override: true });
}

const {
  POSTGRES_HOST,
  POSTGRES_USERNAME,
  POSTGRES_PASSWORD,
  POSTGRES_DATABASE,
  NODE_ENV,
  TYPEORM_LOGGING,
} = process.env;

interface IConfig {
  postgresHost: string;
  postgresUsername: string;
  postgresPassword: string;
  postgresDatabase: string;
  postgresConnectionString: string;
  typeormLogging: boolean;
  nodeEnv: string;
}

const nodeEnv = NODE_ENV;
const postgresHost = POSTGRES_HOST;
const postgresUsername = POSTGRES_USERNAME;
const postgresPassword = POSTGRES_PASSWORD;
const postgresDatabase =
  nodeEnv === 'testing' ? `${POSTGRES_DATABASE}_testing` : POSTGRES_DATABASE;
const postgresConnectionString = `postgres://${postgresUsername}:${postgresPassword}@${postgresHost}:5432/${postgresDatabase}`;
const typeormLogging = TYPEORM_LOGGING === 'true';

export const config: IConfig = {
  postgresHost,
  postgresUsername,
  postgresPassword,
  postgresDatabase,
  postgresConnectionString,
  typeormLogging,
  nodeEnv,
};

const displayConfig = clone(config);
displayConfig.postgresPassword = config.postgresPassword
  ? '**************'
  : '<not set>';
displayConfig.postgresConnectionString = `postgres://${postgresUsername}:${displayConfig.postgresPassword}@${postgresHost}:5432/${postgresDatabase}`;
console.log(displayConfig);
