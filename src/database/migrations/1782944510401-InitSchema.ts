import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1782944510401 implements MigrationInterface {
  name = 'InitSchema1782944510401';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "permissions" ("id" SERIAL NOT NULL, "code" character varying NOT NULL, "description" character varying, CONSTRAINT "UQ_8dad765629e83229da6feda1c1d" UNIQUE ("code"), CONSTRAINT "PK_920331560282b8bd21bb02290df" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "roles" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "description" character varying, CONSTRAINT "UQ_648e3f5447f725579d7d4ffdfb7" UNIQUE ("name"), CONSTRAINT "PK_c1433d71a4838793a49dcad46ab" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "employee_code" character varying NOT NULL, "names" character varying NOT NULL, "surnames" character varying, "username" character varying NOT NULL, "password" character varying NOT NULL, "image" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_8ae048b57cb451eb306035b1e6" ON "users" ("employee_code") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_fe0bb3f6520ee0469504521e71" ON "users" ("username") `,
    );
    await queryRunner.query(
      `CREATE TABLE "types_identities" ("code" character varying NOT NULL, "name" character varying, CONSTRAINT "PK_a0fa39372936c7f6222fccaeffd" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_notes" ("code" character varying NOT NULL, "name" character varying, CONSTRAINT "PK_99f1c9ec98a4197f75bc9029455" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_status" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_90e87045b51b33a3a800139b2dc" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "business" ("code" integer NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_35f42cb280b04d9eb9bb90204f3" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "civil_status" ("code" character varying NOT NULL, "concept" character varying, CONSTRAINT "PK_97f59f502041500a38c509a6b48" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "departments" ("code" character varying NOT NULL, "name" character varying NOT NULL, CONSTRAINT "PK_91fddbe23e927e1e525c152baa3" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "locations" ("code" character varying NOT NULL, "name" character varying NOT NULL, "code_department" character varying, "code_description" character varying(8), CONSTRAINT "PK_1c65ef243169e51b514c814eeae" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "education_levels" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_3552a051190008dd76e08329732" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "ethnic_groups" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_62ac8a320c68e9aaefe7d0c04fd" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "headquarters" ("code" integer NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_77ae957111d743e2c7ebf66917f" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_contract" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_0d40104afc6bc9e9a0fff2ba057" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_housings" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_f9cad95a025306433dacb951311" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_job" ("code" integer NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_4e5ce7f62cfbaa07f694cb56748" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_occupation" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_ddecf34041279817308e2f1c490" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_profession" ("code" integer NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_998111835ce220e18ea5b4fb39b" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_reference" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_0f86bde1df3d68313f253b78694" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_role" ("code" character varying NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_c454ee91144752b4aa71cd495a8" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "types_strata" ("code" integer NOT NULL, "concept" character varying NOT NULL, CONSTRAINT "PK_166690f2c8442466a0c9e67d7a3" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "associates" ("id" SERIAL NOT NULL, "number_identity" character varying NOT NULL, "type_identity" character varying NOT NULL, "names" character varying NOT NULL, "surname_1" character varying NOT NULL, "surname_2" character varying NOT NULL DEFAULT '---', "date_birth" date, "status" character varying NOT NULL DEFAULT 'P', "update_data" TIMESTAMP WITH TIME ZONE, "created_by" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_6baa57517e2e7e4da6c5eca3fb3" UNIQUE ("number_identity", "type_identity"), CONSTRAINT "PK_63bee9673682e211433a8b40ed0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8c4606c88f5a0b40cc57942acc" ON "associates" ("number_identity") `,
    );
    await queryRunner.query(
      `CREATE TABLE "notes" ("id" SERIAL NOT NULL, "associate_id" integer NOT NULL, "type_note" character varying NOT NULL, "codeudor1_id" integer, "codeudor2_id" integer, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_af6206538ea96c4e77e9f400c3d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3ec7010628dc589a5901fc85a6" ON "notes" ("associate_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "references_informations" ("id" SERIAL NOT NULL, "associate_id" integer NOT NULL, "type_reference" character varying NOT NULL, "names" character varying NOT NULL, "residence_adress" character varying, "department" character varying, "city" character varying, "number_phone" character varying, "relationship" character varying, "created_by" character varying NOT NULL, CONSTRAINT "PK_2bdd020dc191b87c6308b8955b7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_84eed5717d742c46c164412a8d" ON "references_informations" ("associate_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "personal_informations" ("associate_id" integer NOT NULL, "d_expedition_date" date NOT NULL, "d_expedition_city" character varying, "d_expedition_department" character varying, "birth_date" date NOT NULL, "country_birth" character varying, "department_birth" character varying, "city_birth" character varying, "civil_statu" character varying, "gender" character varying, "head_family" character varying, "dependents" integer, "ethnic_group" character varying, "socioeconomic" integer NOT NULL, "profession" integer NOT NULL, "education_level" character varying NOT NULL, "created_by" character varying NOT NULL, CONSTRAINT "PK_bad86470b5f15d4faf293915cfb" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "passives_informations" ("id" SERIAL NOT NULL, "associate_id" integer NOT NULL, "debt" character varying NOT NULL, "quantity" integer NOT NULL DEFAULT '0', "value_passive" double precision NOT NULL DEFAULT '0', "entity_passive" character varying NOT NULL DEFAULT '---', "created_by" character varying NOT NULL, CONSTRAINT "UQ_d991a766e96e39da06b25525c9c" UNIQUE ("associate_id", "debt"), CONSTRAINT "PK_ee10e9b9a437b23af7e4ad325e5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b2942ae65392824ea11ea5b754" ON "passives_informations" ("associate_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "location_informations" ("associate_id" integer NOT NULL, "residence_adress" character varying, "country" character varying NOT NULL DEFAULT 'COLOMBIA', "department" character varying, "city" character varying, "number_phone" character varying, "number_tel" character varying, "type_housing" character varying, "email" character varying, "adress_work" character varying NOT NULL DEFAULT '---', "country_work" character varying NOT NULL DEFAULT 'COLOMBIA', "department_work" character varying, "city_work" character varying, "number_phone_work" character varying, "created_by" character varying NOT NULL, CONSTRAINT "PK_1b3e1f3f123629c1b4298c21563" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "job_informations" ("associate_id" integer NOT NULL, "type_contract" character varying NOT NULL, "business_name" integer NOT NULL, "adress" character varying, "city" character varying NOT NULL, "department" character varying NOT NULL, "phone" character varying, "bonding_date" date NOT NULL, "job_email" character varying, "job_title" integer NOT NULL, "job_role" character varying NOT NULL, "job_group" integer NOT NULL DEFAULT '0', "campus" integer NOT NULL, "created_by" character varying NOT NULL, CONSTRAINT "PK_efd572715755036448551ddbc10" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "incomes_informations" ("associate_id" integer NOT NULL, "fixed_activity" double precision, "business" double precision, "pension" double precision, "rents" double precision, "others" double precision, "total" double precision, "created_by" character varying NOT NULL, CONSTRAINT "PK_7444554e5d19dad2e668c853d8b" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "expenses_informations" ("associate_id" integer NOT NULL, "payments" double precision NOT NULL, "family_expenses" double precision NOT NULL, "personal_expenses" double precision NOT NULL, "financial_obligations" double precision NOT NULL, "other_expenses" double precision NOT NULL, "total" double precision NOT NULL, "created_by" character varying NOT NULL, CONSTRAINT "PK_45a484b70c127274a73ca31d96e" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "economic_activities" ("associate_id" integer NOT NULL, "occupation" character varying, "activity_primary" character varying, "activity_secondary" character varying, "declare_income" character(1), "created_by" character varying NOT NULL, CONSTRAINT "PK_7de0cfaffdf0f828bdd90a98870" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "dependents_informations" ("id" SERIAL NOT NULL, "associate_id" integer NOT NULL, "number_identity" character varying NOT NULL, "type_identity" character varying, "names" character varying, "relationship" character varying, "porcentage" integer, "created_by" character varying NOT NULL, CONSTRAINT "UQ_c6aadac6f8cd1642fcc298bb700" UNIQUE ("associate_id", "number_identity"), CONSTRAINT "PK_3d9764db49547d0abd0aeea91ca" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_00934468d4774334d39eeea73c" ON "dependents_informations" ("associate_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "currency_operations" ("id" SERIAL NOT NULL, "associate_id" integer NOT NULL, "bank" character varying NOT NULL, "city" character varying NOT NULL, "country" character varying NOT NULL DEFAULT 'COLOMBIA', "currency" character varying NOT NULL, "number_account" character varying NOT NULL, "created_by" character varying NOT NULL, CONSTRAINT "PK_d5a4b3d47b56d863fcbd087db93" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3183bae7b3cb700ab040475502" ON "currency_operations" ("associate_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "conyuge_informations" ("associate_id" integer NOT NULL, "type_identity" character varying NOT NULL, "number_identity" character varying NOT NULL, "names" character varying NOT NULL, "d_expedition_city" character varying NOT NULL, "d_expedition_department" character varying NOT NULL, "d_expedition_date" date NOT NULL, "birth_date" date NOT NULL, "residence_adress" character varying, "city" character varying NOT NULL, "department" character varying NOT NULL, "country" character varying, "number_tel" character varying NOT NULL DEFAULT '---', "number_phone" character varying NOT NULL DEFAULT '---', "occupation" character varying NOT NULL, "business_name" character varying, "job_role" character varying, "type_contract" character varying, "created_by" character varying NOT NULL, CONSTRAINT "PK_9e2503112176feaca66f1bc06db" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "contributions" ("associate_id" integer NOT NULL, "ordinary_contribution" numeric NOT NULL DEFAULT '0', "admission_fee" numeric NOT NULL DEFAULT '0', CONSTRAINT "PK_89b374fec55df3ac4512e10777c" PRIMARY KEY ("associate_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "assets_informations" ("id" SERIAL NOT NULL, "associate_id" integer NOT NULL, "type_asset" character varying NOT NULL, "description" character varying, "commercial_value" double precision NOT NULL DEFAULT '0', "is_mortgage" character(1) NOT NULL DEFAULT 'N', "created_by" character varying NOT NULL, CONSTRAINT "PK_d02bca9b5cc3fa0b75600e19bd9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_346541da54989c1d8bc205a796" ON "assets_informations" ("associate_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "export_reports" ("id" SERIAL NOT NULL, "description" character varying(18) NOT NULL, "date_report" date NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_90e757a0f810bd9f1944d79911f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" integer NOT NULL, "token_hash" character varying NOT NULL, "family_id" uuid NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, "user_agent" character varying, "ip" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3ddc983c5f7bcf132fd8732c3f" ON "refresh_tokens" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a7838d2ba25be1342091b6695f" ON "refresh_tokens" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d5e27da0cd39bc3bb2811fc8ba" ON "refresh_tokens" ("family_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "role_permissions" ("role_id" integer NOT NULL, "permission_id" integer NOT NULL, CONSTRAINT "PK_25d24010f53bb80b78e412c9656" PRIMARY KEY ("role_id", "permission_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_178199805b901ccd220ab7740e" ON "role_permissions" ("role_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_17022daf3f885f7d35423e9971" ON "role_permissions" ("permission_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_roles" ("user_id" integer NOT NULL, "role_id" integer NOT NULL, CONSTRAINT "PK_23ed6f04fe43066df08379fd034" PRIMARY KEY ("user_id", "role_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_87b8888186ca9769c960e92687" ON "user_roles" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b23c65e50a758245a33ee35fda" ON "user_roles" ("role_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "associates" ADD CONSTRAINT "FK_065c8f9a0aa1b76b801b539c9f4" FOREIGN KEY ("type_identity") REFERENCES "types_identities"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "associates" ADD CONSTRAINT "FK_42907f8c1c2e011c8a6d93793d3" FOREIGN KEY ("status") REFERENCES "types_status"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "associates" ADD CONSTRAINT "FK_802fe8595a8ec915e8bede069b1" FOREIGN KEY ("created_by") REFERENCES "users"("employee_code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notes" ADD CONSTRAINT "FK_3ec7010628dc589a5901fc85a60" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notes" ADD CONSTRAINT "FK_2cab5ca50ea2d412efa6a0f5940" FOREIGN KEY ("type_note") REFERENCES "types_notes"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notes" ADD CONSTRAINT "FK_fe27a858ed92563668986283599" FOREIGN KEY ("codeudor1_id") REFERENCES "associates"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notes" ADD CONSTRAINT "FK_5f1d2758c5c543f0e730ca97b76" FOREIGN KEY ("codeudor2_id") REFERENCES "associates"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "references_informations" ADD CONSTRAINT "FK_84eed5717d742c46c164412a8d6" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_informations" ADD CONSTRAINT "FK_bad86470b5f15d4faf293915cfb" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "passives_informations" ADD CONSTRAINT "FK_b2942ae65392824ea11ea5b754c" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "location_informations" ADD CONSTRAINT "FK_1b3e1f3f123629c1b4298c21563" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job_informations" ADD CONSTRAINT "FK_efd572715755036448551ddbc10" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "incomes_informations" ADD CONSTRAINT "FK_7444554e5d19dad2e668c853d8b" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses_informations" ADD CONSTRAINT "FK_45a484b70c127274a73ca31d96e" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "economic_activities" ADD CONSTRAINT "FK_7de0cfaffdf0f828bdd90a98870" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependents_informations" ADD CONSTRAINT "FK_00934468d4774334d39eeea73cb" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "currency_operations" ADD CONSTRAINT "FK_3183bae7b3cb700ab0404755021" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "conyuge_informations" ADD CONSTRAINT "FK_9e2503112176feaca66f1bc06db" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributions" ADD CONSTRAINT "FK_89b374fec55df3ac4512e10777c" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "assets_informations" ADD CONSTRAINT "FK_346541da54989c1d8bc205a796e" FOREIGN KEY ("associate_id") REFERENCES "associates"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_178199805b901ccd220ab7740ec" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_17022daf3f885f7d35423e9971e" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles" ADD CONSTRAINT "FK_87b8888186ca9769c960e926870" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles" ADD CONSTRAINT "FK_b23c65e50a758245a33ee35fda1" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_roles" DROP CONSTRAINT "FK_b23c65e50a758245a33ee35fda1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles" DROP CONSTRAINT "FK_87b8888186ca9769c960e926870"`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" DROP CONSTRAINT "FK_17022daf3f885f7d35423e9971e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "role_permissions" DROP CONSTRAINT "FK_178199805b901ccd220ab7740ec"`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assets_informations" DROP CONSTRAINT "FK_346541da54989c1d8bc205a796e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "contributions" DROP CONSTRAINT "FK_89b374fec55df3ac4512e10777c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "conyuge_informations" DROP CONSTRAINT "FK_9e2503112176feaca66f1bc06db"`,
    );
    await queryRunner.query(
      `ALTER TABLE "currency_operations" DROP CONSTRAINT "FK_3183bae7b3cb700ab0404755021"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependents_informations" DROP CONSTRAINT "FK_00934468d4774334d39eeea73cb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "economic_activities" DROP CONSTRAINT "FK_7de0cfaffdf0f828bdd90a98870"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses_informations" DROP CONSTRAINT "FK_45a484b70c127274a73ca31d96e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "incomes_informations" DROP CONSTRAINT "FK_7444554e5d19dad2e668c853d8b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "job_informations" DROP CONSTRAINT "FK_efd572715755036448551ddbc10"`,
    );
    await queryRunner.query(
      `ALTER TABLE "location_informations" DROP CONSTRAINT "FK_1b3e1f3f123629c1b4298c21563"`,
    );
    await queryRunner.query(
      `ALTER TABLE "passives_informations" DROP CONSTRAINT "FK_b2942ae65392824ea11ea5b754c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "personal_informations" DROP CONSTRAINT "FK_bad86470b5f15d4faf293915cfb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "references_informations" DROP CONSTRAINT "FK_84eed5717d742c46c164412a8d6"`,
    );
    await queryRunner.query(`ALTER TABLE "notes" DROP CONSTRAINT "FK_5f1d2758c5c543f0e730ca97b76"`);
    await queryRunner.query(`ALTER TABLE "notes" DROP CONSTRAINT "FK_fe27a858ed92563668986283599"`);
    await queryRunner.query(`ALTER TABLE "notes" DROP CONSTRAINT "FK_2cab5ca50ea2d412efa6a0f5940"`);
    await queryRunner.query(`ALTER TABLE "notes" DROP CONSTRAINT "FK_3ec7010628dc589a5901fc85a60"`);
    await queryRunner.query(
      `ALTER TABLE "associates" DROP CONSTRAINT "FK_802fe8595a8ec915e8bede069b1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "associates" DROP CONSTRAINT "FK_42907f8c1c2e011c8a6d93793d3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "associates" DROP CONSTRAINT "FK_065c8f9a0aa1b76b801b539c9f4"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_b23c65e50a758245a33ee35fda"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_87b8888186ca9769c960e92687"`);
    await queryRunner.query(`DROP TABLE "user_roles"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_17022daf3f885f7d35423e9971"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_178199805b901ccd220ab7740e"`);
    await queryRunner.query(`DROP TABLE "role_permissions"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d5e27da0cd39bc3bb2811fc8ba"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a7838d2ba25be1342091b6695f"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3ddc983c5f7bcf132fd8732c3f"`);
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "export_reports"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_346541da54989c1d8bc205a796"`);
    await queryRunner.query(`DROP TABLE "assets_informations"`);
    await queryRunner.query(`DROP TABLE "contributions"`);
    await queryRunner.query(`DROP TABLE "conyuge_informations"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3183bae7b3cb700ab040475502"`);
    await queryRunner.query(`DROP TABLE "currency_operations"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_00934468d4774334d39eeea73c"`);
    await queryRunner.query(`DROP TABLE "dependents_informations"`);
    await queryRunner.query(`DROP TABLE "economic_activities"`);
    await queryRunner.query(`DROP TABLE "expenses_informations"`);
    await queryRunner.query(`DROP TABLE "incomes_informations"`);
    await queryRunner.query(`DROP TABLE "job_informations"`);
    await queryRunner.query(`DROP TABLE "location_informations"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_b2942ae65392824ea11ea5b754"`);
    await queryRunner.query(`DROP TABLE "passives_informations"`);
    await queryRunner.query(`DROP TABLE "personal_informations"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_84eed5717d742c46c164412a8d"`);
    await queryRunner.query(`DROP TABLE "references_informations"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3ec7010628dc589a5901fc85a6"`);
    await queryRunner.query(`DROP TABLE "notes"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8c4606c88f5a0b40cc57942acc"`);
    await queryRunner.query(`DROP TABLE "associates"`);
    await queryRunner.query(`DROP TABLE "types_strata"`);
    await queryRunner.query(`DROP TABLE "types_role"`);
    await queryRunner.query(`DROP TABLE "types_reference"`);
    await queryRunner.query(`DROP TABLE "types_profession"`);
    await queryRunner.query(`DROP TABLE "types_occupation"`);
    await queryRunner.query(`DROP TABLE "types_job"`);
    await queryRunner.query(`DROP TABLE "types_housings"`);
    await queryRunner.query(`DROP TABLE "types_contract"`);
    await queryRunner.query(`DROP TABLE "headquarters"`);
    await queryRunner.query(`DROP TABLE "ethnic_groups"`);
    await queryRunner.query(`DROP TABLE "education_levels"`);
    await queryRunner.query(`DROP TABLE "locations"`);
    await queryRunner.query(`DROP TABLE "departments"`);
    await queryRunner.query(`DROP TABLE "civil_status"`);
    await queryRunner.query(`DROP TABLE "business"`);
    await queryRunner.query(`DROP TABLE "types_status"`);
    await queryRunner.query(`DROP TABLE "types_notes"`);
    await queryRunner.query(`DROP TABLE "types_identities"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_fe0bb3f6520ee0469504521e71"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_8ae048b57cb451eb306035b1e6"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "roles"`);
    await queryRunner.query(`DROP TABLE "permissions"`);
  }
}
