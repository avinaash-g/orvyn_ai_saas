-- Audit trail for every plan-change attempt (applied, rejected, or errored),
-- written by controllers/userController.js#upgradeUserPlan. This is what
-- lets you actually answer "who upgraded, when, and via what path" — which
-- you need both for support/dispute handling and to notice abuse attempts
-- (a burst of "rejected" / "unverified_request" rows is a signal someone is
-- probing the endpoint).

CREATE TABLE IF NOT EXISTS subscription_events (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    status TEXT NOT NULL,        -- 'applied' | 'rejected' | 'error'
    source TEXT NOT NULL,        -- 'billing_webhook' | 'manual_dev_override' | 'unverified_request' | 'invalid_plan' | 'exception'
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS subscription_events_user_id_idx ON subscription_events (user_id);
CREATE INDEX IF NOT EXISTS subscription_events_status_idx ON subscription_events (status);
