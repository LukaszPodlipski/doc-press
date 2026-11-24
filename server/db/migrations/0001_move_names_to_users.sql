ALTER TABLE "users" ADD COLUMN "first_name" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "last_name" text;--> statement-breakpoint
UPDATE "users" SET "first_name" = "doctor_profiles"."first_name", "last_name" = "doctor_profiles"."last_name" FROM "doctor_profiles" WHERE "doctor_profiles"."user_id" = "users"."id";--> statement-breakpoint
UPDATE "users" SET "first_name" = split_part("email", '@', 1), "last_name" = '' WHERE "first_name" IS NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "first_name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "last_name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "doctor_profiles" DROP COLUMN "first_name";--> statement-breakpoint
ALTER TABLE "doctor_profiles" DROP COLUMN "last_name";
