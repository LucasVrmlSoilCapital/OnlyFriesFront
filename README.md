# OnlyFries

A web app to order fries as a group. One person creates a session, the others add their order, and the creator places one order on [Fritzy](https://app.fritzy.be) and gets paid back by bank transfer.

## What runs where

| Part | Where | Code |
|------|-------|------|
| Front (React, TypeScript, Tailwind, Create React App) | Vercel, `onlyfries-ashy.vercel.app` | `src/` |
| Logins, database, Edge Functions | Supabase, project `OnlyFries` (ref `hpgkbynnponcwemtvtpz`) | `supabase/` |
| Menu, images and opening hours | Fritzy's public API | `src/api/menu.ts`, `src/api/restaurant.ts` |

## Run the front

```sh
npm install
npm start
```

The front reads `REACT_APP_SUPABASE_URL` and `REACT_APP_SUPABASE_PUBLISHABLE_KEY` from `.env`.

## Check before a merge

```sh
rm -rf node_modules/.cache
CI=true npm run build
CI=true npm test -- --watchAll=false
```

Vercel fails the build on any lint warning, such as an unused variable. `CI=true` gives the same result locally. Delete the cache first: a stale cache hides or invents warnings.

## Deploy the front

- A push to `main` deploys the live site.
- A push to any other branch builds a preview. GitHub shows its result on the commit.
- Work on a branch, never on `main`.

## Backend

- `supabase/functions/<name>/index.ts`: the Edge Functions the front calls.
- `supabase/functions/_shared/`: code that several functions use. The front's tests run it too.
- `supabase/schema.sql`: a copy of the database schema, for reference. Changing this file does not change the database.
- `supabase/migrations/`: the SQL files that change the database schema. Run a new one by hand, before you deploy the functions that need it.

The Supabase command line tool is a dev dependency. It needs Docker to download functions and to copy the schema.

```sh
# once per machine
npx supabase login

# run one schema change on the live database
npx supabase db query --remote=hpgkbynnponcwemtvtpz --file supabase/migrations/<file>.sql

# deploy one function after changing it
npx supabase functions deploy <name> --remote=hpgkbynnponcwemtvtpz

# refresh the local copies from Supabase
npx supabase functions download --remote=hpgkbynnponcwemtvtpz
npx supabase db dump --remote=hpgkbynnponcwemtvtpz --schema public -f supabase/schema.sql
```

A function deploy changes the live backend at once. There is no preview for the backend.

Docker creates the downloaded function files as `root`, and git then cannot switch branch. After a download, give them back to your user:

```sh
sudo chown -R $USER supabase/functions
```

### Closing a session

The feature that closes a session goes live with one migration and four function deploys, in this order:

1. Run `supabase/migrations/20261228000000_add_session_is_closed.sql`.
2. Deploy `get_session`, `set_session_is_closed`, `set_items` and `set_has_refund`.

The four functions use the column `session.is_closed`, so they fail when they are deployed before the migration.

### Game scoreboard

The scoreboard of the mini game goes live with one migration and two function deploys, in this order:

1. Run `supabase/migrations/20261229000000_add_game_score.sql`.
2. Deploy `start_game` and `end_game`.

Until then, the game plays and shows the best score of the browser.

### Game without a session

A game that belongs to no session goes live with one migration, two function deploys and then the merge of the front, in this order:

1. Run `supabase/migrations/20261231000000_allow_game_score_without_session.sql`.
2. Deploy `start_game` and `end_game`.
3. Merge the front.

Without the migration, `start_game` fails to store a game that has no session. The two functions still accept the calls of the previous front. A front merged before the deploys cannot send the score of a game without a session.

### Friterie of a session

The choice of the friterie goes live with one migration, two function deploys and then the merge of the front, in this order:

1. Run `supabase/migrations/20261230000000_add_session_friterie_id.sql`.
2. Deploy `create_session` and `get_session`.
3. Merge the front.

The two functions use the column `session.friterie_id`, so they fail when they are deployed before the migration. A front merged before the deploys creates every session with the usual friterie. A session without `friterie_id` uses the usual friterie.

### Names and pictures

A name shown to other people loses the spaces around it and is cut at 24 characters. With each name, the backend gives the accessories of the person's picture, and only those it knows: `supabase/functions/_shared/accountPicture.ts` copies the list of `src/config/accessories.ts`, and a test compares the two.

The name rule and the accessories go live with three function deploys, and no migration, in any order: `get_session`, `get_session_podium` and `end_game`. The deploys and the merge of the front can happen in either order. Until the deploys, the list of people and the scoreboards show the plain head for everyone, and a name is not cut.

### Cheated games

A score that proves a cheat is stored as cheated. Its player sees it ranked. On the end screen, the others see it after the ranked lines, with the tag "Tricheur". The session's podium does not show it to them.

The end screen's button "Tout le classement" opens a window with the best score of all time of every player. `get_full_scoreboard` gives that list. It treats a cheated game as the end screen does: ranked for its player, after the ranked lines and without a rank for the others.

Cheated games and the full list go live with one migration, the merge of the front and then three function deploys, in this order:

1. Run `supabase/migrations/20270101000000_add_game_score_is_cheated.sql`.
2. Merge the front.
3. Deploy `end_game`, `get_session_podium` and `get_full_scoreboard`.

The three functions use the column `game_score.is_cheated`, so they fail when they are deployed before the migration. A front merged after the deploys shows `null.` before a cheated score. Until the deploys, a score that proves a cheat is refused as before, and the window of the button "Tout le classement" says that the scoreboard is not available.
