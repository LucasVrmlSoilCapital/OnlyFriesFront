-- Une partie jouée hors session n'a pas de `session_id`.
ALTER TABLE "public"."game_score" ALTER COLUMN "session_id" DROP NOT NULL;
