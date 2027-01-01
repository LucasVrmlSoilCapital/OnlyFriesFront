import { useAppTopBarLogic } from "../../hooks";
import { TopBar } from "../design";
import { ProfileWindow } from "../profile/ProfileWindow";

export const AppTopBar = () => {
  const { session, person, isProfileOpen, closeProfile, goToStartPage } = useAppTopBarLogic();

  // Sticky, not fixed: it keeps its place in the page, and the content starts below it without a margin.
  // The top-bar spacing gives the height of the bar to the fixed elements.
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
