ALTER TABLE "users" ADD COLUMN "avatar_url" text;--> statement-breakpoint
UPDATE "users" SET "avatar_url" = "doctor_profiles"."avatar_url" FROM "doctor_profiles" WHERE "doctor_profiles"."user_id" = "users"."id";--> statement-breakpoint
ALTER TABLE "doctor_profiles" DROP COLUMN "avatar_url";
