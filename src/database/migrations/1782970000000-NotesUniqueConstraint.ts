import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Cierra una ventana TOCTOU en NotesService.create: el check de duplicado
 * (associate_id, type_note, codeudor1_id, codeudor2_id) vivía solo en la
 * capa de aplicación, sin constraint en BD. Antes de crear el índice único
 * se deduplican filas existentes (conserva el id más bajo por grupo) para
 * que la migración no falle sobre datos ya duplicados.
 *
 * NULLS NOT DISTINCT requiere Postgres >= 15 (CI usa 16; Supabase/Neon
 * cumplen) — sin esto, dos pagarés con ambos codeudores NULL no colisionarían.
 */
export class NotesUniqueConstraint1782970000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "notes" a
      USING "notes" b
      WHERE a.id > b.id
        AND a.associate_id = b.associate_id
        AND a.type_note = b.type_note
        AND a.codeudor1_id IS NOT DISTINCT FROM b.codeudor1_id
        AND a.codeudor2_id IS NOT DISTINCT FROM b.codeudor2_id
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_notes_business_key"
      ON "notes" ("associate_id", "type_note", "codeudor1_id", "codeudor2_id")
      NULLS NOT DISTINCT
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_notes_business_key"`);
  }
}
