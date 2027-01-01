import { fireEvent, render, screen } from "@testing-library/react";
import { TooLatePage } from "./TooLatePage";
import { getSession } from "../api/sessions";
import type { Mock } from "vitest";

vi.mock("../api/sessions");

const mockNavigate = vi.fn();

vi.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ sessionCode: "OPEN01" }),
    useNavigate: () => mockNavigate,
  })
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
    (getSession as Mock).mockResolvedValue({ session: closedSession });
  });

  test("a yellow page tells the person who closed the orders, with the sad mascot", async () => {
    render(<TooLatePage />);

    expect(
      await screen.findByText("Grace Hopper closed the orders of this session. Join the next one a bit earlier!")
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Too late, the orders are closed" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bintje is crying, its fries went soggy" })).toHaveAttribute(
      "src",
      "/mascot/sad.svg"
    );
    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(getSession).toHaveBeenCalledWith("OPEN01");
  });

  test("the button goes to the start page", async () => {
    render(<TooLatePage />);

    fireEvent.click(await screen.findByRole("button", { name: "Back to the start page" }));

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  test("an owner without a name is named by their email", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...closedSession, owner_name: null } });

    render(<TooLatePage />);

    expect(await screen.findByText(/^owner@example.com closed the orders/)).toBeInTheDocument();
  });

  test("while the session loads, the jumping fries show and no message", () => {
    (getSession as Mock).mockReturnValue(new Promise(() => {}));

    render(<TooLatePage />);

    expect(screen.getByTestId("too-late-loading-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(screen.getAllByTestId("fry")).toHaveLength(3);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  test("when the session cannot load, the page invites the person to the next session without naming the owner", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    (getSession as Mock).mockRejectedValue(new Error("Session not found"));

    render(<TooLatePage />);

    expect(await screen.findByText("Join the next session a bit earlier!")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Too late, the orders are closed" })).toBeInTheDocument();
  });
});
