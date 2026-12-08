# AI log: Stage 10 (MariaDB and full CRUD)

## Conversations
- [Stage 10: MariaDB and full CRUD](https://claude.ai/share/e8fa5cae-ea29-4ffc-afa0-7ab7ad139f40) 

## Tool used
Claude (Anthropic), with access to my project folder.

## What I asked
1. To do Stage 10 for GymLog after the stage guide (`TW_Etapa10_Ghid.pdf`): move the data from the server memory into MariaDB running in Docker, with a schema with foreign keys, parameterized queries, a JOIN, and editing on the detail page, so CRUD is complete from the interface.
2. To adapt the guide (written for TaskFlow) to my theme and keep the whole app working (catalog, workout mode, stats, body map, progress with kg and reps).
3. To write this log and update the README (Stage 10 section, how to run, status, checklist table).

## What the AI gave me
- `docker-compose.yml` (`mariadb:11.4`, container `gymlog-db`, database and user `gymlog`, the `db_data` volume, `schema.sql` mounted in `docker-entrypoint-initdb.d`, healthcheck), `.env.example` in the root and a root `.gitignore` (`.env`, `node_modules`, `dist`).
- `database/schema.sql`: `users`, `grupe` (the muscle groups, my second table instead of `categorii`), `exercitii` (`grupa_id` with `ON DELETE SET NULL`, `user_id` with `ON DELETE CASCADE`, `facut BOOLEAN`, `intensitate ENUM`), plus `istoric` and `istoric_seturi` for the history; seed data: the 13 groups, the demo user and 8 exercises.
- In `backend/`: `mysql2` and `dotenv` installed, `src/db.js` (pool), `server.js` checking `SELECT 1` before listening, `routes/exercitii.js` rewritten on the database (`SELECT_EXERCITIU` with `LEFT JOIN`, `mapExercitiu`, the `COLOANE` allow list for `PATCH`), `routes/istoric.js` rewritten (sets saved in a transaction), the new `routes/grupe.js`, `grupa_id` in `validation.js`, the `ER_NO_REFERENCED_ROW_2` → 400 case in `app.js`, the DB values in `.env.example`.
- In `frontend/`: `fetchGrupe` in `api.js`, `ExercitiuForm` made reusable (`grupe`, `initial`, `onSubmit`, `submitLabel`, `resetDupaSalvare`, `arataStatus`, the new `form-grupa_id` and `form-facut`), the detail page with edit / delete (`detail-edit`, `detail-delete`) and the creation date, `numeAfisat` in `data/catalog.js`, "No group" for an exercise whose group was deleted, the new texts in Romanian and English.
- `tw.json` with `"grupa_id": 1` in the sample and `"categories": "grupe"`.
- The README Stage 10 section, the new "How to run" (Docker first), the status list, the checklist table and this log.

## What was checked
- `schema.sql` ran on a MariaDB server; the JOIN from the guide lists the exercises with the group name and diacritics are saved correctly (`ă` stored as UTF-8).
- `information_schema` shows the six foreign keys with the expected rules (`CASCADE` for users, `SET NULL` for groups and for the exercise in the history).
- With curl: list 200, `GET /grupe` 200 with the 13 groups, POST with `grupa_id` 201 (the answer has the group name, read back with the JOIN), POST with `"grupa": "spate"` (as the catalog sends) 201, `grupa_id: 99` → 400 "Grupa nu există", unknown intensity → 400, PATCH on several fields 200, PATCH with only `id` / `user_id` → 400 "Nimic de actualizat", DELETE 204, `/exercitii/1 OR 1=1` → 400.
- A title with `x'); DROP TABLE exercitii; --` is saved and read back intact, and the table is still there.
- `POST /istoric` with two sets returns them, `GET /istoric` reads them back from `istoric_seturi`; an entry for a deleted exercise keeps its name and gets `exercitiuId: null`.
- Persistence: an exercise added through the API is still there after restarting the server; running the schema again (what `docker compose down -v` + `up -d` does) brings back only the seed data.
- With the database stopped, the server prints "Nu mă pot conecta la baza de date: connect ECONNREFUSED ..." and exits.
- `eslint` passes and `vite build` builds. In a browser (Playwright): the select shows the 13 groups, adding works, Edit opens the form with the exercise values, saving a new name, group and "Done" shows them on the page, renaming a catalog exercise keeps the video, Delete goes back to the journal and the item is gone; no errors in the console.

## Problems and how they were solved
- **The muscle group was a text everywhere in the frontend** (icons, labels, links to the catalog). The JOIN returns the group name as `grupa` (next to `grupa_id`), so the rest of the app did not have to change; the group names in the table are the same keys as before (`piept`, `spate`, ...).
- **The catalog sends the group by name**, not by id. The server accepts both and turns the name into the id with a parameterized query.
- **Renaming an exercise from the catalog had no visible effect**, because the card shows the catalog name. `numeAfisat` shows the catalog name only while the saved name has not changed; also, an unchanged (translated) name is not sent on save.
- **The creation time was 2 hours off:** MariaDB returns `TIMESTAMP` in the session time zone. The pool sets `time_zone = '+00:00'` on every connection, together with `timezone: "Z"` in `mysql2`.
- **The history would have been lost on restart too**, so it got its own tables instead of staying in memory.

## What I learned
- The database does not run on my computer, it runs in a container: one command starts it, `down -v` gives me the test data back, and everybody has the same version.
- `schema.sql` runs only on an empty volume; changing it means `docker compose down -v`.
- With `?` the value travels separately from the command, so what the user writes can never become SQL.
- A foreign key keeps the data consistent by itself, and the delete rule (`CASCADE` or `SET NULL`) decides what happens to the rows that point to a deleted one.
- `LEFT JOIN` keeps the rows without a match; `BOOLEAN` is just a number in MariaDB.
- After `INSERT` it is better to read the row back with the JOIN than to return what was sent.
