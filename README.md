# GymLog

A workout log built step by step for the Tehnologii Web course (Politehnica București, 2026-2027).
Each exercise has a name, a muscle group, an intensity (light, medium, intense) and a done / to do state.

## Stage 1: static mockup
Plain HTML and CSS page (`mockup/index.html`, `mockup/style.css`) showing the header, the add form
and the list of exercises. No JavaScript.

## Stage 2: data logic
Plain JavaScript, no DOM. `mockup/exercitii.js` holds the array and the functions
that read and change it. Results are printed in the browser console (F12).

Data: 110 exercises, 10 for each muscle group. Data model:
`{ id, exercitiu, grupa, intensitate, facut }`, where
`grupa` is one of `piept, spate, umeri, biceps, triceps, antebrate, abdomen, cvadricepsi, ischiogambieri, fesieri, gambe`
and `intensitate` is one of `usoara, medie, intensa`.

| Operation | Function | Method used |
|-----------|----------|-------------|
| Read: list exercises | `listeazaExercitii(lista)` | `map` |
| Read: count to do | `numaraDeFacut(lista)` | `filter` |
| Read: search by name or muscle group | `cautaExercitii(lista, text)` | `filter`, `includes` |
| Create (with validation) | `adaugaExercitiu(lista, exercitiu, grupa, intensitate)` | spread, `nextId` (`reduce`) |
| Update: toggle done | `comutaFacut(lista, id)` | `map`, spread |
| Delete | `stergeExercitiu(lista, id)` | `filter` |

No function changes the array it receives; each one returns a new list.
Adding rejects an empty name, an unknown muscle group and an unknown intensity, with a message in the console.

How to run (stage 2): open `mockup/index.html` in a browser, press F12 and read the Console tab.

## Stage 3: Vite and React project
The app now lives in `frontend/`, built with Vite. The data from stage 2
moved into the main component; the list is still printed raw (replaced by cards in stage 4).
The header shows the app name and a counter computed from the data
(total exercises, and how many are still to do). The stage 1 styles are reused in `frontend/src/App.css`.
The stage 1 and 2 files were moved to `mockup/`.

### How to run
```
cd frontend
npm install
npm run dev
```
Then open the address printed in the terminal (http://localhost:5173).

## Stage 4: components
The list is rendered from the data, through components:
- `ExercitiuList` receives an array and renders one card per item (`map`, `key={exercitiu.id}`)
- `ExercitiuCard` receives a single item through props and displays it
- `CatalogExercitii` shows the muscle group buttons, a search field and the list of exercises to pick from

The list shows a message when there are no exercises, and each card changes
its look when the exercise is done (`facut`). The labels shown on screen
(`ETICHETE_GRUPE`, `ETICHETE_INTENSITATE`) are kept in `src/etichete.js`,
separate from the values in the data.

### Personalization
- **Pick by muscle group:** pressing a group lists its 10 exercises in a scrolling list. A search field filters them by name, inside the chosen group, or in all 110 exercises when no group is chosen.
- **Workout journal:** `+ Add` puts an exercise in "My exercises", which starts empty. An exercise that is already in the journal shows a disabled "Added" button.
- **In the journal** each card has a done / to do button and a delete button. The counter in the header is computed from the journal (total exercises and how many are still to do).
- **Gym look:** scrolling ticker with the muscle groups, animated header, hazard stripes, numbered cards, intensity badges and a counter that pulses.

The journal is kept in the state of `App` (`useState`) and is emptied when the page is reloaded.

## Stage 5: local state and events
The journal ("My exercises") lives in React state, in `App`. Checking and deleting work from the page,
and the counter in the header follows automatically. A button in the header switches between light and dark mode.
Changes are lost on refresh, which is what stage 6 and stage 10 fix.

- **State in the parent:** `App` holds the journal with `useState` and changes it only through `handleAdauga`, `handleToggleFacut` and `handleDelete`. Every update uses the function form (`setJurnal((prev) => ...)`) and builds a new array (spread, `map`, `filter`); nothing is changed in place.
- **Events through props:** `ExercitiuList` and `ExercitiuCard` receive `onToggle` and `onDelete` and call them with the exercise `id`; they never change the list themselves.
- **Controlled checkbox:** each card in the journal has a checkbox (`checked` + `onChange`) inside a `<label>`, so a click anywhere on the title ticks it, and a delete button with an `aria-label` that includes the exercise name.
- **Derived counter:** the number of exercises still to do is computed from the journal at every render (`jurnal.filter((e) => !e.facut).length`); it is not kept in state.
- **Light / dark theme:** the theme is a state (`tema`), started from the system theme. The button writes `data-theme` on `<html>`, and `App.css` redefines the colour variables for `:root[data-theme="dark"]`. The system dark block uses `:root:not([data-theme="light"])`, so the button works in both directions, whatever the system theme is.

The journal and the chosen theme are not saved: the page goes back to the system theme and an empty journal at reload.

## Stage 6: data from a mock API
The exercise catalog is no longer written in the React code. It lives in `frontend/db.json`
(110 exercises, same data model as before) and is served by json-server 0.17.4 at
`http://localhost:3001/exercitii`. The app fetches it on load and shows a loading state,
the catalog, or an error state.

- **Mock API:** `npm run api` starts `json-server --watch db.json --port 3001`; the key `exercitii` in `db.json` becomes the route `/exercitii`.
- **All requests in one file:** `src/api.js` is the only place with `fetch`. `fetchExercitii` checks `res.ok` and throws an error with the status when the server answers with an error code. The address comes from the environment variable `VITE_API_URL` (documented in `.env.example`), with `http://localhost:3001` as default.
- **Loading in `App`:** the catalog starts as an empty list (`useState([])`), next to the states `loading` and `error`. A `useEffect` with `[]` loads the data once, after the first render, and is cleaned up with an `ignore` flag so that a late answer does not change the state of a component that is gone. In development React mounts the component twice, so the Network tab shows two requests to `/exercitii`; in production there is one.
- **Three states on screen:** "Se încarcă exercițiile..." while waiting, the catalog (`CatalogExercitii`) when the data arrives, and an error message that also says what to do ("Rulează `npm run api`?") when the server does not answer. Styles: `.info`, `.error`, with the variables `--error-bg` and `--error-border` defined for both themes.

The journal ("My exercises"), checking and deleting are still local and are lost on refresh; saving them on the server is stage 7.

### How to run
Two terminals, both in `frontend/`:
```
npm run api    # terminal 1, http://localhost:3001
npm run dev    # terminal 2, http://localhost:5173
```
To see the loading state, start the API with a delay:
`npx json-server --watch db.json --port 3001 --delay 4000`.
To see the error state, stop `npm run api` (Ctrl + C) and reload the page.

## Stage 7: form and validation
Exercises can be added from the page, and every change (add, toggle, delete) goes to the API
before it shows up in the list. The list "My exercises" now shows the exercises stored in
`frontend/db.json`, so everything survives a page reload. The app has all four basic operations
(read, create, update, delete), even if the server is still a mock one.

- **Controlled form:** `ExercitiuForm` has three fields (name, intensity, muscle group); each one has `value` and `onChange`, so the React state is the source of truth.
- **Validation:** an empty name (spaces only count as empty) is rejected, and so is a name longer than 60 characters. The error is shown next to the form, not with `alert`; the field gets `aria-invalid` and a red border. `noValidate` turns off the browser's own messages. Nothing is sent to the server when validation fails.
- **Server first, then state:** `handleAdd` sends the request and adds to the list the object returned by the server, so the `id` is generated by json-server and not in the frontend. `handleAdd` does not catch the error: it goes back to the form, which shows it.
- **Toggle and delete on the server:** `handleToggle` sends `PATCH /exercitii/:id` with only `{ facut }` and puts in the list the object returned by the server. `handleDelete` sends `DELETE /exercitii/:id` and removes the item only after the server confirmed it. If the request fails, the error appears above the list and the list stays on screen.
- **No double submit, no lost text:** the button is disabled and shows "Se salvează..." while the request is running. The fields are cleared only after a successful save, so if the server is down the typed text stays in the field.
- **One shared request function:** `src/api.js` has `request` (JSON header, `res.ok` check, 204 handled) and one function per operation: `fetchExercitii`, `createExercitiu`, `updateExercitiu`, `deleteExercitiu`. `fetch` is called only there.
- **Hooks for automatic checking:** `tw.json` in the repository root (`resource`, `title`, `done`, `sample`) and `data-testid` attributes on the form, the card, the checkbox, the delete button and the messages (`form`, `form-title`, `form-intensitate`, `form-grupa`, `form-submit`, `form-error`, `item`, `item-title`, `item-toggle`, `item-delete`, `empty`, `loading`, `error`).
- **Layout:** two columns again (form on the left, list on the right, `1fr 2fr`); the disabled button and the invalid field have their own styles in `App.css`.

The journal from stages 4 to 6 (local list filled from the catalog picker) is replaced by the server list. `CatalogExercitii.jsx` stays in `src/components/`, but `App` no longer uses it; the picker by muscle group, adapted to the server list, is planned as an extra on the `interfata-extra` branch.

### How to run
Two terminals, both in `frontend/`:
```
npm run api    # terminal 1, http://localhost:3001
npm run dev    # terminal 2, http://localhost:5173
```
To see the disabled button while saving, start the API with a delay:
`npx json-server --watch db.json --port 3001 --delay 3000`.
To see a failed save, stop `npm run api` (Ctrl + C), type a name and press the button: the error appears and the text stays in the field.

## Stage 8: routing and detail page
The app is split into pages with React Router (no page reloads), and the styles moved next to
their components, in CSS Modules. The journal no longer starts with every exercise in it: the
exercises live in a catalog, grouped by muscle, and are added to the journal one by one.

- **Routes:** `/` the journal (list + manual form), `/exercitii/:id` the detail page of one journal entry (the resource from `tw.json`), `/catalog` all the exercises, `/despre` the about page and `*` the 404 page. `App.jsx` only holds the route map; `Layout.jsx` draws the ticker, the header with `NavLink` links (Jurnal, Exerciții, Despre), the theme button and the footer once, and the pages appear in its `<Outlet />`.
- **Detail page:** `useParams()` reads the id and `fetchExercitiu(id)` (new in `api.js`) asks the server for exactly that entry; the effect depends on `[id]`. It shows the group, intensity, status, source and id, a button to mark it done, and, for exercises from the catalog, the tutorial video and the exercise details. A missing id (`/exercitii/999`) shows an error message and a way back, not an empty screen.
- **Catalog page:** 192 exercises (13 muscle groups, including neck and cardio), each with a picture. The muscle group bar on top filters the list; a second click on the same group, or "Toate", shows everything again. There is also a search box. A click on an exercise opens a pop-up (`<dialog>`) with the video, the exercise details (body part, equipment, primary and secondary muscles), the steps and an "Add to journal" button with the intensity. "+ Adaugă" on a card adds it directly. The filters and the open exercise are kept in the address (`/catalog?grupa=piept&ex=bench-press`), so Back / Forward work and a link opens the same view.
- **Journal page:** a bar with the muscle groups (with the number of exercises in each) links to the catalog filtered on that group. The manual form from stage 7 stays, for exercises that are not in the catalog. The counter moved from the header into the list panel, with a progress bar. Cards show the exercise picture (or the muscle group icon for manual entries) and the title is now a link to the detail page.
- **Catalog data:** `src/data/catalog.json` (+ `catalog.js` with the helpers) is fixed reference data, so it stays in the frontend; only the journal is on the server. An entry added from the catalog keeps the link through `catalogId`. Pictures and videos are loaded from lyfta.app (used only for this university project); the muscle group icons are in `public/muscles/`.
- **CSS Modules:** `App.css` became `index.css` and keeps only the shared parts: colour variables (both themes), `body`, inputs and buttons, `.panel`, `.wrap`, `.btn`, `.mini`, `.back`, `.info`, `.empty`, `.error` and the badges. Every component and page has its own `.module.css`. `index.css` is imported before `App` in `main.jsx`, so a module rule wins over a global one with the same specificity.
- **Shared values:** `src/constants.js` replaces `etichete.js` and the local lists from the form: muscle groups, intensities, their labels and the Romanian names for equipment and body parts.
- **Hooks for automatic checking:** the stage 7 attributes stay; added `nav`, `item-link` (instead of `item-title`), `detail`, `detail-title` and `not-found`, plus `loading` / `error` on the detail page.
- **Cleanup:** `CatalogExercitii.jsx` (unused since stage 7) and `etichete.js` were removed. `db.json` now starts with 8 journal entries instead of the 110 exercises.

### How to run
Two terminals, both in `frontend/`:
```
npm install    # once, adds react-router-dom
npm run api    # terminal 1, http://localhost:3001
npm run dev    # terminal 2, http://localhost:5173
```
Try `/exercitii/1`, `/exercitii/999`, `/catalog?grupa=spate` and an invented address like `/ceva`.

## Stage 9: own backend
json-server is gone. The API is an Express server in `backend/`, with REST
routes, server side validation and CORS. Data is still kept in memory and
resets on restart (stage 10 moves it to MariaDB).

- **Project:** `backend/` next to `frontend/`, with its own `package.json` (`"type": "module"`, Express 5, `cors`), `npm start` and `npm run dev` (`node --watch`, restarts on every save). `.gitignore` keeps `node_modules` and `.env` out; `.env.example` documents `PORT=3001` and `CORS_ORIGIN=http://localhost:5173`.
- **app.js separate from server.js:** `src/app.js` builds the app (middleware, routes, 404, error handler) without opening a port; `src/server.js` only calls `app.listen`.
- **Middleware order:** `cors()` with the allowed origin from `CORS_ORIGIN`, `express.json()`, the routes, the 404 route for unknown addresses and, last, the central error handler (four parameters). A body that is not valid JSON gets 400, a bug in the server code gets 500 with "Eroare internă". `GET /health` answers `{ "status": "ok" }`.
- **Routes for the journal** (`src/routes/exercitii.js`, the resource from `tw.json`): `GET /exercitii`, `GET /exercitii/:id`, `POST /exercitii` (201, the id is given by the server), `PATCH /exercitii/:id` (partial change, e.g. `{ "facut": true }`), `DELETE /exercitii/:id` (204, no body). `gasesteIndex` checks the id (400 "Id invalid") and that the entry exists (404 "Exercițiul nu există") in one place. The server starts with the 7 entries that were in `db.json`.
- **Routes for the history** (`src/routes/istoric.js`): `GET /istoric` and `POST /istoric`, used by the stats, the body map and the progress chart. It starts empty, so only what you log yourself is counted.
- **Validation on the server** (`src/validation.js`): `exercitiu` is required, trimmed, max 60 characters (the same limit as the form); `grupa` and `intensitate` must be one of the fixed values, which are the same as in `frontend/src/constants.js`; `facut` must be true or false (default false); `catalogId` is text or null. History entries are checked too (`grupa`, `exercitiuId`, `serii`, `seturi` with `kg >= 0` and whole `rep > 0`, a valid date). Only known fields are kept (allow list), so an `id` or any other field sent by the client is ignored. Every error has the same shape: `{ "error": "..." }`.
- **Frontend:** almost unchanged, thanks to `api.js`. The only change is in `request`: on an error it reads `{ error }` from the response, and the page shows the server message (for example "Exercițiul nu există" on `/exercitii/999`) instead of "Eroare server: 404". The "is the API running?" hint now points to the backend, and "Undo" after a delete recreates the exercise with a new id given by the server.
- **json-server removed:** `frontend/db.json`, the `api` script and the `json-server` package are deleted from `frontend/`; `npm install` updated `package-lock.json`.

### Testing with curl
With the backend running (Git Bash, WSL or the VS Code REST Client on Windows; PowerShell treats quotes differently):
```
curl -s -w '  -> %{http_code}\n' http://localhost:3001/exercitii

curl -s -w '  -> %{http_code}\n' -X POST http://localhost:3001/exercitii \
  -H "Content-Type: application/json" \
  -d '{"exercitiu":"Din curl","facut":false,"intensitate":"medie","grupa":"piept"}'

curl -s -w '  -> %{http_code}\n' -X PATCH http://localhost:3001/exercitii/8 \
  -H "Content-Type: application/json" -d '{"facut":true}'

curl -s -w '  -> %{http_code}\n' -X POST http://localhost:3001/exercitii \
  -H "Content-Type: application/json" -d '{"exercitiu":""}'

curl -s -w '  -> %{http_code}\n' http://localhost:3001/exercitii/999
curl -s -w '  -> %{http_code}\n' -X DELETE http://localhost:3001/exercitii/8
```
Expected: 200, 201 (with `id` 8), 200, 400 with `{ "error": "..." }`, 404 with `{ "error": "Exercițiul nu există" }`, 204.

To see a CORS error, open the app at http://127.0.0.1:5173 instead of http://localhost:5173: the requests are blocked and the console shows that `Access-Control-Allow-Origin` is `http://localhost:5173`. The fix is on the server, through `CORS_ORIGIN`.

## Stage 10: MariaDB and full CRUD
MariaDB runs in Docker. Data lives in tables with primary and foreign keys,
every query is parameterized, and a `LEFT JOIN` brings the muscle group name with
every exercise. Editing and deleting are done on the detail page, so the app now has
full CRUD from the interface: add, list, edit, delete. Nothing is lost on restart anymore.

```
cp .env.example .env
docker compose up -d
```

- **Database in a container:** `docker-compose.yml` starts `mariadb:11.4` (`gymlog-db`). The `MARIADB_*` variables create the `gymlog` database and the `gymlog` user on the first start, so the app never connects as root. The `db_data` volume keeps the data between restarts, and `database/schema.sql` is mounted in `docker-entrypoint-initdb.d`, so it runs once, while the volume is empty. A healthcheck reports when the database is ready.
- **Passwords in `.env`:** the root `.env` (read by Docker) and `backend/.env` (read by the server through `dotenv`) are not on GitHub; only `.env.example` and `backend/.env.example` are. The root `.gitignore` keeps out `.env`, `node_modules` and `dist`. `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `DB_PORT` must be the same in both files.
- **Schema** (`database/schema.sql`, starts with `SET NAMES utf8mb4` so diacritics are saved correctly):
  - `users`: the demo user for now (accounts come in stage 11);
  - `grupe` (the second table, instead of `categorii`): the 13 muscle groups, `nume` is the key used in the app (`piept`, `spate`, ...), the label (Piept / Chest) is chosen in the frontend by language;
  - `exercitii` (the entity table): `user_id` → `users` with `ON DELETE CASCADE`, `grupa_id` → `grupe` with `ON DELETE SET NULL`, `facut BOOLEAN`, `intensitate ENUM('usoara', 'medie', 'intensa')`, `catalog_id` for the link to the catalog, `created_at`;
  - `istoric` + `istoric_seturi`: the finished exercises and their sets (kg, reps), used by the stats, the body map and the progress chart, so they survive a restart too.
- **Connection pool:** `backend/src/db.js` creates a `mysql2` pool (10 connections, `utf8mb4`, UTC). `server.js` loads `.env` first and runs `SELECT 1` before `app.listen`; if the database does not answer, it prints the reason and stops instead of starting without data.
- **Routes on the database** (`routes/exercitii.js`): `SELECT_EXERCITIU` is the query with `LEFT JOIN grupe`, reused for the list, the detail, and after every insert or update, so the answer always has `grupa` (the group name) next to `grupa_id`. `facut` is turned from 0 / 1 into true / false (`mapExercitiu`). Every query has `AND user_id = ?` (the demo user now, the user from the token in stage 11). In `PATCH`, the column names come from an allow list (`COLOANE`), never from the client, and the values stay parameters. New routes: `GET /grupe` (`routes/grupe.js`); `/istoric` is now saved in a transaction (the entry and its sets together).
- **No SQL injection:** values never go into the SQL text, they are sent separately with `?`. A title like `x'); DROP TABLE exercitii; --` is saved as plain text; `GET /exercitii/1 OR 1=1` returns 400 "Id invalid".
- **Foreign key errors:** an unknown `grupa_id` makes MariaDB answer `ER_NO_REFERENCED_ROW_2`; the error handler in `app.js` turns it into 400 "Grupa nu există" instead of 500.
- **Validation:** `grupa_id` must be a positive whole number. The server also accepts the group by name (`"grupa": "piept"`), which is what the catalog sends, and turns it into the id with a parameterized query.
- **Reusable form:** `ExercitiuForm` now receives `grupe` (from `GET /grupe`), `initial`, `onSubmit`, `submitLabel`, `resetDupaSalvare` and `arataStatus`, so the same form adds exercises in the journal and edits them on the detail page. The muscle group select uses the ids from the database (`form-grupa_id`); the "Done" checkbox (`form-facut`) appears only when editing.
- **Detail page:** two modes, chosen by the `editare` state. "Edit" (`detail-edit`) opens the form with the exercise values; "Save" sends `PATCH` and shows the answer from the server; "Cancel" goes back without sending anything. "Delete" (`detail-delete`) asks for confirmation, sends `DELETE` and goes back to the journal. The page also shows when the exercise was added (`created_at`).
- **Renamed catalog exercises:** an exercise from the catalog showed the catalog name, so a new name would not have been visible. `numeAfisat` (in `data/catalog.js`) shows the catalog name only while the saved name is still the catalog one; after a rename the new name is shown and the video stays.
- **Lists load in parallel:** the journal and the detail page ask for the exercises and the groups at the same time, with `Promise.all`.
- **tw.json:** the sample now uses `"grupa_id": 1`, and `"categories": "grupe"` tells the checker which route returns the groups.

### How to check
```
docker compose ps                                          # gymlog-db: healthy
docker compose exec db mariadb -u gymlog -p gymlog -t -e "SELECT e.id, e.exercitiu, e.facut, g.nume AS grupa FROM exercitii e LEFT JOIN grupe g ON g.id = e.grupa_id"

curl -s -w '  -> %{http_code}\n' -X POST http://localhost:3001/exercitii \
  -H "Content-Type: application/json" -d '{"exercitiu":"Lab","grupa_id":99}'
curl -s -w '  -> %{http_code}\n' -X POST http://localhost:3001/exercitii \
  -H "Content-Type: application/json" -d "{\"exercitiu\":\"x'); DROP TABLE exercitii; --\",\"grupa_id\":1}"
```
Expected: 400 "Grupa nu există", then 201 with the title saved as text (and the table is still there).
Persistence: add an exercise, stop the backend (Ctrl + C) and start it again, then `docker compose down` and `docker compose up -d`: the exercise is still there. `docker compose down -v` + `docker compose up -d` brings back the test data from `schema.sql`.

## Stage 11: authentication
Register and login with hashed passwords and JWT. Every exercise in the journal (and every
entry in the history) belongs to a user, and the user id always comes from the token, never
from the request body. Two users see completely separate journals.
Demo accounts: `ana@gymlog.local` and `bogdan@gymlog.local`, password `parola123`.

- **Passwords as bcrypt hashes:** `POST /auth/register` checks the name, the email and the password (minimum 8 characters), saves `bcrypt.hash(parola, 10)` and never the password itself. bcrypt adds a random salt, so the same password gives a different hash for every account. The hash never leaves the server (`userPublic` sends only `id`, `nume`, `email`). An email that is already used gives **409** "Există deja un cont cu acest email" (`ER_DUP_ENTRY`).
- **Login:** `POST /auth/login` compares the password with `bcrypt.compare` and answers with `{ token, user }`. A wrong password and an unknown email get exactly the same **401** "Email sau parolă greșită", so nobody can find out which accounts exist.
- **JWT:** the token holds `{ sub: id, email }`, is signed with `JWT_SECRET` and expires after `JWT_EXPIRES_IN` (2h). The server refuses to start without a secret of at least 32 characters. The real secret is only in `backend/.env`; the value in `.env.example` is public and just an example. `GET /auth/me` returns the current user, so a reload keeps the session.
- **Protected routes:** `middleware/auth.js` (`requireAuth`) reads `Authorization: Bearer <token>`, verifies it and sets `req.user`; without a token or with an invalid / expired one it answers **401**. In `app.js` it stands in front of `/exercitii` and `/istoric`. `/auth` and `/grupe` (the shared list of muscle groups) stay public.
- **Ownership rule:** `DEMO_USER_ID` is gone; every query in `routes/exercitii.js` and `routes/istoric.js` uses `req.user.id` (list, read by id, insert, update, delete, history). Another user's exercise gives **404**, not 403, so its existence is not even confirmed. A `user_id` sent in the body is ignored, and a history entry keeps the link to an exercise only if that exercise belongs to the same user.
- **Demo data:** `schema.sql` now has two users with the bcrypt hash of `parola123` and different exercises: Ana has a chest / shoulders / triceps day, Bogdan a back / biceps / legs day.
- **Token in the frontend:** `api.js` keeps the token in `localStorage` (`gymlog_token`) and adds the `Authorization` header to every request. A 401 on a protected route logs the user out. (`localStorage` is simple but readable by any script on the page; real apps often prefer `httpOnly` cookies.)
- **AuthContext:** `auth/AuthContext.jsx` holds the current user and `login`, `register`, `logout`; at start, if a token is saved, it asks `/auth/me`. `AuthProvider` wraps the app in `main.jsx`, inside `BrowserRouter`.
- **Private pages:** `auth/ProtectedRoute.jsx` sends visitors to `/login` and remembers the page they wanted (`state.from`), so after login they land exactly there. Private: the journal, the detail page, the catalog, the workout, the body map and the stats; public: about, login, sign up.
- **Login and sign-up pages:** controlled forms with validation and the server errors shown in the form, in Romanian or English (`LoginPage`, `RegisterPage`, `AuthForm.module.css`). Hooks: `login-email`, `login-password`, `login-submit`, `login-error`, plus `register-*` on the sign-up form.
- **Header:** visitors see "Despre", "Autentificare" and "Cont nou"; a logged-in user sees the app pages, their name (`user-name`) and "Ieșire" (`logout`). The theme button became an icon (the text stays as tooltip and `aria-label`), so the header still fits on one line.

### How to check
After the change in `schema.sql` the database has to be reset once: `docker compose down -v`, then `docker compose up -d`.
`backend/.env` needs `JWT_SECRET` (and `JWT_EXPIRES_IN=2h`); generate the secret with
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
```
TOKEN=$(curl -s -X POST localhost:3001/auth/login -H "Content-Type: application/json" \
  -d '{"email":"ana@gymlog.local","parola":"parola123"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

curl -s -w '  -> %{http_code}\n' localhost:3001/exercitii                                     # 401
curl -s -w '  -> %{http_code}\n' -H "Authorization: Bearer $TOKEN" localhost:3001/exercitii   # Ana's 8 exercises
curl -s -w '  -> %{http_code}\n' -H "Authorization: Bearer $TOKEN" localhost:3001/exercitii/9 # Bogdan's: 404
curl -s -w '  -> %{http_code}\n' -X POST localhost:3001/auth/login -H "Content-Type: application/json" \
  -d '{"email":"ana@gymlog.local","parola":"gresita"}'                                         # 401
docker compose exec db mariadb -u gymlog -p gymlog -t -e "SELECT id, email, parola_hash FROM users"
```
In the browser: open http://localhost:5173/exercitii/1 without an account (you land on `/login`), log in as Ana (you land back on `/exercitii/1`), reload (still logged in), press "Ieșire", log in as Bogdan (other exercises) and open `/exercitii/1` again (not found).

## Extra: rank system
A "Rank" page, like in a game: pick an exercise, drag the weight and reps rulers, and the card shows
the rank of that set, from Wood to Olympian (Wood, Bronze, Silver, Gold, Platinum, Diamond, Champion
and Titan have three levels each: I, II, III).

- **How the rank is computed** (`src/data/rank.js`): the set gives an estimated one-rep max (Epley: `kg × (1 + reps / 30)`), divided by the bodyweight. The ratio is placed between five strength standards (beginner, novice, intermediate, advanced, elite), lower for women. For bodyweight exercises (pull-ups, push-ups, dips) the standards are reps, and added weight is turned into equivalent reps. The thresholds are approximate and only for motivation.
- **Exercises:** bench press, squat, deadlift, overhead press, barbell row, barbell curl, pull-up, push-up and dips, with the pictures from the catalog. Arrows, the neighbours on the sides or the search box change the exercise.
- **Rulers** (`components/RiglaSlider.jsx`): dragged with the mouse or a finger, or moved with − / + and the arrow keys; they are real sliders for screen readers (`role="slider"`).
- **Card and animations:** the colour, the badge (`components/InsignaRank.jsx`, drawn in SVG; wings from Platinum, crown and laurels for Olympian) and the I / II / III marks follow the rank. A new level makes the badge pulse; a new rank shows "RANK UP!" with sparks and a short sound. Under the card, a progress bar says how many kg (or reps) are still needed for the next level, and the ladder shows the ranks reached in colour.
- **My best set:** if the history has sets for that exercise, a button loads the best one (by estimated 1RM).
- **Bodyweight and sex in the account:** two new columns in `users` (`greutate_kg`, `sex`) and a protected route `GET` / `PATCH /profil`, with validation (30–250 kg, `m` / `f`) and the same ownership rule (`req.user.id`).

After pulling this change, reset the database once (`docker compose down -v`, then `docker compose up -d`), so the new columns exist.

## Extra: database, username login, visitor mode and 2FA

### Database: 6 tables, all linked
`database/schema.sql` creates six tables, linked by foreign keys with explicit delete rules:

```mermaid
erDiagram
    users ||--o{ exercitii : "has (CASCADE)"
    users ||--o{ istoric : "logs (CASCADE)"
    users ||--o{ coduri_recuperare : "owns (CASCADE)"
    grupe ||--o{ exercitii : "groups (SET NULL)"
    grupe ||--o{ istoric : "groups (SET NULL)"
    exercitii ||--o{ istoric : "finished as (SET NULL)"
    istoric ||--o{ istoric_seturi : "has sets (CASCADE)"

    users {
        int id PK
        varchar nume
        varchar username UK
        varchar email UK
        varchar parola_hash
        varchar totp_secret
        boolean totp_activ
        decimal greutate_kg
        enum sex
        timestamp created_at
    }
    grupe {
        int id PK
        varchar nume UK
    }
    exercitii {
        int id PK
        int user_id FK
        int grupa_id FK
        varchar exercitiu
        boolean facut
        enum intensitate
        varchar catalog_id
        timestamp created_at
    }
    istoric {
        int id PK
        int user_id FK
        int exercitiu_id FK
        int grupa_id FK
        varchar exercitiu
        varchar catalog_id
        tinyint serii
        datetime data
    }
    istoric_seturi {
        int id PK
        int istoric_id FK
        tinyint ordine
        decimal kg
        smallint rep
    }
    coduri_recuperare {
        int id PK
        int user_id FK
        varchar cod_hash
        timestamp folosit_la
        timestamp created_at
    }
```

The complex part:
- **Seven relations** with different delete rules. Deleting a user removes everything that is theirs (`CASCADE`). Deleting a muscle group keeps the exercises, without a group (`SET NULL`). Deleting an exercise from the journal keeps its history, because the history copies the name and the group and only loses the link (`SET NULL`).
- **A one-to-many inside a one-to-many:** user → history entries → sets (kg, reps). An entry and its sets are saved in one **transaction**, so there is never an entry without its sets.
- **Queries with `LEFT JOIN`** (the group name for every exercise and history entry) and a second query that groups the sets by entry. The JOIN is `LEFT` so rows without a group still appear.
- **Subqueries inside an `INSERT`:** a history entry gets the group id by name, and keeps the link to an exercise only if that exercise belongs to the same user.
- **Data checked by the database itself:** `ENUM` (intensity, sex), `BOOLEAN`, `UNIQUE` (email, username, group name), `NOT NULL`, indexes on `user_id`.

### Login with username or email
Every account has a unique username (3–30 characters: lowercase letters, digits, `. _ -`), and the sign-up form asks for it. The login field accepts the email **or** the username (`WHERE email = ? OR username = ?`). For compatibility with the automatic checker, `POST /auth/register` still works with only `nume`, `email` and `parola`: the username is then made from the part of the email before the `@`. Demo accounts: `ana` / `bogdan`, password `parola123`.

### Visitor mode
Without an account you can browse the whole exercise catalog (`/catalog`, with filters, search and videos) and the about page. The login page has a "Continue as a visitor" link. A visitor who presses "Add" is sent to the login page and comes back to the same place afterwards. The journal, workout, body map, stats, rank and security pages stay private.

### Two-factor authentication (2FA)
TOTP codes (RFC 6238), the 6-digit codes that change every 30 seconds in **Google Authenticator** or **Microsoft Authenticator**, set up from the "Account security" page (click your name in the top-right corner):

1. **Turn on 2FA:** the server makes a secret and a QR code (`POST /auth/2fa/setup`). The account is not protected yet.
2. **Scan the QR code** with the app, or type the key by hand, and enter the first code (`POST /auth/2fa/activeaza`). Only a correct code turns 2FA on, so a wrong scan cannot lock you out.
3. **8 backup codes** are shown once, for a lost phone. They are stored only as bcrypt hashes in `coduri_recuperare`, and each one works once (`folosit_la`).
4. **Log in in two steps:** after a correct password, the server answers `{ necesita2fa, tokenTemporar }` instead of a token. The temporary token lasts 5 minutes and opens nothing except `POST /auth/2fa/login`; `requireAuth` refuses it. After 5 wrong codes it is blocked (429) and the password has to be entered again.
5. **Turn off 2FA:** needs both the password and a code (`POST /auth/2fa/dezactiveaza`).

Email and SMS codes would need an external sending service (an SMTP server, an SMS provider), so only the authenticator apps are used.

After pulling this change, reset the database once (`docker compose down -v`, then `docker compose up -d`), so the new columns and the new table exist.

## How to run
Requires Docker Desktop (running) and Node.js. Once, from the repository root:
```
cp .env.example .env                  # then change the passwords
cp backend/.env.example backend/.env  # same DB_* values as in .env, plus a new JWT_SECRET
docker compose up -d                  # MariaDB on port 3306, wait for "healthy" (docker compose ps)
```
Then two terminals:
```
cd backend && npm install && npm run dev          # terminal 1, port 3001
cd frontend && npm install && npm run dev         # terminal 2, port 5173
```
Then open http://localhost:5173 and log in with `ana` (or `ana@gymlog.local`) / `parola123`, create an account, or continue as a visitor. Check the API alone at http://localhost:3001/health.
Stop the database with `docker compose down` (keeps the data) or reset it with `docker compose down -v`.

## AI usage
AI was used as a learning and coding assistant. See `ai-log/` for the log of each stage.

## Status
- [x] Stage 1: static mockup
- [x] Stage 2: data logic in JavaScript
- [x] Stage 3: Vite and React project
- [x] Stage 4: components rendered from data
- [x] Stage 5: local state and events
- [x] Stage 6: data from a mock API
- [x] Stage 7: form and validation
- [x] Stage 8: routing and detail page
- [x] Stage 9: own backend with Express
- [x] Stage 10: MariaDB and full CRUD
- [x] Stage 11: authentication with JWT
- [ ] Stage 12: Docker Compose

## Stage 3 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S3-R1 | npm run dev starts without errors | [frontend/package.json](https://github.com/eddyk3r/GymLog/blob/main/frontend/package.json) | npm install, npm run dev |
| S3-R2 | app name and counter computed from data | [frontend/src/App.jsx#L135-L154](https://github.com/eddyk3r/GymLog/blob/fe6289af2dd7aeca955c0c4f61854b5070bfec60/frontend/src/App.jsx#L135-L154) | edit data, save |
| S3-R3 | data from README, not from the example | [frontend/src/App.jsx#L1-L133](https://github.com/eddyk3r/GymLog/blob/fe6289af2dd7aeca955c0c4f61854b5070bfec60/frontend/src/App.jsx#L1-L133) | compare with README |
| S3-R4 | stage 1 styles reused | [frontend/src/App.css](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.css) | look at the page |
| S3-R5 | node_modules ignored, build passes | [frontend/.gitignore](https://github.com/eddyk3r/GymLog/blob/main/frontend/.gitignore) | npm run build |
| S3-R6 | README Stage 3 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/main/README.md), [ai-log/etapa-03.md](https://github.com/eddyk3r/GymLog/blob/main/ai-log/etapa-03.md) | read |
| S3-R7 | commit "Stage 3" pushed | [commit](https://github.com/eddyk3r/GymLog/commit/fe6289af2dd7aeca955c0c4f61854b5070bfec60) | commit history |

## Stage 4 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S4-R1 | 2+ components in src/components/ | [frontend/src/components/](https://github.com/eddyk3r/GymLog/tree/main/frontend/src/components) | open folder |
| S4-R2 | card receives data through props | [ExercitiuCard.jsx#L3-L33](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuCard.jsx#L3-L33) | read |
| S4-R3 | map + key={id}, no console warnings | [ExercitiuList.jsx#L10-L17](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuList.jsx#L10-L17) | F12, Console |
| S4-R4 | message for empty list | [ExercitiuList.jsx#L4-L6](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuList.jsx#L4-L6) | the journal starts empty (or set the array to []) |
| S4-R5 | state changes the card look | [ExercitiuCard.jsx#L5](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuCard.jsx#L5) | press the To do / Done button on a card in "My exercises" |
| S4-R6 | README Stage 4 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/main/README.md), [ai-log/etapa-04.md](https://github.com/eddyk3r/GymLog/blob/main/ai-log/etapa-04.md) | read |
| S4-R7 | commit "Stage 4" pushed | [commit](https://github.com/eddyk3r/GymLog/commit/0c0993ab26c7046ac11a7ca07938dfba3a2c3671) | commit history |
| S4-P1 | personalization: muscle group picker, search and journal | [CatalogExercitii.jsx](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/CatalogExercitii.jsx), [App.jsx](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx) | press a group, search, press + Add |

## Stage 5 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S5-R1 | list kept in useState, in App | [App.jsx#L147](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L147) | read |
| S5-R2 | toggling changes state and card look | [App.jsx#L160-L164](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L160-L164), [ExercitiuCard.jsx#L25-L33](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuCard.jsx#L25-L33) | click a checkbox in "My exercises" |
| S5-R3 | delete removes the item | [App.jsx#L166-L168](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L166-L168), [ExercitiuCard.jsx#L36-L43](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuCard.jsx#L36-L43) | click ✕ on a card; after the last one the empty-list message appears |
| S5-R4 | header counter derived, not in state | [App.jsx#L178](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L178) | toggle, watch header |
| S5-R5 | immutable updates (no push, splice, assignment) | [App.jsx#L151-L168](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L151-L168) | read |
| S5-R6 | light / dark toggle: state + data-theme on html | [App.jsx#L170-L175](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L170-L175), [App.jsx#L190-L196](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L190-L196), [App.css#L530-L560](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.css#L530-L560) | click the button, both system themes |
| S5-R7 | no console warnings; README + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/main/README.md), [ai-log/etapa-05.md](https://github.com/eddyk3r/GymLog/blob/main/ai-log/etapa-05.md) | F12, Console |
| S5-R8 | commit "Stage 5" pushed | [commits](https://github.com/eddyk3r/GymLog/commit/ab742fd327f7e9e9d8718bc985a354f4517f66a1) | commit history |

## Stage 6 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S6-R1 | npm run api starts, route shows JSON | [frontend/package.json](https://github.com/eddyk3r/GymLog/blob/main/frontend/package.json), [frontend/db.json](https://github.com/eddyk3r/GymLog/blob/main/frontend/db.json) | open localhost:3001/exercitii |
| S6-R2 | data no longer in React code | [App.jsx#L15](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L15) (`useState([])`) | read |
| S6-R3 | loading message while waiting | [App.jsx#L101](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L101) | start the API with --delay 4000 |
| S6-R4 | error message when API is down | [App.jsx#L102-L106](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L102-L106) | stop npm run api, refresh |
| S6-R5 | fetch only in api.js, URL from env | [api.js#L1-L10](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/api.js#L1-L10), [.env.example](https://github.com/eddyk3r/GymLog/blob/main/frontend/.env.example) | search for fetch |
| S6-R6 | README Stage 6 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/main/README.md), [ai-log/etapa-06.md](https://github.com/eddyk3r/GymLog/blob/main/ai-log/etapa-06.md) | read |
| S6-R7 | commit "Stage 6" pushed | [commit](https://github.com/eddyk3r/GymLog/commit/f49cb351272e0c02bedff6cf877c93eedf6583fa) | commit history |

## Stage 7 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S7-R1 | controlled form: value + onChange on every field | [ExercitiuForm.jsx#L72-L130](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuForm.jsx#L72-L130) | read |
| S7-R2 | empty name shows an error, nothing is sent | [ExercitiuForm.jsx#L34-L40](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuForm.jsx#L34-L40) (`valideaza`), [#L45-L49](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuForm.jsx#L45-L49) | submit empty, watch Network |
| S7-R3 | added exercise shows in the list and survives refresh | [App.jsx#L47-L50](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L47-L50) (`handleAdd`), [api.js#L21-L26](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/api.js#L21-L26) | add, refresh |
| S7-R4 | toggle and delete survive refresh | [App.jsx#L52-L69](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/App.jsx#L52-L69), [api.js#L28-L37](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/api.js#L28-L37) | toggle / delete, refresh |
| S7-R5 | button disabled while sending, form cleared only on success | [ExercitiuForm.jsx#L42-L69](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuForm.jsx#L42-L69) | --delay 3000; stop API and submit |
| S7-R6 | tw.json and the data-testid attributes from table 7.3 | [tw.json](https://github.com/eddyk3r/GymLog/blob/main/tw.json), [ExercitiuCard.jsx#L25-L51](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuCard.jsx#L25-L51), [ExercitiuList.jsx#L5-L9](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuList.jsx#L5-L9) | querySelectorAll in the console |
| S7-R7 | README Stage 7 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/main/README.md), [ai-log/etapa-07.md](https://github.com/eddyk3r/GymLog/blob/main/ai-log/etapa-07.md) | read |
| S7-R8 | commit "Stage 7" pushed | [commits](https://github.com/eddyk3r/GymLog/commit/202aed3e50992fa1fb86010bc83995cb783ae29a) | commit history |

## Stage 8 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S8-R1 | header navigation changes page without reload | [App.jsx#L14-L20](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/App.jsx#L14-L20), [Layout.jsx#L45-L55](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components/Layout.jsx#L45-L55), [#L68](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components/Layout.jsx#L68) (`Outlet`) | click links, watch Network |
| S8-R2 | click on an item opens its detail page | [ExercitiuCard.jsx#L31-L37](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components/ExercitiuCard.jsx#L31-L37), [ExercitiuDetaliuPage.jsx](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages/ExercitiuDetaliuPage.jsx) | click a title |
| S8-R3 | refresh on the detail URL works; missing id shows an error | [ExercitiuDetaliuPage.jsx#L11-L38](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages/ExercitiuDetaliuPage.jsx#L11-L38), [#L62-L74](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages/ExercitiuDetaliuPage.jsx#L62-L74), [api.js#L21-L24](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/api.js#L21-L24) | refresh /exercitii/1, open /exercitii/999 |
| S8-R4 | unknown URL shows the app 404 page | [App.jsx#L19](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/App.jsx#L19) (`path="*"`), [NotFoundPage.jsx](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages/NotFoundPage.jsx) | open /ceva |
| S8-R5 | each component has its .module.css; index.css only shared styles | [src/components](https://github.com/eddyk3r/GymLog/tree/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components), [src/pages](https://github.com/eddyk3r/GymLog/tree/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages), [index.css](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/index.css) | read |
| S8-R6 | data-testid attributes from tables 7.3 and 8.2; detail route /exercitii/:id | [Layout.jsx#L45](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components/Layout.jsx#L45), [ExercitiuCard.jsx](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components/ExercitiuCard.jsx), [ExercitiuDetaliuPage.jsx#L81-L92](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages/ExercitiuDetaliuPage.jsx#L81-L92), [NotFoundPage.jsx#L8](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages/NotFoundPage.jsx#L8), [tw.json](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/tw.json) | querySelector in the console |
| S8-R7 | README Stage 8 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/README.md), [ai-log/etapa-08.md](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/ai-log/etapa-08.md) | read |
| S8-R8 | commit "Stage 8" pushed | [commit](https://github.com/eddyk3r/GymLog/commit/b5905081d4927c3ef43c74579ecc494c6df26703) | commit history |
| S8-P1 | personalization: exercise catalog with muscle group filter, video pop-up and add to journal | [CatalogPage.jsx](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/pages/CatalogPage.jsx), [ExercitiuModal.jsx](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components/ExercitiuModal.jsx), [GrupeBar.jsx](https://github.com/eddyk3r/GymLog/blob/8342fc4c7f923fc855246d595179a71d3bbbae5f/frontend/src/components/GrupeBar.jsx) | open /catalog, press a group, click an exercise, press Add |

## Stage 9 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S9-R1 | npm run dev in backend/ starts the API on 3001 | [backend/package.json](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/package.json), [server.js](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/src/server.js) | run it, open /health |
| S9-R2 | all five routes answer with the right codes | [routes/exercitii.js#L33-L74](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/src/routes/exercitii.js#L33-L74), [#L20-L31](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/src/routes/exercitii.js#L20-L31) (`gasesteIndex`) | curl commands from README |
| S9-R3 | invalid data returns 400 with a clear message | [validation.js#L52-L90](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/src/validation.js#L52-L90), [routes/exercitii.js#L46-L54](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/src/routes/exercitii.js#L46-L54) | POST with empty title |
| S9-R4 | React app works with json-server removed | [frontend/package.json](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/frontend/package.json), [api.js#L10-L17](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/frontend/src/api.js#L10-L17) | stop everything but backend |
| S9-R5 | no CORS errors in the browser console | [app.js#L10](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/src/app.js#L10) (cors), [.env.example](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/backend/.env.example) | open console |
| S9-R6 | README Stage 9 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/README.md), [ai-log/etapa-09.md](https://github.com/eddyk3r/GymLog/blob/ced5f7b0e9d841de6abe24b69775173ffde54d13/ai-log/etapa-09.md) | read |
| S9-R7 | commit "Stage 9" pushed | [commit](https://github.com/eddyk3r/GymLog/commit/da05186037f9ed8c0e957c8c6dbec6ae0f37214b) | commit history |

## Stage 10 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S10-R1 | three tables with primary and foreign keys | [database/schema.sql#L29-L92](https://github.com/eddyk3r/GymLog/blob/main/database/schema.sql#L29-L92) | read |
| S10-R2 | data survives server and container restart | [docker-compose.yml#L17-L21](https://github.com/eddyk3r/GymLog/blob/main/docker-compose.yml#L17-L21) (volume), [server.js#L13-L20](https://github.com/eddyk3r/GymLog/blob/main/backend/src/server.js#L13-L20) | restart, refresh |
| S10-R3 | list shows the group name via JOIN | [routes/exercitii.js#L10-L17](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/exercitii.js#L10-L17) (`SELECT_EXERCITIU`), [routes/grupe.js](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/grupe.js) | open the list |
| S10-R4 | add, edit, toggle, delete from the UI | [ExercitiuDetaliuPage.jsx#L78-L100](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/pages/ExercitiuDetaliuPage.jsx#L78-L100), [#L131-L153](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/pages/ExercitiuDetaliuPage.jsx#L131-L153), [#L216-L233](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/pages/ExercitiuDetaliuPage.jsx#L216-L233), [ExercitiuForm.jsx](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/ExercitiuForm.jsx) | try each |
| S10-R5 | no SQL built from client values | [routes/exercitii.js](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/exercitii.js) (all queries use `?`, columns from `COLOANE`), [routes/istoric.js](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/istoric.js) | search for `${` in queries |
| S10-R6 | .env not on GitHub, app user is not root | [.gitignore](https://github.com/eddyk3r/GymLog/blob/main/.gitignore), [backend/.env.example](https://github.com/eddyk3r/GymLog/blob/main/backend/.env.example), [docker-compose.yml#L10-L14](https://github.com/eddyk3r/GymLog/blob/main/docker-compose.yml#L10-L14) | repo file list |
| S10-R7 | compose up starts the DB, down -v resets it | [docker-compose.yml](https://github.com/eddyk3r/GymLog/blob/main/docker-compose.yml) | run both |
| S10-R8 | README Stage 10 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/main/README.md), [ai-log/etapa-10.md](https://github.com/eddyk3r/GymLog/blob/main/ai-log/etapa-10.md) | read |
| S10-R9 | commit "Stage 10" pushed | [commits](https://github.com/eddyk3r/GymLog/commit/1b652f3a46d81871a736bb1263ae9674b09c255a) | commit history |

## Stage 11 checklist

| ID | Requirement | Where (permalink) | How to check |
|----|-------------|-------------------|--------------|
| S11-R1 | register creates an account; password stored only as a bcrypt hash | [routes/auth.js#L27-L58](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/auth.js#L27-L58), [database/schema.sql#L100-L107](https://github.com/eddyk3r/GymLog/blob/main/database/schema.sql#L100-L107) | `SELECT parola_hash FROM users` |
| S11-R2 | wrong login returns 401 with a message that does not say what was wrong | [routes/auth.js#L60-L78](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/auth.js#L60-L78) | wrong password, unknown email |
| S11-R3 | protected route returns 401 without token | [app.js#L25-L28](https://github.com/eddyk3r/GymLog/blob/main/backend/src/app.js#L25-L28), [middleware/auth.js](https://github.com/eddyk3r/GymLog/blob/main/backend/src/middleware/auth.js) | curl without header |
| S11-R4 | two users see different lists | [routes/exercitii.js#L70-L77](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/exercitii.js#L70-L77) (`req.user.id`) | log in as Ana, then Bogdan |
| S11-R5 | another user's item gives 404 on read, update and delete | [routes/exercitii.js#L55-L68](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/exercitii.js#L55-L68) (`loadExercitiu`) | curl with Ana's token on Bogdan's id |
| S11-R6 | user_id comes only from req.user.id | [routes/exercitii.js](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/exercitii.js), [routes/istoric.js](https://github.com/eddyk3r/GymLog/blob/main/backend/src/routes/istoric.js) | search for `DEMO_USER_ID`, `req.body.user_id` |
| S11-R7 | refresh keeps the session, logout closes it | [AuthContext.jsx#L12-L26](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/auth/AuthContext.jsx#L12-L26), [ProtectedRoute.jsx](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/auth/ProtectedRoute.jsx), [Layout.jsx](https://github.com/eddyk3r/GymLog/blob/main/frontend/src/components/Layout.jsx) | refresh, then Ieșire |
| S11-R8 | README Stage 11 section + AI log | [README.md](https://github.com/eddyk3r/GymLog/blob/main/README.md), [ai-log/etapa-11.md](https://github.com/eddyk3r/GymLog/blob/main/ai-log/etapa-11.md) | read |
| S11-R9 | commit "Stage 11" pushed | [commits](https://github.com/eddyk3r/GymLog/commit/1b652f3a46d81871a736bb1263ae9674b09c255a) | commit history |
