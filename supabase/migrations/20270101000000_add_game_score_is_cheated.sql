-- Marque une partie dont le score prouve une triche. Les parties déjà enregistrées ne sont pas marquées.
ALTER TABLE "public"."game_score" ADD COLUMN "is_cheated" boolean NOT NULL DEFAULT false;
