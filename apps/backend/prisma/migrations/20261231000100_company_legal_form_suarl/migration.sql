-- La société est une SUARL (société unipersonnelle), et non une SARL.
-- Corrige les valeurs saisies à la main dans Paramètres, que la reprise de l'identité avait conservées.
UPDATE "CompanySettings"
SET "legalName" = regexp_replace(regexp_replace("legalName", '\s+', ' ', 'g'), '\mSARL\M', 'SUARL', 'gi')
WHERE "legalName" ~* '\mSARL\M';
UPDATE "CompanySettings" SET "capital" = '1 million de FCFA' WHERE "capital" = '1 millions de FCFA';
