import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  test("a person with items in a closed session gets the confirmation page instead of the menu", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { is_closed: true, is_ordered: false, user_command: { items: [{}] } },
    });

    renderSessionPage("OPEN01");

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/confirmation", { replace: true })
    );
    expect(screen.queryByText("Menu")).not.toBeInTheDocument();
  });

  test("a person who never joined a closed session is told it is too late, without joining it", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { is_closed: true, is_ordered: false, user_command: null },
    });

    renderSessionPage("OPEN01");

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/too-late", { replace: true })
    );
    expect(joinSession).not.toHaveBeenCalled();
  });

  test("the owner of a closed session gets their page, even with no items", async () => {
    const ownCommand = { user_id: "ada", has_refund: false, items: [] };
    (getSession as jest.Mock).mockResolvedValue({
      session: { is_closed: true, is_ordered: false, user_command: ownCommand, users_command: [ownCommand] },
    });

    renderSessionPage("OPEN01");

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/confirmation", { replace: true })
    );
  });

  test("the owner of an ordered session gets their page, even with no items", async () => {
    const ownCommand = { user_id: "ada", has_refund: false, items: [] };
    (getSession as jest.Mock).mockResolvedValue({
      session: { is_closed: false, is_ordered: true, user_command: ownCommand, users_command: [ownCommand] },
    });

    renderSessionPage("OPEN01");

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/confirmation", { replace: true })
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

  test("while the session is checked, a yellow page shows the jumping fries and no text", () => {
    (getSession as jest.Mock).mockReturnValue(new Promise(() => {}));

    renderSessionPage("OPEN01");

    expect(screen.getByTestId("session-loading-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(screen.getAllByTestId("fry")).toHaveLength(3);
    expect(screen.queryByText(/Vérification/)).not.toBeInTheDocument();
  });

  test("a session that cannot be opened shows the lost mascot on a yellow page, with what to do", async () => {
    (getSession as jest.Mock).mockRejectedValue(new Error("Session not found"));

    renderSessionPage("WRONG1");

    expect(await screen.findByRole("heading", { name: "Impossible d'ouvrir la session WRONG1" })).toBeInTheDocument();
    expect(screen.getByText("Vérifiez le code ou réessayez plus tard.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bintje a perdu son chemin" })).toBeInTheDocument();
    expect(screen.getByTestId("question-mark")).toHaveClass("motion-safe:animate-question-mark-tilt");
    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
  });

  test("the button of a session that cannot be opened goes back to the start page", async () => {
    (getSession as jest.Mock).mockRejectedValue(new Error("Session not found"));
    renderSessionPage("WRONG1");

    fireEvent.click(await screen.findByRole("button", { name: "Retour à l'accueil" }));

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });
});
