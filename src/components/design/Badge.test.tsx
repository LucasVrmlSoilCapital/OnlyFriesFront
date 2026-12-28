import { render, screen } from "@testing-library/react";
import { Badge } from "./Badge";

describe("Badge", () => {
  test("each kind of badge shows its text in its own colors", () => {
    render(
      <>
        <Badge variant="ok">A payé</Badge>
        <Badge variant="alert">N'a pas payé</Badge>
        <Badge variant="neutral">En attente</Badge>
        <Badge variant="empty">Rien encore</Badge>
      </>
    );

    expect(screen.getByText("A payé")).toHaveClass("bg-ok", "text-white");
    expect(screen.getByText("N'a pas payé")).toHaveClass("bg-alert", "text-white");
    expect(screen.getByText("En attente")).toHaveClass("bg-block", "text-ink");
    expect(screen.getByText("Rien encore")).toHaveClass("border-dashed", "border-ink", "text-ink");
    expect(screen.getByText("Rien encore")).not.toHaveClass("bg-block");
  });
});
