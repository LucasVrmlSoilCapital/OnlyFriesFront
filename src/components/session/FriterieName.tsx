import React from "react";

/** La friterie de la session. Rien ne s'affiche tant que son nom est inconnu. */
export const FriterieName: React.FC<{ name: string | null }> = ({ name }) =>
  name === null ? null : <p className="font-medium">Friterie : {name}</p>;
