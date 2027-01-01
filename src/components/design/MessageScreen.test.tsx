import { fireEvent, render, screen } from "@testing-library/react";
import { MessageScreen } from "./MessageScreen";

describe("MessageScreen", () => {
  test("a yellow page shows the mascot, the title and the text", () => {
    render(
      <MessageScreen
        mascot={<img alt="Bintje is lost" />}
        title="Nothing here"
        text="Start again from the start page."
        onGoToStartPage={() => {}}
      />
    );

    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(screen.getByRole("img", { name: "Bintje is lost" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nothing here" })).toBeInTheDocument();
    expect(screen.getByText("Start again from the start page.")).toBeInTheDocument();
  });

  test("the button asks to go to the start page", () => {
    const onGoToStartPage = vi.fn();
    render(<MessageScreen mascot={null} title="Nothing here" text="Start again." onGoToStartPage={onGoToStartPage} />);

    fireEvent.click(screen.getByRole("button", { name: "Back to the start page" }));

    expect(onGoToStartPage).toHaveBeenCalledTimes(1);
  });
});
