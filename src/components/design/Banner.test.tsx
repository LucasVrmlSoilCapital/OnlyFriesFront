import { render, screen } from "@testing-library/react";
import { Banner } from "./Banner";

describe("Banner", () => {
  test("an alert banner is announced with its tag and its message", () => {
    render(
      <Banner variant="alert" tag="FERMÉ">
        La friterie est fermée.
      </Banner>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("FERMÉ");
    expect(screen.getByRole("alert")).toHaveTextContent("La friterie est fermée.");
  });

  test("a neutral banner shows its tag and its message without announcing them", () => {
    render(
      <Banner variant="neutral" tag="INFO">
        Les commandes partent à 11h30.
      </Banner>
    );

    expect(screen.getByText("INFO")).toBeInTheDocument();
    expect(screen.getByText("Les commandes partent à 11h30.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("the banner has the paper background and the outline", () => {
    render(
      <Banner variant="alert" tag="FERMÉ">
        La friterie est fermée.
      </Banner>
    );

    expect(screen.getByRole("alert")).toHaveClass("bg-paper", "border-line", "border-ink", "rounded-block", "shadow-hard");
  });

  test("the tag takes the color of the banner's kind", () => {
    render(
      <>
        <Banner variant="alert" tag="FERMÉ">
          La friterie est fermée.
        </Banner>
        <Banner variant="neutral" tag="INFO">
          Les commandes partent à 11h30.
        </Banner>
      </>
    );

    expect(screen.getByText("FERMÉ")).toHaveClass("bg-alert");
    expect(screen.getByText("INFO")).toHaveClass("bg-block");
  });
});
