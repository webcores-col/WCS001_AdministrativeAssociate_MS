-- Interfaz "Datos Principales" para el sistema legacy de nómina/aportes.
-- Contrato de columnas heredado de database/history.sql (backend legacy) — NO renombrar alias.
SELECT
    A.number_identity AS "NIT",
    '' AS "COD_EMPRESA",
    '' AS "COD_COPERATIVA",
    '' AS "COD_VARIOS",
    '' AS "CODIGO_DESCUENTO",
    '' AS "FORMA_DESCUENTO",
    '' AS "TIPO_CUPO",
    '' AS "TIPO_CLIENTE",
    P.education_level AS "NIVEL_ESTUDIO",
    P.profession AS "PROFESION_U_OCUPACION",
    CASE WHEN J.business_name IS NULL THEN '' ELSE CAST(J.business_name AS varchar) END AS "EMPRESA",
    CASE WHEN J.campus IS NULL THEN '' ELSE CAST(J.campus AS varchar) END AS "SEDE",
    CASE WHEN J.job_title IS NULL THEN '' ELSE CAST(J.job_title AS varchar) END AS "CARGO",
    '' AS "DEPENDENCIA",
    '' AS "No_NOMINA",
    P.socioeconomic AS "ESTRATO",
    'ESCAPE' AS "ESCAPE"
FROM associates A
JOIN personal_informations P ON A.id = P.associate_id
LEFT JOIN job_informations J ON A.id = J.associate_id
WHERE A.created_by IS NOT NULL AND A.update_data IS NOT NULL
