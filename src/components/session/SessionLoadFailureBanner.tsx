import React from "react";
import { Banner } from "../design";

export const SessionLoadFailureBanner: React.FC = () => (
  <Banner variant="alert" tag="ERREUR">
    La session n'a pas pu être chargée. Rechargez la page.
  </Banner>
);
