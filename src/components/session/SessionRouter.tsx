import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSession, joinSession } from '../../api/sessions';
import { parseSession } from '../../api/parseSession';
import { Button, LoadingSpinner } from '../ui';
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

        // Une commande payée est verrouillée : pas de retour au menu
        if (session.user_command?.has_refund) {
          navigate(`/session/${sessionCode}/confirmation`, { replace: true });
          return;
        }

        // Si la commande n'est pas encore passée, afficher la page de commande
        if (!session.is_ordered) {
          // Une personne arrivée par le lien de la session n'a pas encore de commande
          if (!session.user_command) {
            await joinSession(sessionCode);
          }

          setShouldShowOrderPage(true);
          return;
        }

        // Si la commande est passée, vérifier si l'utilisateur a des items
        const userHasItems = session.user_command?.items && session.user_command.items.length > 0;

        if (userHasItems) {
          navigate(`/session/${sessionCode}/confirmation`, { replace: true });
        } else {
          navigate(`/session/${sessionCode}/too-late`, { replace: true });
        }

      } catch (error) {
        console.error("❌ Erreur lors de la vérification du statut:", error);
        setHasSessionLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    };

    checkSessionStatus();
  }, [sessionCode, user?.id, navigate]);

  if (isLoading) {
    return (
      <div className="bg-cream-300 min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <LoadingSpinner size="xl" />
          <p className="text-brand-600 font-medium">Vérification du statut de la session...</p>
        </div>
      </div>
    );
  }

  if (hasSessionLoadFailed) {
    return (
      <div className="bg-cream-300 min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-xl font-bold text-neutral-800">Impossible d'ouvrir la session {sessionCode}</p>
          <p className="text-neutral-600">Vérifiez le code ou réessayez plus tard.</p>
          <Button onClick={() => navigate("/")}>Retour à la page d'accueil</Button>
        </div>
      </div>
    );
  }

  if (shouldShowOrderPage) {
    return <OrderPage user={user} />;
  }

  // Ce cas ne devrait pas arriver car on redirige, mais on retourne un loader au cas où
  return (
    <div className="bg-cream-300 min-h-screen flex items-center justify-center">
      <LoadingSpinner size="xl" />
    </div>
  );
}; 