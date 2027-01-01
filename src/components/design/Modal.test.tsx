import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmationModal, MessageModal, ModalWindow } from "./Modal";

const paymentConfirmationTexts = {
  question: "Vous avez bien payé ?",
  detail: "Après ce clic, votre commande n'est plus modifiable.",
  confirmLabel: "J'ai payé",
  cancelLabel: "Annuler",
};

const missingCodeMessageTexts = {
  title: "Code de session manquant",
  text: "Veuillez entrer un code de session.",
  closeLabel: "Fermer",
};

// Like a page: a button opens the confirmation, and the answer closes it.
const PageWithConfirmation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Payer</button>
      {isOpen && (
        <ConfirmationModal
          {...paymentConfirmationTexts}
          onConfirm={close}
          onCancel={close}
        />
      )}
    </>
  );
};

describe("ConfirmationModal", () => {
  test("a screen reader gets the confirmation as a dialog named by its question, with its detail and its two actions", () => {
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    const dialog = screen.getByRole("dialog", { name: "Vous avez bien payé ?" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveTextContent("Après ce clic, votre commande n'est plus modifiable.");
    expect(within(dialog).getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "J'ai payé" })).toBeInTheDocument();
  });

  test("the confirmation is a block window with the outline and the hard shadow over a dimmed page", () => {
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    expect(screen.getByRole("dialog")).toHaveClass("bg-block", "border-line", "border-ink", "rounded-block", "shadow-hard");
    expect(screen.getByTestId("modal-backdrop")).toHaveClass("fixed", "inset-0", "bg-ink/60");
  });

  test("opening the confirmation moves the keyboard focus to its cancel action", () => {
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    expect(screen.getByRole("button", { name: "Annuler" })).toHaveFocus();
  });

  test("Tab from the last action of the modal comes back to its first one", () => {
    render(
      <>
        <ConfirmationModal
          {...paymentConfirmationTexts}
          onConfirm={() => {}}
          onCancel={() => {}}
        />
        <button>Derrière la fenêtre</button>
      </>
    );

    userEvent.tab();
    expect(screen.getByRole("button", { name: "J'ai payé" })).toHaveFocus();

    userEvent.tab();

    expect(screen.getByRole("button", { name: "Annuler" })).toHaveFocus();
  });

  test("Shift+Tab from the first action of the modal goes to its last one", () => {
    render(
      <>
        <button>Devant la fenêtre</button>
        <ConfirmationModal
          {...paymentConfirmationTexts}
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </>
    );

    userEvent.tab({ shift: true });

    expect(screen.getByRole("button", { name: "J'ai payé" })).toHaveFocus();
  });

  test("Shift+Tab after a click on the text of the modal stays inside it", () => {
    render(
      <>
        <button>Devant la fenêtre</button>
        <ConfirmationModal
          {...paymentConfirmationTexts}
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </>
    );

    userEvent.click(screen.getByText("Après ce clic, votre commande n'est plus modifiable."));
    expect(screen.getByRole("dialog")).toHaveFocus();

    userEvent.tab({ shift: true });

    expect(screen.getByRole("button", { name: "J'ai payé" })).toHaveFocus();
  });

  test("closing the confirmation gives the focus back to the control that opened it", () => {
    render(<PageWithConfirmation />);
    userEvent.click(screen.getByRole("button", { name: "Payer" }));

    userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Payer" })).toHaveFocus();
  });

  test("Escape cancels the confirmation", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    userEvent.keyboard("{esc}");

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("a click outside the window cancels the confirmation", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    userEvent.click(screen.getByTestId("modal-backdrop"));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("a click inside the window cancels nothing", () => {
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );

    userEvent.click(screen.getByText("Après ce clic, votre commande n'est plus modifiable."));

    expect(onCancel).not.toHaveBeenCalled();
  });

  test("each action of the confirmation tells the caller which one the person chose", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    userEvent.click(screen.getByRole("button", { name: "J'ai payé" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test("a drag that starts in the window and ends outside it cancels nothing", () => {
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );
    const backdrop = screen.getByTestId("modal-backdrop");

    fireEvent.mouseDown(screen.getByText("Après ce clic, votre commande n'est plus modifiable."));
    fireEvent.mouseUp(backdrop);
    // The browser sends the click to the element that holds both the start and the end of the gesture: here the backdrop.
    fireEvent.click(backdrop);

    expect(onCancel).not.toHaveBeenCalled();
  });

  test("a drag that starts outside the window and ends in it cancels nothing", () => {
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        {...paymentConfirmationTexts}
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );
    const backdrop = screen.getByTestId("modal-backdrop");

    fireEvent.mouseDown(backdrop);
    fireEvent.mouseUp(screen.getByText("Après ce clic, votre commande n'est plus modifiable."));
    fireEvent.click(backdrop);

    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe("MessageModal", () => {
  test("a screen reader gets the message as a dialog named by its title, with its text and one action", () => {
    render(<MessageModal {...missingCodeMessageTexts} onClose={() => {}} />);

    const dialog = screen.getByRole("dialog", { name: "Code de session manquant" });
    expect(dialog).toHaveTextContent("Veuillez entrer un code de session.");
    expect(within(dialog).getAllByRole("button")).toHaveLength(1);
  });

  test("the action of the message closes it", () => {
    const onClose = vi.fn();
    render(<MessageModal {...missingCodeMessageTexts} onClose={onClose} />);

    userEvent.click(screen.getByRole("button", { name: "Fermer" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("Escape closes the message", () => {
    const onClose = vi.fn();
    render(<MessageModal {...missingCodeMessageTexts} onClose={onClose} />);

    userEvent.keyboard("{esc}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("a click outside the window closes the message", () => {
    const onClose = vi.fn();
    render(<MessageModal {...missingCodeMessageTexts} onClose={onClose} />);

    userEvent.click(screen.getByTestId("modal-backdrop"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("ModalWindow", () => {
  test("opening a window moves the keyboard focus to its first control, a checkbox included", () => {
    render(
      <ModalWindow title="Chicken burger" onCancel={() => {}} actions={<button>Ajouter</button>}>
        <input type="checkbox" aria-label="Andalouse" />
      </ModalWindow>
    );

    expect(screen.getByRole("checkbox", { name: "Andalouse" })).toHaveFocus();
  });

  test("Shift+Tab from the first enabled control of a window with a disabled field stays inside it", () => {
    render(
      <>
        <button>Devant la fenêtre</button>
        <ModalWindow title="Chicken burger" onCancel={() => {}} actions={<button>Ajouter</button>}>
          <input type="checkbox" aria-label="Andalouse" disabled />
          <input type="checkbox" aria-label="Algérienne" />
        </ModalWindow>
      </>
    );
    screen.getByRole("checkbox", { name: "Algérienne" }).focus();

    userEvent.tab({ shift: true });

    expect(screen.getByRole("button", { name: "Ajouter" })).toHaveFocus();
  });

  test("the content of a window scrolls, and its summary and actions stay below it", () => {
    render(
      <ModalWindow
        title="Chicken burger"
        onCancel={() => {}}
        summary={<p>Total</p>}
        actions={<button>Ajouter</button>}
      >
        <p>Les options</p>
      </ModalWindow>
    );

    // The tests do not load Tailwind: the classes are the only sign of the layout.
    const content = screen.getByTestId("modal-content");
    expect(screen.getByRole("dialog")).toHaveClass("flex", "flex-col", "max-h-full");
    expect(content).toHaveClass("min-h-0", "overflow-y-auto");
    expect(content).toHaveTextContent("Les options");
    expect(content).not.toContainElement(screen.getByText("Total"));
    expect(content).not.toContainElement(screen.getByRole("button", { name: "Ajouter" }));
  });
});
