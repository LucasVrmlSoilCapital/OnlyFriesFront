import { useAppTopBarLogic } from "../../hooks";
import { TopBar } from "../design";

export const AppTopBar = () => {
  const { session, person, goToStartPage } = useAppTopBarLogic();

  // Collée en haut et non fixe : elle garde sa place dans la page, qui n'a pas à connaître sa hauteur.
  return (
    <div data-testid="app-top-bar" className="sticky top-0 z-40">
      <TopBar session={session} person={person} onGoToStartPage={goToStartPage} />
    </div>
  );
};
