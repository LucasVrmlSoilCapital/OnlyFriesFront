import React from "react";
import { FriesLoader } from "../design";
import { YELLOW_SCREEN_CLASSES } from "../design/yellowScreenClasses";

export const LoadingScreen: React.FC<{ testId: string }> = ({ testId }) => (
  <div data-testid={testId} className={YELLOW_SCREEN_CLASSES}>
    <FriesLoader />
  </div>
);
