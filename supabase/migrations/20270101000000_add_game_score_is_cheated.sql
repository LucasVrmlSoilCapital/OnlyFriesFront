-- Marks a game whose score proves cheating. The games already recorded are not marked.
ALTER TABLE "public"."game_score" ADD COLUMN "is_cheated" boolean NOT NULL DEFAULT false;
