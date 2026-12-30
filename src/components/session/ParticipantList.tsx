import React from "react";
import { Badge, ProfilePicture } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import type { Participant, ParticipantStatus } from "../../hooks/useSessionDetails";

const BADGES_BY_STATUS: Record<ParticipantStatus, { variant: React.ComponentProps<typeof Badge>["variant"]; text: string }> = {
  paid: { variant: "ok", text: "Payé" },
  unpaid: { variant: "alert", text: "Pas payé" },
  ordered: { variant: "neutral", text: "A commandé" },
  nothingToPay: { variant: "neutral", text: "Rien à payer" },
  noOrder: { variant: "empty", text: "Pas de commande" },
};

export const ParticipantList: React.FC<{ participants: Participant[] }> = ({ participants }) => (
  <section aria-label="Statut des participants" className={`space-y-inside p-between ${BLOCK_CLASSES}`}>
    <h3 className="font-display text-heading">Statut des participants</h3>
    <ul className="space-y-tight">
      {participants.map(({ id, name, accessoryIds, status }) => (
        <li key={id} className="flex items-center justify-between gap-tight">
          <span className="flex min-w-0 items-center gap-tight">
            <ProfilePicture accessoryIds={accessoryIds} className="h-10 w-10" />
            <span className="min-w-0 break-words">{name}</span>
          </span>
          <span className="shrink-0">
            <Badge variant={BADGES_BY_STATUS[status].variant}>{BADGES_BY_STATUS[status].text}</Badge>
          </span>
        </li>
      ))}
    </ul>
  </section>
);
