import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useTooLatePageLogic } from "../hooks";
import { MessageScreen } from "../components/design";
import { LoadingScreen } from "../components/layout/LoadingScreen";

export const TooLatePage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { ownerName, isLoading } = useTooLatePageLogic();

  if (isLoading) {
    return <LoadingScreen testId="too-late-loading-screen" />;
  }

  // Without the session, the page cannot name anyone: it keeps the invitation only.
  const message = ownerName
    ? t("errors.tooLate.ownerClosed", { ownerName })
    : t("errors.tooLate.ownerUnknown");

  return (
    <MessageScreen
      mascot={<img src="/mascot/sad.svg" alt={t("errors.tooLate.sadMascot")} className="mx-auto h-40" />}
      title={t("errors.tooLate.title")}
      text={message}
      onGoToStartPage={() => navigate("/")}
    />
  );
};
