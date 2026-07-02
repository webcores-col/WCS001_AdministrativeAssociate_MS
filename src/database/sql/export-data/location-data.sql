-- Interfaz "Datos de Ubicación" para el sistema legacy de nómina/aportes.
-- Contrato de columnas heredado de database/history.sql (backend legacy) — NO renombrar alias.
-- $1 = fecha desde la cual se consideran actualizaciones (paramsDate legacy).
SELECT
    A.number_identity AS "NIT",
    L.residence_adress AS "DIRECCION_RESIDENCIAL",
    CASE WHEN L.number_tel IS NULL OR CAST(L.number_tel AS varchar) = '0' THEN '' ELSE CAST(L.number_tel AS varchar) END AS "TEL_RESIDENCIA",
    CASE WHEN L.number_phone IS NULL OR CAST(L.number_phone AS varchar) = '0' THEN '' ELSE CAST(L.number_phone AS varchar) END AS "CEL_PERSONAL",
    L.email AS "EMAIL PERSONAL",
    CASE WHEN CITIES.code_description IS NULL OR CITIES.code_description = '0000' THEN '' ELSE CITIES.code_description END AS "CIUDAD PPAL",
    '' AS "CUENTA GIRO",
    'ESCAPE' AS "ESCAPE"
FROM associates A
JOIN personal_informations P ON A.id = P.associate_id
JOIN location_informations L ON A.id = L.associate_id
JOIN locations CITIES ON L.city = CITIES.code
WHERE A.created_by IS NOT NULL AND A.update_data IS NOT NULL AND A.update_data >= $1
