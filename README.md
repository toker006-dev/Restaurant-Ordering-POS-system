# Restaurant Ordering and POS

Takes prepaid orders at counter-service restaurants in Laos and gets each one to the kitchen on an Order Ticket. Past decisions are in [docs/adr](docs/adr).

So far, staff can log in to their own Restaurant, take a Counter Order for cash and see its Order Ticket on screen, in Lao or English. **The sample logins are written below and nothing yet limits password guesses**, so don't put it on a public address.

## Tech stack

| Part | Used for |
| --- | --- |
| TypeScript | All code |
| Next.js and React | Customer pages, staff pages and the server, in one project |
| Tailwind CSS 4 | All styling |
| PostgreSQL 18 | Database |
| Drizzle ORM | Tables, queries and migrations |
| Zod | Checking what the browser sends |
| Vitest | Tests of the business rules |
| Playwright | Tests in the browser |

## Start the project

You need:

- Node.js 24 (or 22.12 and later in the 22 series)
- PostgreSQL 18, running on your computer
- Google Chrome, for the browser test

1. Install the packages:

   ```
   npm install
   ```

2. Copy `.env.example` to `.env`, then replace `YOUR_PASSWORD` on both lines with your PostgreSQL password. Git ignores `.env`.

3. Create the development and test databases, add the tables, and load the sample Restaurant with its two logins:

   ```
   npm run db:create
   npm run db:migrate
   npm run db:seed
   ```

   These are safe to run again. They keep what is already there.

4. Start it, then open <http://localhost:3000>:

   ```
   npm run dev
   ```

5. Log in with one of the sample logins:

   | Username         | Password          |
   | ---------------- | ----------------- |
   | `sample-owner`   | `sample-password` |
   | `sample-cashier` | `sample-password` |

## Add a Restaurant

There is no public sign-up. This command asks for the Restaurant's name and its first Owner's username and password, and adds both to the development database:

```
npm run restaurant:create
```

The new Restaurant starts with an empty menu. Editing menus comes later. Short names and usernames beginning `sample` are kept for the sample Restaurant, because its password is public.

A login lasts 7 days. When the built project runs (`npm run build`, then `npm start`), the login cookie is only sent over HTTPS or to `localhost`.

## Run the tests

| Command                | What it checks                                                                |
| ---------------------- | ----------------------------------------------------------------------------- |
| `npm test`             | The business rules, against the test database                                 |
| `npm run test:browser` | A full Counter Order in Chrome. Builds the project first, and uses port 3100 |
| `npm run typecheck`    | Types                                                                         |
| `npm run lint`         | Code style                                                                    |

Both kinds of test update the test database's tables by themselves. They never touch the development database.

## Where things are

- `src/application`: every business rule, as actions such as `takeCounterOrder`. It is given its database and clock from outside, so tests can control them. Staff actions are made with `staffAction` in `access.ts`, which checks the login and the role, and takes the Restaurant from the login.
- `src/app`, `src/components`: the screens. They only call the actions above.
- `src/app/globals.css`: the Tailwind theme, which holds the only colours, text sizes and weights the project uses. Everything else is styled with Tailwind classes in the components, so there are no other CSS files.
- `src/web`: what the screens need from the request, such as who is logged in and the language.
- `src/i18n/messages`: all screen text, in Lao and English.
- `src/db`: tables and migrations. After changing `schema.ts`, run `npm run db:generate -- --name what_changed`, then `npm run db:migrate`.
- `src/sample`: the sample Restaurant.
- `tests/application`, `tests/browser`: the tests.
