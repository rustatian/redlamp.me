-- Remove homework, submissions, feedback, discussion reads, homework sets, and the on-time-five badge.
DELETE FROM earned_badges WHERE id = 'on-time-five';

ALTER TABLE homework_tasks DROP CONSTRAINT homework_tasks_current_submission_id_fkey;

DROP TABLE feedback;
DROP TABLE discussion_reads;
DROP TABLE homework_sets;
DROP TABLE submissions;
DROP TABLE homework_tasks;
DROP TABLE homework;
