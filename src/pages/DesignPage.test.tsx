import { render, screen } from "@testing-library/react";
import { DesignPage } from "./DesignPage";

const colorTokens = [
  { name: "page", role: "Le fond de page, jaune frite", hex: "#FFC72C" },
  { name: "ink", role: "Le texte, les contours et les ombres", hex: "#34190A" },
  { name: "block", role: "Le fond d'un bloc : tuile, plaque, champ, fenêtre", hex: "#FFF3D1" },
  { name: "paper", role: "Le ticket, le bandeau, le fond d'une image", hex: "#FFFBEF" },
  { name: "action", role: "La seule action principale d'un écran", hex: "#D42E17" },
  { name: "alert", role: "Pas payé, fermé, erreur", hex: "#D42E17" },
  { name: "ok", role: "Payé, ouvert, réussi", hex: "#26793F" },
  { name: "disabled", role: "Le fond d'un contrôle désactivé", hex: "#E3D5B0" },
  { name: "disabled-ink", role: "Le texte d'un contrôle désactivé", hex: "#6B5B47" },
];

describe("DesignPage", () => {
  test("each color is listed with its name, role and hex value", () => {
    render(<DesignPage />);

    for (const { name, role, hex } of colorTokens) {
      const colorItem = screen.getByRole("listitem", { name });
      expect(colorItem).toHaveTextContent(name);
      expect(colorItem).toHaveTextContent(role);
      expect(colorItem).toHaveTextContent(hex);
    }
  });

  test("the three fonts are shown with their family and weights", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "display" })).toHaveTextContent("Lilita One 400");
    expect(screen.getByRole("listitem", { name: "body" })).toHaveTextContent("Rubik 400, 500, 700");
    expect(screen.getByRole("listitem", { name: "till" })).toHaveTextContent("IBM Plex Mono 400, 500");
  });

  test("the outline, the two shadows and the two radii are shown under their names", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "border-line" })).toHaveTextContent("border-line");
    expect(screen.getByRole("listitem", { name: "shadow-hard" })).toHaveTextContent("shadow-hard");
    expect(screen.getByRole("listitem", { name: "shadow-hard-sm" })).toHaveTextContent("shadow-hard-sm");
    expect(screen.getByRole("listitem", { name: "rounded-block" })).toHaveTextContent("rounded-block");
    expect(screen.getByRole("listitem", { name: "rounded-sticker" })).toHaveTextContent("rounded-sticker");
  });

  test("the page states which colors take white text and which are never text on the page background", () => {
    render(<DesignPage />);

    expect(screen.getByText("Texte blanc sur action, alert et ok.")).toBeInTheDocument();
    expect(screen.getByText("Jamais action ni alert comme couleur de texte sur page.")).toBeInTheDocument();
  });
});
