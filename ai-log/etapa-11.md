# AI log: Stage 11 (authentication with JWT)

## Conversations
- [Stage 11: authentication with JWT](https://claude.ai/share/e8fa5cae-ea29-4ffc-afa0-7ab7ad139f40) 

## Tool used
Claude (Anthropic), with access to my project folder.

## What I asked
1. To do Stage 11 for GymLog after the stage guide (`TW_Etapa11_Ghid.pdf`): register, login and logout, passwords saved as bcrypt hashes, routes protected with a JWT middleware, and every exercise belonging to the user who created it.
2. To keep the whole app working for each user (journal, catalog, workout mode, stats, body map, progress), in Romanian and English.
3. To write this log and update the README (Stage 11 section, how to run, status, checklist table). Stages 10 and 11 are committed together (agreed with the teacher).

## What the AI gave me
- In `backend/`: `bcryptjs` and `jsonwebtoken` installed; `routes/auth.js` (`POST /auth/register`, `POST /auth/login`, `GET /auth/me`), `middleware/auth.js` (`requireAuth`), `app.js` with `/auth` and `requireAuth` in front of `/exercitii` and `/istoric`, `server.js` refusing to start without a `JWT_SECRET` of at least 32 characters, `JWT_SECRET` and `JWT_EXPIRES_IN` in `.env.example`.
- `DEMO_USER_ID` replaced with `req.user.id` in every query of `routes/exercitii.js` and `routes/istoric.js`.
- `database/schema.sql`: two demo users (Ana and Bogdan, password `parola123` stored as a bcrypt hash) with different exercises.
- In `frontend/`: `api.js` with the token in `localStorage`, the `Authorization` header on every request, logout on 401, and `login` / `register` / `fetchMe`; `auth/AuthContext.jsx`, `auth/ProtectedRoute.jsx`; `pages/LoginPage.jsx`, `pages/RegisterPage.jsx`, `pages/AuthForm.module.css`; `AuthProvider` in `main.jsx`; public and private routes in `App.jsx`; the user's name and the logout button in `Layout.jsx`; the new texts in `texte.js` (RO / EN).
- The README Stage 11 section with the curl commands, the updated "How to run", the status list, the checklist table and this log.

## What was checked
- The server stops with "JWT_SECRET lipsește sau e prea scurt" when the secret is empty or too short.
- With curl: `/exercitii` and `/istoric` without a token, with an invalid token and with an empty `Bearer` give 401; Ana gets her 8 exercises and Bogdan his 5; Bogdan gets 404 on GET, PATCH and DELETE of Ana's exercise 1; a POST with `"user_id": 1` from Bogdan is saved with `user_id = 2`.
- Login with a wrong password, with an unknown email and with an empty body: all 401 "Email sau parolă greșită".
- Register: 201 with a token, the email saved in lower case, a used email 409, an empty name, an invalid email and a short password 400. In the `users` table the passwords appear only as `$2b$10$...` hashes; Ana and Bogdan have the same hash (same seed), Maria a different one.
- The middle part of the token holds only `sub`, `email`, `iat` and `exp`.
- `GET /auth/me` returns the user without the hash; a history entry sent by Bogdan with Ana's `exercitiuId` is saved without the link (`exercitiuId: null`).
- `eslint` passes and `vite build` builds. In a browser (Playwright): `/exercitii/1` without an account goes to `/login`; a wrong password shows the server message; after login as Ana the app returns to `/exercitii/1`; a reload keeps the session; "Ieșire" goes to `/login` and `/` is closed again; Bogdan sees only his exercises and gets "Exercițiul nu există" on `/exercitii/1`; signing up with a used email shows the 409 message; a new account starts with an empty journal and can add exercises; an invalid token in `localStorage` sends the user to `/login`. No errors in the console.

## Problems and how they were solved
- **More pages than in the guide:** besides the journal and the detail page, the catalog, the workout, the body map and the stats also read or change the journal / history, so they all went inside `ProtectedRoute`. `/grupe` stays public, because it is the same list for everyone.
- **The history had its own user filter:** `routes/istoric.js` used the demo user too, so it also got `requireAuth` and `req.user.id`; the link to an exercise is kept only if the exercise belongs to the same user.
- **The page to return to lost the filters:** the catalog keeps the group in the address (`/catalog?grupa=piept`), so the login page returns to `pathname` + `search`, not only to `pathname`.
- **The header no longer fitted on one line** with the user's name and the logout button; the theme button became an icon (the text stays as tooltip and for screen readers) and the spacing of the links got a bit smaller.
- **Server messages in English mode:** the error messages come from the server in Romanian; the form shows them as they are, while the local validation messages follow the chosen language.

## What I learned
- A password is never decrypted: bcrypt only compares; the salt makes the same password look different in every account.
- A JWT can be read by anyone (it is not encrypted), but it cannot be changed without the secret, so the secret must be long, random and never on GitHub.
- Security lives on the server: hiding a link in React protects nothing, the middleware and `AND user_id = ?` do.
- The user id comes only from the token; anything in the body, the address or the query can be changed with curl.
- 404 instead of 403 for someone else's data does not even confirm that the data exists; the same message for a wrong email and a wrong password does not reveal which accounts exist.
- A Context holds the current user for the whole app, and a wrapper route (`ProtectedRoute` with `<Outlet />`) protects a whole group of pages at once.
