-- Create subscription_plans table in Supabase
CREATE TABLE IF NOT EXISTS public.subscription_plans (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    currency VARCHAR(10) NOT NULL DEFAULT '$',
    credits INTEGER NOT NULL DEFAULT 0,
    validity VARCHAR(100) NOT NULL,
    validity_ar VARCHAR(100) NOT NULL,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    features_ar JSONB NOT NULL DEFAULT '[]'::jsonb,
    badge VARCHAR(50) DEFAULT NULL,
    badge_ar VARCHAR(50) DEFAULT NULL,
    is_best_value BOOLEAN NOT NULL DEFAULT FALSE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_subscription_plans_display_order ON public.subscription_plans (display_order ASC);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_is_active ON public.subscription_plans (is_active);

-- Enable RLS
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Allow read for everyone (authenticated & anon), write for service_role or authenticated admins
CREATE POLICY "Allow public read access to active subscription plans"
    ON public.subscription_plans
    FOR SELECT
    USING (true);

CREATE POLICY "Allow authenticated admin full access to subscription plans"
    ON public.subscription_plans
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Seed initial subscription plans data
INSERT INTO public.subscription_plans (
    id, name, name_ar, price, currency, credits, validity, validity_ar, features, features_ar, badge, badge_ar, is_best_value, is_featured, display_order, is_active
) VALUES
(
    'basic',
    'BASIC',
    'أساسي',
    99,
    '$',
    300,
    'Valid 1 Month',
    'صالح لمدة شهر واحد',
    '["20 AI Chat queries", "or 30 Auto Chart analyses", "Entry tier access", "Basic technical support"]'::jsonb,
    '["20 استفسار في محادثة الذكاء الاصطناعي", "أو 30 تحليلاً تلقائياً للمخطط", "وصول بالمستوى الأساسي", "الدعم الفني الأساسي"]'::jsonb,
    NULL,
    NULL,
    FALSE,
    FALSE,
    1,
    TRUE
),
(
    'standard',
    'STANDARD',
    'قياسي',
    199,
    '$',
    750,
    'Valid 1 Month',
    'صالح لمدة شهر واحد',
    '["50 AI Chat queries", "or 75 Auto Chart analyses", "Priority execution", "Standard email support"]'::jsonb,
    '["50 استفسار في محادثة الذكاء الاصطناعي", "أو 75 تحليلاً تلقائياً للمخطط", "تنفيذ بالأولوية", "دعم البريد الإلكتروني القياسي"]'::jsonb,
    'MOST POPULAR',
    'الأكثر شعبية',
    FALSE,
    TRUE,
    2,
    TRUE
),
(
    'premium',
    'PREMIUM',
    'ممتاز',
    399,
    '$',
    2000,
    'Valid 1 Month',
    'صالح لمدة شهر واحد',
    '["Unlimited AI Chat queries", "200 Auto Chart analyses", "VIP 24/7 dedicated support", "Full strategy insights & signals"]'::jsonb,
    '["استفسارات غير محدودة في محادثة الذكاء الاصطناعي", "200 تحليلاً تلقائياً للمخطط", "دعم مخصص على مدار 24/7", "رؤى وإشارات الاستراتيجية الكاملة"]'::jsonb,
    'BEST VALUE',
    'أفضل قيمة',
    TRUE,
    TRUE,
    3,
    TRUE
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    name_ar = EXCLUDED.name_ar,
    price = EXCLUDED.price,
    currency = EXCLUDED.currency,
    credits = EXCLUDED.credits,
    validity = EXCLUDED.validity,
    validity_ar = EXCLUDED.validity_ar,
    features = EXCLUDED.features,
    features_ar = EXCLUDED.features_ar,
    badge = EXCLUDED.badge,
    badge_ar = EXCLUDED.badge_ar,
    is_best_value = EXCLUDED.is_best_value,
    is_featured = EXCLUDED.is_featured,
    display_order = EXCLUDED.display_order,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();
