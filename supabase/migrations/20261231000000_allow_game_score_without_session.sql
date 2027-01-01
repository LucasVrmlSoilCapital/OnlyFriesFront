-- A game played outside a session has no `session_id`.
ALTER TABLE "public"."game_score" ALTER COLUMN "session_id" DROP NOT NULL;
