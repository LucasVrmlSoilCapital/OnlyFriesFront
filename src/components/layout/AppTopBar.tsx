import { useAppTopBarLogic } from "../../hooks";
import { TopBar } from "../design";
import { ProfileWindow } from "../profile/ProfileWindow";

export const AppTopBar = () => {
  const { session, person, isProfileOpen, closeProfile, goToStartPage } = useAppTopBarLogic();

  // Collée en haut et non fixe : elle garde sa place dans la page, et le contenu commence dessous sans marge.
  // L'espacement top-bar donne la hauteur de la barre aux éléments fixes.
  return (
    <div data-testid="app-top-bar" className="sticky top-0 z-40">
      <TopBar session={session} person={person} onGoToStartPage={goToStartPage} />
      {person && isProfileOpen && (
        <ProfileWindow
          currentNickname={person.fullName?.trim() ?? ""}
          currentAccessoryIds={person.accessoryIds}
          onClose={closeProfile}
        />
      )}
    </div>
  );
};
