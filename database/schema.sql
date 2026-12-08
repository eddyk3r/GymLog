-- Schema GymLog (Etapele 10–11 + extra: rank, 2FA)
-- Rulează automat la prima pornire a containerului de MariaDB
-- (montat în /docker-entrypoint-initdb.d prin docker-compose.yml).
-- Pentru a o rula din nou: docker compose down -v, apoi docker compose up -d.
--
-- Adaptarea la tema GymLog:
--   tabela entității  -> exercitii (jurnalul)
--   a doua tabelă     -> grupe (grupele musculare, în loc de categorii)
--   coloana ENUM      -> intensitate
--   coloana BOOLEAN   -> facut
-- În plus: istoric + istoric_seturi (exercițiile terminate, pentru statistici)
-- și coduri_recuperare (codurile de rezervă pentru autentificarea în doi pași).
--
-- Cum se leagă tabelele (cheile străine):
--   users 1 ── N exercitii          (ON DELETE CASCADE)
--   users 1 ── N istoric            (ON DELETE CASCADE)
--   users 1 ── N coduri_recuperare  (ON DELETE CASCADE)
--   grupe 1 ── N exercitii          (ON DELETE SET NULL)
--   grupe 1 ── N istoric            (ON DELETE SET NULL)
--   exercitii 1 ── N istoric        (ON DELETE SET NULL: istoricul rămâne după ștergere)
--   istoric 1 ── N istoric_seturi   (ON DELETE CASCADE)

-- Fără această linie, diacriticele se pot salva greșit
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS gymlog
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gymlog;

DROP TABLE IF EXISTS coduri_recuperare;
DROP TABLE IF EXISTS istoric_seturi;
DROP TABLE IF EXISTS istoric;
DROP TABLE IF EXISTS exercitii;
DROP TABLE IF EXISTS grupe;
DROP TABLE IF EXISTS users;

-- Utilizatorii; parola se salvează doar ca hash bcrypt (Etapa 11)
CREATE TABLE users (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume        VARCHAR(100) NOT NULL,
  -- autentificarea se face cu numele de utilizator SAU cu emailul (ambele unice)
  username    VARCHAR(30) NOT NULL UNIQUE,
  email       VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  -- autentificare în doi pași (TOTP: Google / Microsoft Authenticator).
  -- totp_secret se completează la configurare; devine activ doar după primul cod corect.
  totp_secret VARCHAR(64) NULL,
  totp_activ  BOOLEAN NOT NULL DEFAULT FALSE,
  -- pentru pagina Rank: forța se compară cu greutatea corporală (NULL până o setează utilizatorul)
  greutate_kg DECIMAL(5, 1) NULL,
  sex         ENUM('m', 'f') NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Grupele musculare (lista comună). "nume" este cheia folosită în aplicație
-- (aceleași valori ca GRUPE din backend/src/validation.js și frontend/src/constants.js);
-- eticheta afișată (Piept / Chest) se alege în frontend, după limbă.
CREATE TABLE grupe (
  id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(50) NOT NULL UNIQUE
);

-- Jurnalul: exercițiile fiecărui utilizator
CREATE TABLE exercitii (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  grupa_id    INT UNSIGNED NULL,
  exercitiu   VARCHAR(60) NOT NULL,
  facut       BOOLEAN NOT NULL DEFAULT FALSE,
  intensitate ENUM('usoara', 'medie', 'intensa') NOT NULL DEFAULT 'medie',
  -- legătura cu catalogul din frontend (src/data/catalog.json); NULL la exercițiile scrise de mână
  catalog_id  VARCHAR(100) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_exercitii_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_exercitii_grupa
    FOREIGN KEY (grupa_id) REFERENCES grupe (id) ON DELETE SET NULL,
  INDEX idx_exercitii_user (user_id)
);

-- Istoricul: o intrare pentru fiecare exercițiu terminat (statistici, harta musculară, progres).
-- Numele și grupa se copiază, ca intrarea să rămână și după ștergerea exercițiului din jurnal.
CREATE TABLE istoric (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NOT NULL,
  exercitiu_id INT UNSIGNED NULL,
  grupa_id     INT UNSIGNED NULL,
  exercitiu    VARCHAR(60) NOT NULL,
  catalog_id   VARCHAR(100) NULL,
  serii        TINYINT UNSIGNED NULL,
  data         DATETIME(3) NOT NULL,
  CONSTRAINT fk_istoric_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_istoric_exercitiu
    FOREIGN KEY (exercitiu_id) REFERENCES exercitii (id) ON DELETE SET NULL,
  CONSTRAINT fk_istoric_grupa
    FOREIGN KEY (grupa_id) REFERENCES grupe (id) ON DELETE SET NULL,
  INDEX idx_istoric_user (user_id)
);

-- Seturile notate la o intrare de istoric (kg și repetări)
CREATE TABLE istoric_seturi (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  istoric_id INT UNSIGNED NOT NULL,
  ordine     TINYINT UNSIGNED NOT NULL,
  kg         DECIMAL(6, 2) NOT NULL,
  rep        SMALLINT UNSIGNED NOT NULL,
  CONSTRAINT fk_seturi_istoric
    FOREIGN KEY (istoric_id) REFERENCES istoric (id) ON DELETE CASCADE
);

-- Codurile de rezervă pentru 2FA (dacă pierzi telefonul): se salvează doar hash-ul,
-- ca parolele; fiecare cod merge o singură dată (folosit_la se completează).
CREATE TABLE coduri_recuperare (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  cod_hash   VARCHAR(255) NOT NULL,
  folosit_la TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_coduri_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  INDEX idx_coduri_user (user_id)
);

-- Date inițiale
INSERT INTO grupe (id, nume) VALUES
  (1, 'piept'), (2, 'spate'), (3, 'umeri'), (4, 'biceps'), (5, 'triceps'),
  (6, 'antebrate'), (7, 'abdomen'), (8, 'cvadricepsi'), (9, 'ischiogambieri'),
  (10, 'fesieri'), (11, 'gambe'), (12, 'gat'), (13, 'cardio');

-- Etapa 11: doi utilizatori demo, parola pentru amândoi: parola123 (hash bcrypt, cost 10).
-- Hash-ul se generează din backend/ cu:
--   node -e "import('bcryptjs').then(b => console.log(b.default.hashSync('parola123', 10)))"
INSERT INTO users (id, nume, username, email, parola_hash) VALUES
  (1, 'Ana Demo', 'ana', 'ana@gymlog.local',
   '$2b$10$DqQKfvvIkXtRZ9qUJWx/.OSSLmKTLhanxc0l.SEr5QXXecYUochbK'),
  (2, 'Bogdan Demo', 'bogdan', 'bogdan@gymlog.local',
   '$2b$10$DqQKfvvIkXtRZ9qUJWx/.OSSLmKTLhanxc0l.SEr5QXXecYUochbK');

-- Exerciții diferite pentru fiecare utilizator, ca separarea datelor să se vadă.
-- Ana (user 1): ziua de piept, umeri și triceps; Bogdan (user 2): ziua de spate, biceps și picioare.
INSERT INTO exercitii (user_id, grupa_id, exercitiu, facut, intensitate, catalog_id) VALUES
  (1, 1, 'Incline Bench Press', FALSE, 'medie', 'incline-bench-press'),
  (1, 1, 'Lever Seated Fly', TRUE, 'medie', 'lever-seated-fly'),
  (1, 3, 'Seated Shoulder Press', TRUE, 'medie', 'seated-shoulder-press'),
  (1, 3, 'Lateral Raise', TRUE, 'medie', 'lateral-raise'),
  (1, 3, 'Lever Seated Reverse Fly', FALSE, 'medie', 'lever-seated-reverse-fly'),
  (1, 5, 'Triceps Pushdown', FALSE, 'medie', 'triceps-pushdown'),
  (1, 5, 'Overhead Triceps Extension', FALSE, 'medie', 'overhead-triceps-extension'),
  (1, 7, 'Plank cu ridicări de picior', FALSE, 'intensa', NULL),
  (2, 2, 'Pull-up', FALSE, 'intensa', 'pull-up'),
  (2, 2, 'Bent Over Row', TRUE, 'medie', 'bent-over-row'),
  (2, 4, 'Biceps Curl', FALSE, 'usoara', 'biceps-curl'),
  (2, 8, 'Full Squat', FALSE, 'intensa', 'full-squat'),
  (2, 7, 'Crunch-uri pe saltea', FALSE, 'usoara', NULL);
