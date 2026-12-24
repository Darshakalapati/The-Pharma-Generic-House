-- 0022 — Sunday Test Day settings.
--
-- The walk-in window for lab tests and the technician's arrival time used to be
-- written by hand into a dozen sentences, and had drifted into three different
-- answers across the site. They are now three settings that every one of those
-- sentences reads (see lib/test-day.ts), edited under Settings in the admin.
--
-- `settings` is (key text unique, value jsonb). ON CONFLICT DO NOTHING so
-- re-running never overwrites times the admin has since changed.

insert into settings (key, value) values ('test_day_start', to_jsonb('10:00'::text))
on conflict (key) do nothing;

insert into settings (key, value) values ('test_day_end', to_jsonb('12:00'::text))
on conflict (key) do nothing;

insert into settings (key, value) values ('technician_minutes', to_jsonb(45))
on conflict (key) do nothing;
