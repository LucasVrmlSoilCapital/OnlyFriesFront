import React from "react";
import type { ParseKeys } from "i18next";
import { useTranslation } from "react-i18next";
import { Badge, ProfilePicture } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import type { Participant, ParticipantStatus } from "../../hooks/useSessionDetails";

const BADGES_BY_STATUS: Record<ParticipantStatus, { variant: React.ComponentProps<typeof Badge>["variant"]; textKey: ParseKeys }> = {
  paid: { variant: "ok", textKey: "common.paid" },
  unpaid: { variant: "alert", textKey: "session.participants.unpaid" },
  ordered: { variant: "neutral", textKey: "session.participants.ordered" },
  nothingToPay: { variant: "neutral", textKey: "session.participants.nothingToPay" },
  noOrder: { variant: "empty", textKey: "session.participants.noOrder" },
};

export const ParticipantList: React.FC<{ participants: Participant[] }> = ({ participants }) => {
  const { t } = useTranslation();

  return (
    <section aria-label={t("session.participants.title")} className={`space-y-inside p-between ${BLOCK_CLASSES}`}>
      <h3 className="font-display text-heading">{t("session.participants.title")}</h3>
      <ul className="space-y-tight">
        {participants.map(({ id, name, accessoryIds, status }) => (
          <li key={id} className="flex items-center justify-between gap-tight">
            <span className="flex min-w-0 items-center gap-tight">
              <ProfilePicture accessoryIds={accessoryIds} className="h-10 w-10" />
              <span className="min-w-0 break-words">{name}</span>
            </span>
            <span className="shrink-0">
              <Badge variant={BADGES_BY_STATUS[status].variant}>{t(BADGES_BY_STATUS[status].textKey)}</Badge>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
