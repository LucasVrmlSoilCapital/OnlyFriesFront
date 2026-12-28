import { useNavigate } from "react-router-dom";
import { MessageScreen } from "../components/design";

export const TooLatePage = () => {
  const navigate = useNavigate();

  return (
    <MessageScreen
      mascot={<img src="/mascot/sad.svg" alt="La mascotte pleure, ses frites sont ramollies" className="mx-auto h-40" />}
      title="Trop tard, les commandes sont clôturées"
      text="La commande de cette session est déjà passée. Rejoignez la prochaine un peu plus tôt !"
      onGoToStartPage={() => navigate("/")}
    />
  );
};
