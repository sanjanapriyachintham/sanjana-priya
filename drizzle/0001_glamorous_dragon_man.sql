CREATE TABLE `career_journeys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`journeyData` longtext NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `career_journeys_id` PRIMARY KEY(`id`),
	CONSTRAINT `career_journeys_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `career_journeys` ADD CONSTRAINT `career_journeys_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;