import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getSession } from "../api/sessions";
import { parseSession } from "../api/parseSession";

export const useTooLatePageLogic = () => {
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

  return { ownerName, isLoading };
};
