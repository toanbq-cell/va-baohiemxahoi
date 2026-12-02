CREATE TABLE public.bhxh_sheets (
  name text PRIMARY KEY,
  position integer NOT NULL DEFAULT 0,
  rows jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.bhxh_sheets TO service_role;
ALTER TABLE public.bhxh_sheets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bhxh_properties (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.bhxh_properties TO service_role;
ALTER TABLE public.bhxh_properties ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bhxh_meta (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  version bigint NOT NULL DEFAULT 0
);
GRANT ALL ON public.bhxh_meta TO service_role;
ALTER TABLE public.bhxh_meta ENABLE ROW LEVEL SECURITY;

INSERT INTO public.bhxh_meta (id, version) VALUES (true, 0);

-- One consistent snapshot of the whole store.
CREATE FUNCTION public.bhxh_load()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'version', (SELECT version FROM public.bhxh_meta WHERE id),
    'sheets', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', s.name, 'rows', s.rows) ORDER BY s.position, s.name) FROM public.bhxh_sheets s), '[]'::jsonb),
    'properties', COALESCE((SELECT jsonb_object_agg(p.key, p.value) FROM public.bhxh_properties p), '{}'::jsonb)
  );
$$;

-- Atomic save: applies the changes only when nobody else saved since p_expected.
CREATE FUNCTION public.bhxh_save(
  p_expected bigint,
  p_sheets jsonb,
  p_deleted_sheets text[],
  p_order text[],
  p_props jsonb,
  p_deleted_props text[]
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE public.bhxh_meta SET version = version + 1 WHERE id AND version = p_expected;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF p_deleted_sheets IS NOT NULL THEN
    DELETE FROM public.bhxh_sheets WHERE name = ANY (p_deleted_sheets);
  END IF;

  IF p_sheets IS NOT NULL THEN
    INSERT INTO public.bhxh_sheets (name, rows, updated_at)
    SELECT e.key, e.value, now() FROM jsonb_each(p_sheets) e
    ON CONFLICT (name) DO UPDATE SET rows = EXCLUDED.rows, updated_at = now();
  END IF;

  IF p_order IS NOT NULL THEN
    UPDATE public.bhxh_sheets s SET position = o.ord::integer
    FROM unnest(p_order) WITH ORDINALITY AS o(name, ord)
    WHERE s.name = o.name;
  END IF;

  IF p_deleted_props IS NOT NULL THEN
    DELETE FROM public.bhxh_properties WHERE key = ANY (p_deleted_props);
  END IF;

  IF p_props IS NOT NULL THEN
    INSERT INTO public.bhxh_properties (key, value, updated_at)
    SELECT e.key, e.value, now() FROM jsonb_each_text(p_props) e
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
  END IF;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.bhxh_load() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bhxh_save(bigint, jsonb, text[], text[], jsonb, text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bhxh_load() TO service_role;
GRANT EXECUTE ON FUNCTION public.bhxh_save(bigint, jsonb, text[], text[], jsonb, text[]) TO service_role;