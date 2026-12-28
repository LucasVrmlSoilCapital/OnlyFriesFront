import { fireEvent, render, screen } from "@testing-library/react";
import { TooLatePage } from "./TooLatePage";
import { getSession } from "../api/sessions";

jest.mock("../api/sessions");

const mockNavigate = jest.fn();

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ sessionCode: "OPEN01" }),
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

const closedSession = {
  is_closed: true,
  is_ordered: false,
  owner_name: "Grace Hopper",
  owner_email: "owner@example.com",
  user_command: null,
};

describe("TooLatePage", () => {
  beforeEach(() => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedSession });
  });

  test("a yellow page tells the person who closed the orders, with the sad mascot", async () => {
    render(<TooLatePage />);

    expect(
      await screen.findByText("Grace Hopper a clôturé les commandes de cette session. Rejoignez la prochaine un peu plus tôt !")
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Trop tard, les commandes sont clôturées" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "La mascotte pleure, ses frites sont ramollies" })).toHaveAttribute(
      "src",
      "/mascot/sad.svg"
    );
    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(getSession).toHaveBeenCalledWith("OPEN01");
  });

  test("the button goes to the start page", async () => {
    render(<TooLatePage />);

    fireEvent.click(await screen.findByRole("button", { name: "Retour à l'accueil" }));

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  test("an owner without a name is named by their email", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closedSession, owner_name: null } });

    render(<TooLatePage />);

    expect(await screen.findByText(/^owner@example.com a clôturé les commandes/)).toBeInTheDocument();
  });

  test("while the session loads, the jumping fries show and no message", () => {
    (getSession as jest.Mock).mockReturnValue(new Promise(() => {}));

    render(<TooLatePage />);

    expect(screen.getByTestId("too-late-loading-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(screen.getAllByTestId("fry")).toHaveLength(3);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  test("when the session cannot load, the page invites the person to the next session without naming the owner", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getSession as jest.Mock).mockRejectedValue(new Error("Session not found"));

    render(<TooLatePage />);

    expect(await screen.findByText("Rejoignez la prochaine session un peu plus tôt !")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Trop tard, les commandes sont clôturées" })).toBeInTheDocument();
  });
});
