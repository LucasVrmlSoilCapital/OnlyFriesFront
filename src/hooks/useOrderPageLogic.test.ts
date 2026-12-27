import { renderHook, waitFor } from "@testing-library/react";
import { useOrderPageLogic } from "./useOrderPageLogic";
import { getSession } from "../api/sessions";

jest.mock("../api/sessions");
jest.mock("./useMenu", () => {
  const menu = { menuData: [], isLoading: false };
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
});
