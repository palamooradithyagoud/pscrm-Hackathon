-- Phase 4: Simple Email+Username Auth & Friend Mock Rooms/Invites

-- 1. Lightweight application users (email + username)
CREATE TABLE IF NOT EXISTS app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    username TEXT NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_login_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users (LOWER(email));

-- 2. Short-lived 6-digit email verification OTPs
CREATE TABLE IF NOT EXISTS email_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    username TEXT NOT NULL,
    otp_code TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_verifications_lookup
    ON email_verifications (LOWER(email), created_at DESC);

-- 3. Extend sprint_rooms for full JEE Friend Mock configuration & decouple from auth.users FK
ALTER TABLE sprint_rooms
    DROP CONSTRAINT IF EXISTS sprint_rooms_host_user_id_fkey;

ALTER TABLE sprint_rooms
    DROP CONSTRAINT IF EXISTS sprint_rooms_duration_minutes_check;

ALTER TABLE sprint_rooms
    ADD CONSTRAINT sprint_rooms_duration_minutes_check
    CHECK (duration_minutes BETWEEN 5 AND 180);

ALTER TABLE sprint_rooms
    ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT 'Friend Mock Test',
    ADD COLUMN IF NOT EXISTS subject TEXT,
    ADD COLUMN IF NOT EXISTS question_count INT NOT NULL DEFAULT 15,
    ADD COLUMN IF NOT EXISTS mock_mode TEXT NOT NULL DEFAULT 'custom',
    ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 4. Extend sprint_participants for individual submission tracking & decouple from auth.users FK
ALTER TABLE sprint_participants
    DROP CONSTRAINT IF EXISTS sprint_participants_user_id_fkey;

ALTER TABLE mock_tests
    DROP CONSTRAINT IF EXISTS mock_tests_creator_id_fkey;

ALTER TABLE test_attempts
    DROP CONSTRAINT IF EXISTS test_attempts_user_id_fkey;

ALTER TABLE question_attempts
    DROP CONSTRAINT IF EXISTS question_attempts_user_id_fkey;

ALTER TABLE sprint_participants
    ADD COLUMN IF NOT EXISTS username TEXT NOT NULL DEFAULT 'Student',
    ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'joined',
    ADD COLUMN IF NOT EXISTS attempt_id UUID,
    ADD COLUMN IF NOT EXISTS correct_count INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS wrong_count INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS unattempted_count INT NOT NULL DEFAULT 0;

-- 5. Email-based GitHub-style collaboration invitations
CREATE TABLE IF NOT EXISTS friend_mock_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES sprint_rooms(id) ON DELETE CASCADE,
    inviter_user_id UUID NOT NULL,
    invitee_email TEXT NOT NULL,
    invite_token TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    responded_at TIMESTAMPTZ,
    UNIQUE (room_id, invitee_email)
);

CREATE INDEX IF NOT EXISTS idx_friend_mock_invites_email
    ON friend_mock_invites (LOWER(invitee_email), status);
