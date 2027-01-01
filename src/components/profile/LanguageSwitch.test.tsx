import { fireEvent, render, screen, within } from "@testing-library/react";
import { LanguageSwitch } from "./LanguageSwitch";

describe("LanguageSwitch", () => {
  test("each language is named in its own words, and the current one is pressed", () => {
    render(<LanguageSwitch />);

    const languageSwitch = within(screen.getByRole("group", { name: "Language" }));
    expect(languageSwitch.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
    expect(languageSwitch.getByRole("button", { name: "Français" })).toHaveAttribute("aria-pressed", "false");
  });

  test("a click on a language shows the app in it at once", () => {
    render(<LanguageSwitch />);

    fireEvent.click(screen.getByRole("button", { name: "Français" }));

    expect(screen.getByRole("group", { name: "Langue" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Français" })).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.lang).toBe("fr");
  });
});
