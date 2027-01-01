import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getSession, joinSession } from '../../api/sessions';
import { parseSession } from '../../api/parseSession';
import { LostMascot, MessageScreen } from '../design';
import { LoadingScreen } from '../layout/LoadingScreen';
import { OrderPage } from '../../pages/OrderPage';

interface SessionRouterProps {
  user: any;
}

export const SessionRouter: React.FC<SessionRouterProps> = ({ user }) => {
  const { sessionCode } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [shouldShowOrderPage, setShouldShowOrderPage] = useState(false);
  const [hasSessionLoadFailed, setHasSessionLoadFailed] = useState(false);

  useEffect(() => {
    const checkSessionStatus = async () => {
      if (!sessionCode || !user?.id) return;

      try {
        setIsLoading(true);
        setHasSessionLoadFailed(false);
        const session = parseSession(await getSession(sessionCode));

        // A paid order is locked: no way back to the menu
        if (session.user_command?.has_refund) {
          navigate(`/session/${sessionCode}/confirmation`, { replace: true });
          return;
        }

        // While the orders are open, show the order page
        const isOrderingOver = session.is_closed || session.is_ordered;
        if (!isOrderingOver) {
          // A person who came through the session link has no order yet
          if (!session.user_command) {
            await joinSession(sessionCode);
          }

          setShouldShowOrderPage(true);
          return;
        }

        // Once the orders are closed or placed, the owner manages the session from their page, even with no items
        const userHasItems = session.user_command?.items && session.user_command.items.length > 0;

        if (session.isMainUser || userHasItems) {
          navigate(`/session/${sessionCode}/confirmation`, { replace: true });
        } else {
          navigate(`/session/${sessionCode}/too-late`, { replace: true });
        }

      } catch (error) {
        console.error("❌ Error while checking the session status:", error);
        setHasSessionLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    };

    checkSessionStatus();
  }, [sessionCode, user?.id, navigate]);

  if (isLoading) {
    return <LoadingScreen testId="session-loading-screen" />;
  }

  if (hasSessionLoadFailed) {
    return <SessionErrorScreen sessionCode={sessionCode} onGoToStartPage={() => navigate("/")} />;
  }

  if (shouldShowOrderPage) {
    return <OrderPage user={user} />;
  }

  // Should not happen, because we redirect: show a loader just in case
  return <LoadingScreen testId="session-loading-screen" />;
};

const SessionErrorScreen: React.FC<{ sessionCode: string | undefined; onGoToStartPage: () => void }> = ({
  sessionCode,
  onGoToStartPage,
}) => {
  const { t } = useTranslation();

  return (
    <MessageScreen
      mascot={<LostMascot className="mx-auto h-40" />}
      title={t("session.openFailure.title", { code: sessionCode })}
      text={t("session.openFailure.text")}
      onGoToStartPage={onGoToStartPage}
    />
  );
};
