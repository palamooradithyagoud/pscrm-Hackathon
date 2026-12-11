-- Add optional metadata columns present in the JEE Main PYQ dataset
ALTER TABLE questions
    ADD COLUMN IF NOT EXISTS paper_source TEXT,
    ADD COLUMN IF NOT EXISTS image_url TEXT,
    ADD COLUMN IF NOT EXISTS hint TEXT,
    ADD COLUMN IF NOT EXISTS repeat_frequency INT DEFAULT 1,
    ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS answer_verified BOOLEAN DEFAULT TRUE;
