ALTER TABLE app_user
    ADD COLUMN person_id BIGINT references person(id) ON DELETE SET NULL;