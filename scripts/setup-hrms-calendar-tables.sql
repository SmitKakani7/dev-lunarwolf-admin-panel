-- Create hrms_monthly_calendar table
CREATE TABLE IF NOT EXISTS public.hrms_monthly_calendar (
  id uuid NOT null DEFAULT gen_random_uuid (),
  year integer NOT null,
  month integer NOT null,
  custom_on_dates date[] NOT null DEFAULT '{}'::date[],
  custom_off_dates date[] NOT null DEFAULT '{}'::date[],
  created_at timestamp with time zone NOT null DEFAULT now(),
  updated_at timestamp with time zone NOT null DEFAULT now(),
  default_off_days text[] NULL DEFAULT '{}'::text[],
  CONSTRAINT hrms_monthly_calendar_pkey PRIMARY KEY (id),
  CONSTRAINT uq_hrms_monthly_calendar UNIQUE (year, month),
  CONSTRAINT chk_hrms_month CHECK (
    (
      (month >= 1)
      and (month <= 12)
    )
  ),
  CONSTRAINT chk_hrms_year CHECK (
    (
      (year >= 2000)
      and (year <= 2100)
    )
  )
) TABLESPACE pg_default;

-- Create hrms_default_off_days table
CREATE TABLE IF NOT EXISTS public.hrms_default_off_days (
  id uuid NOT null DEFAULT gen_random_uuid (),
  default_off_days text[] NOT null DEFAULT '{}'::text[],
  updated_at timestamp with time zone NOT null DEFAULT now(),
  CONSTRAINT hrms_default_off_days_pkey PRIMARY KEY (id)
) TABLESPACE pg_default;
