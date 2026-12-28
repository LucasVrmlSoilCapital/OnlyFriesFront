import { render, screen, waitFor } from "@testing-library/react";
import { SessionRouter } from "./SessionRouter";
import { getSession, joinSession } from "../../api/sessions";

jest.mock("../../api/sessions");
jest.mock("../../pages/OrderPage", () => ({
  OrderPage: () => <div>Menu</div>,
}));

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
let mockSessionCode = "";
const mockNavigate = jest.fn();
jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ sessionCode: mockSessionCode }),
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

const renderSessionPage = (sessionCode: string) => {
  mockSessionCode = sessionCode;

  return render(<SessionRouter user={{ id: "ada" }} />);
};

describe("SessionRouter", () => {
  test("a session code the backend does not know shows an error, not the menu", async () => {
    (getSession as jest.Mock).mockRejectedValue(new Error("Session not found"));

    renderSessionPage("WRONG1");

    expect(await screen.findByText("Impossible d'ouvrir la session WRONG1")).toBeInTheDocument();
    expect(screen.queryByText("Menu")).not.toBeInTheDocument();
  });

  test("a session that is not ordered yet shows the menu", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { is_ordered: false, user_command: { items: [] } } });

    renderSessionPage("OPEN01");

    expect(await screen.findByText("Menu")).toBeInTheDocument();
  });

  test("a person who opens the link of a session they have not joined joins it", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { is_ordered: false, user_command: null } });
    (joinSession as jest.Mock).mockResolvedValue({ data: {} });

    renderSessionPage("OPEN01");

    expect(await screen.findByText("Menu")).toBeInTheDocument();
    expect(joinSession).toHaveBeenCalledWith("OPEN01");
  });

  test("a person with items in an ordered session gets the confirmation page", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { is_ordered: true, user_command: { items: [{}] } } });

    renderSessionPage("OPEN01");

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/confirmation", { replace: true })
    );
  });

  test("a person without items in an ordered session is told it is too late", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { is_ordered: true, user_command: { items: [] } } });

    renderSessionPage("OPEN01");

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/too-late", { replace: true })
    );
  });

  test("a person whose order is paid gets the confirmation page instead of the menu", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { is_ordered: false, user_command: { has_refund: true, items: [{}] } },
    });

    renderSessionPage("OPEN01");

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/confirmation", { replace: true })
    );
    expect(screen.queryByText("Menu")).not.toBeInTheDocument();
  });
});
