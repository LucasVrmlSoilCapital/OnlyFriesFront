import { useNavigate } from "react-router-dom";
import { useTooLatePageLogic } from "../hooks";
import { MessageScreen } from "../components/design";
import { LoadingScreen } from "../components/layout/LoadingScreen";

export const TooLatePage = () => {
  const navigate = useNavigate();
  const { ownerName, isLoading } = useTooLatePageLogic();

  if (isLoading) {
    return <LoadingScreen testId="too-late-loading-screen" />;
  }

  // Sans la session, la page ne peut nommer personne : elle garde seulement l'invitation
  const message = ownerName
    ? `${ownerName} a clôturé les commandes de cette session. Rejoignez la prochaine un peu plus tôt !`
    : "Rejoignez la prochaine session un peu plus tôt !";

  return (
    <MessageScreen
      mascot={<img src="/mascot/sad.svg" alt="La mascotte pleure, ses frites sont ramollies" className="mx-auto h-40" />}
      title="Trop tard, les commandes sont clôturées"
      text={message}
      onGoToStartPage={() => navigate("/")}
    />
  );
};
