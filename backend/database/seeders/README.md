# SmartCoach seed accounts

Run `php artisan db:seed` only against a local or explicitly disposable development database. This command does not reset tables and does not delete existing records.

The seeder creates 100 stable learner identities using addresses from `learners.smartcoach.test`. Their shared initial password is `SmartCoach-Learner-2026!`. Passwords are hashed by Laravel before storage. The configurable administrator is created only when its email does not already exist; use `ADMIN_EMAIL`, `ADMIN_NAME`, and `ADMIN_PASSWORD` to choose its initial values. The legacy administrator password fallback remains `admin` when `ADMIN_PASSWORD` is unset.

Seeded learner rows are updated by their stable email when the seeder is run again. Challenges, tasks, submissions, slots, appointments, inventory links, and notifications use stable natural keys or identifiers for reruns. Rolling review dates follow the application timezone and current date; past slots remain as historical records.

The current schema has no username or bio fields, and no separate achievement, XP transaction, activity event, purchase-history, challenge-category, or peer-review tables. User display names and the existing avatar reference are the profile fields available for seed data. Progress is represented by user XP/level totals and dated challenge submissions; human reviews are appointments; owned shop items are represented by `user_shop_items`. No historical purchase ledger can be reconstructed from that inventory table. Google Meet links remain null because this repository has no supported meeting-link generator.
