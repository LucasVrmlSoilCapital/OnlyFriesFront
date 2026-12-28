import { fireEvent, render, screen, within } from "@testing-library/react";
import { Button, ButtonLink } from "./Button";

describe("Button", () => {
  test("a click on the button calls its action", () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Créer la session</Button>);

    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test("a click on a disabled button calls nothing", () => {
    const onClick = jest.fn();
    render(
      <Button disabled onClick={onClick}>
        Créer la session
      </Button>
    );

    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(onClick).not.toHaveBeenCalled();
  });

  test("a busy button shows the loading spinner and a click on it calls nothing", () => {
    const onClick = jest.fn();
    render(
      <Button busy onClick={onClick}>
        Créer la session
      </Button>
    );
    const button = screen.getByRole("button", { name: /Créer la session/ });

    fireEvent.click(button);

    expect(within(button).getByRole("status", { name: "Chargement" })).toBeInTheDocument();
    expect(onClick).not.toHaveBeenCalled();
  });

  test("the main button is white on action and the secondary one is ink on block", () => {
    render(
      <>
        <Button variant="main">Créer la session</Button>
        <Button variant="secondary">Rejoindre</Button>
      </>
    );

    expect(screen.getByRole("button", { name: "Créer la session" })).toHaveClass("bg-action", "text-white");
    expect(screen.getByRole("button", { name: "Rejoindre" })).toHaveClass("bg-block", "text-ink");
  });

  test("a disabled button takes the disabled colors in place of those of its kind", () => {
    render(
      <Button variant="main" disabled>
        Créer la session
      </Button>
    );

    const button = screen.getByRole("button", { name: "Créer la session" });
    expect(button).toHaveClass("bg-disabled", "text-disabled-ink");
    expect(button).not.toHaveClass("bg-action", "text-white");
  });

  test("each kind of button has the outline and the small hard shadow", () => {
    render(
      <>
        <Button variant="main">Créer la session</Button>
        <Button variant="secondary">Rejoindre</Button>
      </>
    );

    const outlineAndShadow = ["border-line", "border-ink", "shadow-hard-sm"];
    expect(screen.getByRole("button", { name: "Créer la session" })).toHaveClass(...outlineAndShadow);
    expect(screen.getByRole("button", { name: "Rejoindre" })).toHaveClass(...outlineAndShadow);
  });

  test("a round button is a circle, with the colors and the outline of its kind", () => {
    render(
      <Button shape="round" aria-label="Ajouter Grand cornet">
        +
      </Button>
    );

    const button = screen.getByRole("button", { name: "Ajouter Grand cornet" });
    expect(button).toHaveClass("h-10", "w-10", "rounded-full", "bg-action", "border-line");
  });

  test("a link drawn as a button leads to its address, with the look of the main button", () => {
    render(<ButtonLink href="https://app.fritzy.be/r">Commander sur Fritzy</ButtonLink>);

    const link = screen.getByRole("link", { name: "Commander sur Fritzy" });
    expect(link).toHaveAttribute("href", "https://app.fritzy.be/r");
    expect(link).toHaveClass("bg-action", "text-white", "border-line", "shadow-hard-sm", "rounded-block");
  });
});
