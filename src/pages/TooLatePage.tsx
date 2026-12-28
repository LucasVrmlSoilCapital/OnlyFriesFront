import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSession } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { MessageScreen } from "../components/design";

export const TooLatePage = () => {
  const navigate = useNavigate();
  const { sessionCode } = useParams();
  const [ownerName, setOwnerName] = useState<string | null>(null);

  useEffect(() => {
    const loadOwnerName = async () => {
      const session = parseSession(await getSession(sessionCode as string));
      setOwnerName(session.owner_name || session.owner_email);
    };

    loadOwnerName();
  }, [sessionCode]);

  return (
    <MessageScreen
      mascot={<img src="/mascot/sad.svg" alt="La mascotte pleure, ses frites sont ramollies" className="mx-auto h-40" />}
      title="Trop tard, les commandes sont clôturées"
      text={`${ownerName} a clôturé les commandes de cette session. Rejoignez la prochaine un peu plus tôt !`}
      onGoToStartPage={() => navigate("/")}
    />
  );
};
