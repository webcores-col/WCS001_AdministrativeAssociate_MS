import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * associates.created_by debe referenciar users.username (no employee_code):
 * es el valor que la app efectivamente escribe (username del JWT).
 */
export class FixAssociateCreatedByFk1782965672064 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "associates" DROP CONSTRAINT "FK_802fe8595a8ec915e8bede069b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "associates" ADD CONSTRAINT "FK_802fe8595a8ec915e8bede069b1" FOREIGN KEY ("created_by") REFERENCES "users"("username") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "associates" DROP CONSTRAINT "FK_802fe8595a8ec915e8bede069b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "associates" ADD CONSTRAINT "FK_802fe8595a8ec915e8bede069b1" FOREIGN KEY ("created_by") REFERENCES "users"("employee_code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
