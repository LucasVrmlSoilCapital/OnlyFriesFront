-- The Fritzy friterie of the session. NULL: the usual friterie.
ALTER TABLE "public"."session" ADD COLUMN "friterie_id" "uuid";
