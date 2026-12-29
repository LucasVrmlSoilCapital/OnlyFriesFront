CREATE TABLE "public"."game_score" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "session_id" bigint NOT NULL,
    "score" integer,
    "wave" integer,
    "duration_seconds" integer,
    "started_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "ended_at" timestamp with time zone,
    CONSTRAINT "game_score_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "game_score_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE,
    CONSTRAINT "game_score_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."session"("id") ON DELETE CASCADE
);

CREATE INDEX "idx_game_score_session" ON "public"."game_score" USING "btree" ("session_id");

-- Aucune politique : seules les Edge Functions, avec le rôle de service, lisent et écrivent les scores.
ALTER TABLE "public"."game_score" ENABLE ROW LEVEL SECURITY;
