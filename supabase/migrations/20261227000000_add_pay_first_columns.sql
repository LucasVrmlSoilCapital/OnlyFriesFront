ALTER TABLE "public"."session" ADD COLUMN "is_paid_by_company" boolean DEFAULT false NOT NULL;
ALTER TABLE "public"."session" ADD COLUMN "beneficiary_name" "text";
