import { Position } from "../types/position";

// Une personne qui ferme la demande d'autorisation sans répondre ne déclenche aucune réponse du navigateur.
const POSITION_WAIT_MS = 10_000;

/** Demande la position au navigateur. `null` quand elle est refusée, indisponible ou trop longue à venir. */
export const getBrowserPosition = (): Promise<Position | null> =>
  new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    setTimeout(() => resolve(null), POSITION_WAIT_MS);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      () => resolve(null)
    );
  });
