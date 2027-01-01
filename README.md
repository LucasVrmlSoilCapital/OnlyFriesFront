# OnlyFries

A web app to order fries as a group. One person creates a session, the others add their order, and the creator places one order on [Fritzy](https://app.fritzy.be) and gets paid back by bank transfer.

## What runs where

| Part | Where | Code |
|------|-------|------|
| Front (React, TypeScript, Tailwind, Vite) | Vercel, `onlyfries-ashy.vercel.app` | `src/` |
| Logins, database, Edge Functions | Supabase, project `OnlyFries` (ref `hpgkbynnponcwemtvtpz`) | `supabase/` |
| Menu, images and opening hours | Fritzy's public API | `src/api/menu.ts`, `src/api/restaurant.ts` |

## Run the front

The front needs Node 22.13 or later.

```sh
npm install
npm start
```

The front reads `REACT_APP_SUPABASE_URL` and `REACT_APP_SUPABASE_PUBLISHABLE_KEY` from `.env`.

## Texts and languages

The app speaks English and French, with [i18next](https://www.i18next.com) and [react-i18next](https://react.i18next.com). The first visit takes the browser's language: French for a French browser, English for any other. A switch in the profile window changes it, and the browser keeps the choice.

- `src/locales/en.ts` is the reference. `src/locales/fr.ts` is typed against it: a key missing or extra in French fails the type check, and so does a key the code asks for that `en.ts` does not hold.
- Both files have one section per area: `common` (shared design components, and the words several areas use), `signIn`, `start`, `session`, `order`, `payment`, `profile`, `errors`, `design`, `game`. Write inside your area's section and keep the blank line and the comment between sections, so that branches merge.
- A key says what the text is for, not what it says: `order.cart.open`, not `order.seeTheCart`.
- A whole sentence is one entry. Never glue a sentence from pieces.
- In French, the app makes the space before `:` `!` `?` `;` and inside `« »` unbreakable (`src/i18n.ts`), so write a plain space in `fr.ts`. A test that compares such a text exactly, as a button name or with `toBe`, writes that space as `\u00a0`.
- `npm run lint` fails on a text written in the code (`eslint-rules/noUntranslatedText.mjs`). It reads every string between tags and in an attribute a person reads. Elsewhere it only sees a string written like a text: it starts with a capital followed by lower case letters, holds an accent, or is a sentence with final punctuation. A lower case text with none of these, kept outside the tags, passes. It skips log lines and the message of an `Error` the code creates, because nobody reads them on the screen. The folders of `NOT_YET_TRANSLATED_FOLDERS` in `eslint.config.mjs` are skipped. For a text that is the same in every language, such as a font's name, disable the rule on its line and say why.

### Get a text

In a component, and in a hook:

```tsx
const { t } = useTranslation();

<p>{t("signIn.signInForm.intro")}</p>;
```

A component that shows a text calls `useTranslation`. The whole app renders again when the language changes, because `App` calls `useTranslation` too. So a price written with `formatPrice` also changes, even in a component that does not call `useTranslation`.

In a util, and in the drawing code of the game's canvas, read the text at the moment it is shown or drawn:

```ts
import { i18n } from "../i18n";

context.fillText(i18n.t("game.banner"), x, y);
```

Do not keep a translated text in a constant, a state or a `useMemo`: it would stay in the old language. Keep the key, and translate when rendering. A table of texts at the top of a module holds keys, typed with `ParseKeys`:

```ts
const BANNER_TEXT_KEYS: Record<Failure, ParseKeys> = { closing: "session.failure.closing" };
```

### Values, plurals, bold parts

A value sits inside its sentence: `"add": "Add {{name}}"`, then `t("common.tile.add", { name })`.

A count takes the two plural forms `_one` and `_other`, and the value is named `count`. French counts 0 as `_one`.

```ts
// en.ts: items_one: "{{count}} item", items_other: "{{count}} items"
t("order.cart.items", { count: totalQuantity });
```

A sentence with a bold or styled part stays one entry, with a named tag, and goes through `Trans`:

```tsx
// en.ts: transfer: "Send <bold>{{amount}}</bold> to <bold>{{name}}</bold>"
<Trans
  t={t}
  i18nKey="payment.transfer"
  values={{ amount, name }}
  components={{ bold: <span className="font-bold" /> }}
/>
```

`Trans` escapes the values itself, so a name typed by a person is never read as a tag.

### Prices, distances, the language itself

`formatPrice` and `formatDistance` follow the language. For another `Intl` format, use `FORMAT_LOCALES[getLanguage()]` from `src/i18n.ts`.

### Tests

Tests run in English by default. A test asserts the English text written out, never the key nor a value read from `en.ts`. `src/testLanguage.ts` has the two ways to ask for French:

- `renderIn("fr", <Page />)` for one test.
- `runTestsInFrench()` at the top of a file, for a page whose texts are not in the language files yet. Remove it when you translate the page.

## Check before a merge

```sh
npm ci
npm run lint
npm run build
npm test -- --run
```

Vercel runs `npm run build`, which fails on a type error. It does not lint: only `npm run lint` fails on a lint warning, such as an unused variable.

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
