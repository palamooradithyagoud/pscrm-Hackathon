-- Phase 1 Execution Scope: Core Practice, Doubt Queue, Mock Tests & Roadmaps
-- Target: Supabase PostgreSQL

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Segregated Question & PYQ Bank
CREATE TABLE IF NOT EXISTS questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_code TEXT NOT NULL CHECK (exam_code IN ('TG_EAMCET', 'AP_EAMCET', 'JEE_MAIN', 'NEET', 'JEE_ADVANCED')),
    subject TEXT NOT NULL,
    chapter TEXT NOT NULL,
    topic TEXT NOT NULL,
    year INT,
    shift TEXT,
    difficulty TEXT NOT NULL DEFAULT 'Intermediate' CHECK (difficulty IN ('Basic', 'Intermediate', 'Advanced')),
    question_type TEXT NOT NULL DEFAULT 'MCQ' CHECK (question_type IN ('MCQ', 'NUMERICAL')),
    expected_time_seconds INT NOT NULL DEFAULT 90,
    marks_correct FLOAT NOT NULL DEFAULT 4,
    marks_incorrect FLOAT NOT NULL DEFAULT -1,
    content_latex TEXT NOT NULL,
    options_json JSONB,
    correct_answer TEXT NOT NULL,
    solution_latex TEXT,
    video_solution_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_filters
    ON questions (exam_code, subject, chapter, topic, year, difficulty, question_type);

-- 2. Central Student Knowledge Profile (Shared telemetry contract)
CREATE TABLE IF NOT EXISTS topic_mastery (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    exam_code TEXT NOT NULL,
    subject TEXT NOT NULL,
    chapter TEXT NOT NULL,
    topic TEXT NOT NULL,
    attempts_count INT DEFAULT 0,
    correct_count INT DEFAULT 0,
    avg_time_seconds FLOAT DEFAULT 0,
    mastery_score FLOAT DEFAULT 0.50, -- <0.45 Weak | 0.45-0.75 Moderate | >0.75 Strong
    last_practiced_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, exam_code, subject, chapter, topic)
);

CREATE INDEX IF NOT EXISTS idx_topic_mastery_user_exam
    ON topic_mastery (user_id, exam_code, subject, chapter);

-- 3. Spaced-Repetition Doubt Queue
CREATE TABLE IF NOT EXISTS doubt_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'unresolved'
        CHECK (status IN ('unresolved', 'reviewed', 'cleared')),
    failure_tag TEXT NOT NULL
        CHECK (failure_tag IN ('Concept Gap', 'Formula Forgot', 'Calculation / Silly Mistake', 'Time Trap')),
    student_note TEXT,
    review_streak INT DEFAULT 0,
    next_review_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '3 days'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_doubt_queue_due
    ON doubt_queue (user_id, status, next_review_at);

-- 4. Mock Tests & Test Attempts
CREATE TABLE IF NOT EXISTS mock_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    exam_code TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('shift', 'custom', 'friend_sprint', 'mistake_replay', 'prerequisite_recovery')),
    title TEXT NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 180 CHECK (duration_minutes BETWEEN 5 AND 240),
    question_ids UUID[] NOT NULL,
    config_json JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    mock_test_id UUID NOT NULL REFERENCES mock_tests(id) ON DELETE CASCADE,
    exam_code TEXT NOT NULL,
    mode TEXT NOT NULL,
    score FLOAT DEFAULT 0,
    max_score FLOAT DEFAULT 0,
    accuracy FLOAT DEFAULT 0,
    total_time_seconds INT DEFAULT 0,
    stamina_drop BOOLEAN DEFAULT FALSE,
    first_third_accuracy FLOAT,
    final_third_accuracy FLOAT,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted')),
    started_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_test_attempts_user
    ON test_attempts (user_id, exam_code, submitted_at DESC);

-- 5. Granular Per-Question Attempts & Behavioral Telemetry
CREATE TABLE IF NOT EXISTS question_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    test_attempt_id UUID REFERENCES test_attempts(id) ON DELETE SET NULL,
    mode TEXT NOT NULL DEFAULT 'practice' CHECK (mode IN ('practice', 'mock', 'sprint', 'doubt_review')),
    selected_answer TEXT,
    is_correct BOOLEAN NOT NULL,
    time_spent_seconds INT NOT NULL DEFAULT 0,
    behavior_tag TEXT CHECK (behavior_tag IN ('Mastered', 'Time Sink', 'Impulsive Guess', 'Conceptual Trap')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_question_attempts_user_q
    ON question_attempts (user_id, question_id, created_at DESC);

-- 6. Friend Sprint Rooms & Participants
CREATE TABLE IF NOT EXISTS sprint_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_code TEXT UNIQUE NOT NULL,
    host_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    exam_code TEXT NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 30 CHECK (duration_minutes BETWEEN 15 AND 90),
    question_ids UUID[] NOT NULL,
    status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'active', 'completed')),
    starts_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sprint_participants (
    room_id UUID NOT NULL REFERENCES sprint_rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    score FLOAT DEFAULT 0,
    accuracy FLOAT DEFAULT 0,
    total_time_seconds INT DEFAULT 0,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    PRIMARY KEY (room_id, user_id)
);

-- 7. Dynamic Chapter Roadmaps
CREATE TABLE IF NOT EXISTS chapter_roadmaps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_code TEXT NOT NULL,
    subject TEXT NOT NULL,
    chapter TEXT NOT NULL,
    sequence_order INT NOT NULL,
    exam_weightage FLOAT DEFAULT 0,
    target_pyq_count INT NOT NULL DEFAULT 30,
    prerequisite_chapter TEXT,
    UNIQUE (exam_code, subject, chapter)
);

CREATE INDEX IF NOT EXISTS idx_chapter_roadmaps_exam_seq
    ON chapter_roadmaps (exam_code, subject, sequence_order);
