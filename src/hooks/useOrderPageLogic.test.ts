import { renderHook, waitFor } from "@testing-library/react";
import { useOrderPageLogic } from "./useOrderPageLogic";
import { getSession } from "../api/sessions";

jest.mock("../api/sessions");
jest.mock("./useMenu", () => {
  const menu = { menuData: [{ id: "fries", options: [] }], isLoading: false };
  return { useMenu: () => menu };
});

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ sessionCode: "OPEN01" }),
    useNavigate: () => () => {},
  }),
  { virtual: true }
);

const user = { id: "ada" };

describe("useOrderPageLogic", () => {
  test("the cart has no service fee when the company pays", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { is_paid_by_company: true, user_command: { items: [] }, users_command: [] },
    });

    const { result } = renderHook(() => useOrderPageLogic(user));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.serviceFee).toBe(0);
  });

  test("the creator of the session pays no service fee", async () => {
    const creatorCommand = { user_id: "ada", items: [] };

    (getSession as jest.Mock).mockResolvedValue({
      session: { is_paid_by_company: false, user_command: creatorCommand, users_command: [creatorCommand] },
    });

    const { result } = renderHook(() => useOrderPageLogic(user));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.serviceFee).toBe(0);
  });

  test("the cart is filled again with the saved order and its options", async () => {
    const mayonnaise = {
      group_uuid: "sauces",
      group_name: { fr: "Sauces" },
      selection_id: 7,
      choice_name: { fr: "Mayonnaise" },
      price_unit: 0.8,
    };
    const savedItem = { id: 1, uuid_fritzy: "fries", number: 2, extras: [mayonnaise] };

    (getSession as jest.Mock).mockResolvedValue({
      session: { user_command: { items: [savedItem] }, users_command: [] },
    });

    const { result } = renderHook(() => useOrderPageLogic(user));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.cart).toMatchObject([
      {
        quantity: 2,
        item: { id: "fries" },
        selectedOptions: [
          { optionId: "sauces", optionName: "Sauces", choices: [{ choiceId: 7, choiceName: "Mayonnaise", price: 0.8 }] },
        ],
      },
    ]);
  });
});
