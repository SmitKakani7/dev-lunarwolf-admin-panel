-- Create attendance_status enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE attendance_status AS ENUM ('PRESENT', 'ABSENT', 'LEAVE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Create leave_type_enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE leave_type_enum AS ENUM ('FULL_DAY', 'HALF_DAY');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Create leave_status_enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE leave_status_enum AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Create crm_lead_assignment_history table
CREATE TABLE IF NOT EXISTS public.crm_lead_assignment_history (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  lead_id uuid NULL,
  assigned_to uuid NULL,
  assigned_by uuid NULL,
  assigned_at timestamp with time zone NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT crm_lead_assignment_history_pkey PRIMARY KEY (id),
  CONSTRAINT crm_lead_assignment_history_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT crm_lead_assignment_history_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT crm_lead_assignment_history_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES crm_leads (id) ON DELETE CASCADE
);

-- Create crm_lead_activities table
CREATE TABLE IF NOT EXISTS public.crm_lead_activities (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  lead_id uuid NULL,
  activity_type character varying(100) NOT NULL,
  description text NOT NULL,
  created_by uuid NULL,
  created_at timestamp with time zone NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT crm_lead_activities_pkey PRIMARY KEY (id),
  CONSTRAINT crm_lead_activities_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT crm_lead_activities_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES crm_leads (id) ON DELETE CASCADE
);

-- Create indexes for crm_lead_activities
CREATE INDEX IF NOT EXISTS idx_crm_lead_activities_lead_id ON public.crm_lead_activities USING btree (lead_id);

-- Create hrms_attendance table
CREATE TABLE IF NOT EXISTS public.hrms_attendance (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  date date NOT NULL,
  clock_in timestamp with time zone NOT NULL,
  clock_out timestamp with time zone NULL,
  total_hours numeric(5, 2) NULL DEFAULT 0.00,
  status public.attendance_status NOT NULL DEFAULT 'PRESENT'::attendance_status,
  notes text NULL,
  sessions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  session_count integer NULL DEFAULT 0,
  CONSTRAINT hrms_attendance_pkey PRIMARY KEY (id),
  CONSTRAINT uq_hrms_attendance_user_date UNIQUE (user_id, date)
);

-- Create indexes for hrms_attendance
CREATE INDEX IF NOT EXISTS idx_hrms_attendance_user ON public.hrms_attendance USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_hrms_attendance_date ON public.hrms_attendance USING btree (date);
CREATE INDEX IF NOT EXISTS idx_hrms_attendance_user_date ON public.hrms_attendance USING btree (user_id, date);

-- Create hrms_leaves table
CREATE TABLE IF NOT EXISTS public.hrms_leaves (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  leave_date date NOT NULL,
  leave_type public.leave_type_enum NOT NULL DEFAULT 'FULL_DAY'::leave_type_enum,
  reason text NULL,
  status public.leave_status_enum NOT NULL DEFAULT 'PENDING'::leave_status_enum,
  approved_by uuid NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT hrms_leaves_pkey PRIMARY KEY (id),
  CONSTRAINT uq_hrms_leaves_user_date UNIQUE (user_id, leave_date),
  CONSTRAINT hrms_leaves_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE SET NULL
);

-- Create indexes for hrms_leaves
CREATE INDEX IF NOT EXISTS idx_hrms_leaves_user ON public.hrms_leaves USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_hrms_leaves_date ON public.hrms_leaves USING btree (leave_date);
CREATE INDEX IF NOT EXISTS idx_hrms_leaves_status ON public.hrms_leaves USING btree (status);

-- Add RLS policies if needed
ALTER TABLE public.crm_lead_assignment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hrms_leaves ENABLE ROW LEVEL SECURITY;
