/**
 * La fonction get_last_order, appelée comme le serveur l'appelle, sur des tables en mémoire.
 */
import { USUAL_FRITERIE } from "../config/friterie";

type Row = Record<string, unknown>;

const mockTables: Record<string, Row[]> = {};
// La personne que porte le jeton de l'appel, ou null sans jeton valide
let mockCallerId: string | null = null;

jest.mock("jsr:@supabase/functions-js/edge-runtime.d.ts", () => ({}), { virtual: true });
jest.mock(
  "jsr:@supabase/supabase-js@2",
  () => ({
    createClient: () => ({
      auth: { getUser: async () => ({ data: { user: mockCallerId && { id: mockCallerId } }, error: null }) },
      from: (table: string) => mockQuery(mockTables[table] ?? []),
    }),
  }),
  { virtual: true }
);

// Les seuls filtres dont la fonction se sert
interface MockQuery {
  select: () => MockQuery;
  eq: (column: string, value: unknown) => MockQuery;
  in: (column: string, values: unknown[]) => MockQuery;
  order: (column: string) => MockQuery;
  single: () => Promise<{ data: Row | null; error: { message: string } | null }>;
  then: (resolve: (result: { data: Row[]; error: null }) => void) => void;
}

const mockQuery = (rows: Row[]): MockQuery => ({
  select: () => mockQuery(rows),
  eq: (column: string, value: unknown) => mockQuery(rows.filter((row) => row[column] === value)),
  in: (column: string, values: unknown[]) => mockQuery(rows.filter((row) => values.includes(row[column]))),
  order: (column: string) => mockQuery([...rows].sort((a, b) => Number(a[column]) - Number(b[column]))),
  single: async () => ({ data: rows[0] ?? null, error: rows.length === 1 ? null : { message: "not one row" } }),
  then: (resolve: (result: { data: Row[]; error: null }) => void) => resolve({ data: rows, error: null }),
});

let handle: (request: unknown) => Promise<Response>;

beforeAll(() => {
  const deno = {
    env: { get: (name: string) => (name.endsWith("_KEYS") ? '{"default":"key"}' : "http://supabase") },
    serve: (handler: typeof handle) => {
      handle = handler;
    },
  };
  Object.assign(global, { Deno: deno });
  require("../../supabase/functions/get_last_order/index");
});

const askLastOrder = async (callerId: string | null) => {
  mockCallerId = callerId;

  const response = await handle({ method: "POST", headers: { get: () => null }, json: async () => ({ code: "TODAY1" }) });

  return { status: response.status, body: JSON.parse(await response.text()) };
};

const session = (id: number, fields: Row = {}): Row => ({
  id,
  code: `CODE${id}`,
  user_id: "owner",
  friterie_id: null,
  is_ordered: true,
  is_paid_by_company: false,
  created_at: `2026-12-${20 + id}T12:00:00+01:00`,
  ...fields,
});

const currentSession = session(9, { code: "TODAY1", is_ordered: false, friterie_id: USUAL_FRITERIE.id });

// Une commande avec un seul article, nommé d'après elle pour le reconnaître dans la réponse
const order = (id: number, userId: string, sessionId: number, { paid = true } = {}) => ({
  command: { id, user_id: userId, session_id: sessionId, has_refund: paid },
  item: { id, command_id: id, uuid_fritzy: `dish-${id}`, name: `Plat ${id}`, number: 1, price: 9 },
});

const store = (sessions: Row[], orders: ReturnType<typeof order>[], extras: Row[] = []) => {
  mockTables.session = sessions;
  mockTables.command = orders.map(({ command }) => command);
  mockTables.item = orders.map(({ item }) => item);
  mockTables.item_extra = extras;
};

const dishNames = (body: { items: { name: string }[] }) => body.items.map((item) => item.name);

describe("get_last_order", () => {
  test("a call without a signed-in user is refused", async () => {
    store([currentSession, session(1)], [order(1, "ada", 1)]);

    const answer = await askLastOrder(null);

    expect(answer).toEqual({ status: 401, body: { message: "Unauthorized" } });
  });

  test("the items of the person's most recent order come with their options, without any price", async () => {
    const extra = {
      item_id: 2,
      group_uuid: "sauce",
      selection_id: 7,
      choice_name: { fr: "Andalouse" },
      price_unit: 0.9,
    };
    store([currentSession, session(1), session(2)], [order(1, "ada", 1), order(2, "ada", 2)], [extra]);

    const answer = await askLastOrder("ada");

    expect(answer.status).toBe(200);
    expect(answer.body.items).toEqual([
      {
        uuid_fritzy: "dish-2",
        name: "Plat 2",
        number: 1,
        extras: [{ group_uuid: "sauce", selection_id: 7, choice_name: { fr: "Andalouse" } }],
      },
    ]);
  });

  test("nobody gets the order of someone else", async () => {
    store([currentSession, session(1), session(2)], [order(1, "ada", 1), order(2, "grace", 2)]);

    const adaAnswer = await askLastOrder("ada");
    const newcomerAnswer = await askLastOrder("linus");

    expect(dishNames(adaAnswer.body)).toEqual(["Plat 1"]);
    expect(newcomerAnswer.body.items).toEqual([]);
  });

  test("an order at another friterie is left aside, and a session with no friterie is at the usual one", async () => {
    const elsewhere = session(2, { friterie_id: "moustache-id" });
    store([currentSession, session(1), elsewhere], [order(1, "ada", 1), order(2, "ada", 2)]);

    const answer = await askLastOrder("ada");

    expect(dishNames(answer.body)).toEqual(["Plat 1"]);
  });

  test("an unpaid order, left out of what was ordered, is not a past order", async () => {
    store([currentSession, session(1), session(2)], [order(1, "ada", 1), order(2, "ada", 2, { paid: false })]);

    const answer = await askLastOrder("ada");

    expect(dishNames(answer.body)).toEqual(["Plat 1"]);
  });

  test("a cart saved in a session that was never ordered, and not paid, is not a past order", async () => {
    const neverOrdered = session(2, { is_ordered: false, user_id: "ada" });
    store([currentSession, session(1), neverOrdered], [order(1, "ada", 1), order(2, "ada", 2, { paid: false })]);

    const answer = await askLastOrder("ada");

    expect(dishNames(answer.body)).toEqual(["Plat 1"]);
  });

  test("the owner's order and a company-paid order of an ordered session count without being paid", async () => {
    store([currentSession, session(1, { user_id: "ada" })], [order(1, "ada", 1, { paid: false })]);
    const ownerAnswer = await askLastOrder("ada");

    store([currentSession, session(2, { is_paid_by_company: true })], [order(2, "ada", 2, { paid: false })]);
    const companyAnswer = await askLastOrder("ada");

    expect(dishNames(ownerAnswer.body)).toEqual(["Plat 1"]);
    expect(dishNames(companyAnswer.body)).toEqual(["Plat 2"]);
  });

  test("an unpaid order of a session from before pay-first counts, because its food was ordered", async () => {
    const oldSession = session(1, { created_at: "2026-11-04T12:00:00+01:00" });
    store([currentSession, oldSession], [order(1, "ada", 1, { paid: false })]);

    const answer = await askLastOrder("ada");

    expect(dishNames(answer.body)).toEqual(["Plat 1"]);
  });

  test("the person's order in the current session is not a past order", async () => {
    store([currentSession, session(1)], [order(1, "ada", 1), order(2, "ada", 9)]);

    const answer = await askLastOrder("ada");

    expect(dishNames(answer.body)).toEqual(["Plat 1"]);
  });

  test("a more recent order left with no item gives way to the one before", async () => {
    store([currentSession, session(1), session(2)], [order(1, "ada", 1), order(2, "ada", 2)]);
    mockTables.item = mockTables.item.filter((item) => item.command_id !== 2);

    const answer = await askLastOrder("ada");

    expect(dishNames(answer.body)).toEqual(["Plat 1"]);
  });
});
