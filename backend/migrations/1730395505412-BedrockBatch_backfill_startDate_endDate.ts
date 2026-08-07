import { MigrationInterface, QueryRunner } from 'typeorm';

interface QueryResult {
  token: string;
  jobData: {
    oldest: string;
    latest: string;
  };
}

export class BedrockBatchBackfillStartDateEndDate1730395505412
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const results: QueryResult[] = await queryRunner.query(
      'SELECT "token", "jobData" FROM public."bedrock_batch"',
    );
    for (const { token, jobData } of results) {
      const startDate = new Date(Math.floor(parseFloat(jobData.oldest) * 1000));
      const endDate = new Date(Math.floor(parseFloat(jobData.latest) * 1000));

      await queryRunner.query(
        'UPDATE "bedrock_batch" SET "startDate" = $1, "endDate" = $2 WHERE "token" = $3',
        [startDate, endDate, token],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
