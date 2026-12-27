import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getSession, joinSession } from '../../api/sessions';
import { LoadingSpinner } from '../ui';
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
        
        const response = await getSession(sessionCode);
        const session = response.session;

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
          <Link
            to="/"
            className="inline-flex items-center px-4 py-2 text-brand-700 hover:text-brand-800 hover:bg-cream-400/60 rounded-xl transition-all duration-200"
          >
            Retour à la page d'accueil
          </Link>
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