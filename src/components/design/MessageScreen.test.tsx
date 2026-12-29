import { fireEvent, render, screen } from "@testing-library/react";
import { MessageScreen } from "./MessageScreen";

describe("MessageScreen", () => {
  test("a yellow page shows the mascot, the title and the text", () => {
    render(
      <MessageScreen
        mascot={<img alt="Bintje a perdu son chemin" />}
        title="Rien ici"
        text="Repartez de l'accueil."
        onGoToStartPage={() => {}}
      />
    );

    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(screen.getByRole("img", { name: "Bintje a perdu son chemin" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Rien ici" })).toBeInTheDocument();
    expect(screen.getByText("Repartez de l'accueil.")).toBeInTheDocument();
  });

  test("the button asks to go to the start page", () => {
    const onGoToStartPage = jest.fn();
    render(<MessageScreen mascot={null} title="Rien ici" text="Repartez." onGoToStartPage={onGoToStartPage} />);

    fireEvent.click(screen.getByRole("button", { name: "Retour à l'accueil" }));

    expect(onGoToStartPage).toHaveBeenCalledTimes(1);
  });
});
