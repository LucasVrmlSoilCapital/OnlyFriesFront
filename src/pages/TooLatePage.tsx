import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSession } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { FriesLoader, MessageScreen } from "../components/design";
import { YELLOW_SCREEN_CLASSES } from "../components/design/yellowScreenClasses";

export const TooLatePage = () => {
  const navigate = useNavigate();
  const { sessionCode } = useParams();
  const [ownerName, setOwnerName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadOwnerName = async () => {
      try {
        const session = parseSession(await getSession(sessionCode as string));
        setOwnerName(session.owner_name || session.owner_email);
      } catch (error) {
        console.error("❌ Erreur lors du chargement de la session:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadOwnerName();
  }, [sessionCode]);

  if (isLoading) {
    return (
      <div data-testid="too-late-loading-screen" className={YELLOW_SCREEN_CLASSES}>
        <FriesLoader />
      </div>
    );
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
