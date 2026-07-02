-- Interfaz "Datos Complementarios" para el sistema legacy de nómina/aportes.
-- Contrato de columnas heredado de database/history.sql (backend legacy) — NO renombrar alias.
-- SumFinancial(...)/ValidateNull(...) de PL/pgSQL se reemplazan por subconsultas correlacionadas y CASE WHEN.
SELECT
    A.number_identity AS "NIT",
    CASE P.civil_statu WHEN 'N' THEN '' ELSE P.civil_statu END AS "ESTADO CIVIL",
    CASE CAST(P.dependents AS varchar) WHEN '0' THEN '' ELSE CAST(P.dependents AS varchar) END AS "DEP",
    '' AS "CASA PROPIA",
    '' AS "AUTO",
    '' AS "OTRAS_COPERATIVAS",
    '' AS "FECHA_ULTIMO_CURSO",
    '' AS "FECHA_AFILIACION",
    '' AS "No._ACTA_AFILIACION",
    CASE WHEN J.bonding_date IS NULL THEN '' ELSE TO_CHAR(J.bonding_date, 'YYYYMMDD') END AS "FECHA_INGRESO_EMP",
    '' AS "SUELDO",
    '' AS "CENTRO_COSTO",
    '' AS "VALOR_CUPO",
    CASE WHEN I.others IS NULL THEN '' ELSE CAST(I.others AS varchar) END AS "SUMA_OTROS_INGRES",
    '' AS "DESCUENTO_EMPRESA",
    '' AS "PUNTAJE",
    '' AS "ACUMULADO_PUNTOS",
    '' AS "PORCENTAJE_DESCUENTO",
    '' AS "PREFERENCIAS",
    '' AS "SIN_BENEFICIOS",
    '' AS "FECHA_INI_FONDO",
    P.head_family AS "MUJER_CABEZA_FAMILIA",
    CASE WHEN E.occupation IS NULL THEN '' ELSE E.occupation END AS "OCUPACIÓN",
    '' AS "SECTOR_ECONOMICO",
    '' AS "JORNADA_LABORAL",
    CASE WHEN J.type_contract IS NULL THEN '' ELSE J.type_contract END AS "TIPO_CONTRATO",
    '' AS "TYPO_DURACION",
    '' AS "TIPO_VINCULACION",
    TO_CHAR(A.update_data, 'YYYYMMDD') AS "FECHA_ULT_ACTUALIZ",
    '' AS "ASISTIO_ASAMBLEA",
    CASE
        WHEN EXPENSES.total IS NULL OR CAST(EXPENSES.total AS varchar) = '0' THEN ''
        ELSE CAST(EXPENSES.total AS varchar)
    END AS "SUM_OTROS_EGRES",
    CASE
        WHEN (SELECT COALESCE(SUM(AI.commercial_value), 0) FROM assets_informations AI WHERE AI.associate_id = A.id) = 0 THEN ''
        ELSE CAST((SELECT COALESCE(SUM(AI.commercial_value), 0) FROM assets_informations AI WHERE AI.associate_id = A.id) AS varchar)
    END AS "SUMA_ACTIVOS",
    CASE
        WHEN (SELECT COALESCE(SUM(PI.value_passive), 0) FROM passives_informations PI WHERE PI.associate_id = A.id) = 0 THEN ''
        ELSE CAST((SELECT COALESCE(SUM(PI.value_passive), 0) FROM passives_informations PI WHERE PI.associate_id = A.id) AS varchar)
    END AS "SUMA_PASIVOS",
    0 AS "TASA_APORTES",
    'ESCAPE' AS "ESCAPE"
FROM associates A
JOIN personal_informations P ON A.id = P.associate_id
LEFT JOIN incomes_informations I ON A.id = I.associate_id
LEFT JOIN expenses_informations EXPENSES ON A.id = EXPENSES.associate_id
LEFT JOIN economic_activities E ON A.id = E.associate_id
LEFT JOIN job_informations J ON A.id = J.associate_id
WHERE A.created_by IS NOT NULL AND A.update_data IS NOT NULL
