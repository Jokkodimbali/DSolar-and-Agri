-- Identité reprise de D-Solar ERP. Seules les anciennes valeurs d'origine sont remplacées :
-- ce qu'un administrateur a saisi dans Paramètres est conservé.
UPDATE "CompanySettings" SET "legalName" = 'D-Solar and Agri SUARL' WHERE "legalName" = 'D-SOLAR AND AGRI';
UPDATE "CompanySettings" SET "capital" = '1 million de FCFA' WHERE "capital" = '10 millions de FCFA';
UPDATE "CompanySettings" SET "email" = 'd-solarandagri@outlook.com' WHERE "email" = 'ibrahima_dia@outlook.com';
