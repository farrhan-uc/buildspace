ALTER TABLE suppliers
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS district TEXT,
  ADD COLUMN IF NOT EXISTS postal_code TEXT,
  ADD COLUMN IF NOT EXISTS website TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS phone_normalized TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected'));

UPDATE suppliers
SET approval_status = 'approved'
WHERE verified = TRUE AND approval_status = 'pending';

UPDATE suppliers
SET phone_normalized = NULLIF(regexp_replace(COALESCE(phone, ''), '[^0-9]', '', 'g'), '')
WHERE phone_normalized IS NULL;

CREATE INDEX IF NOT EXISTS suppliers_approval_created_idx
  ON suppliers (approval_status, created_at DESC);
CREATE INDEX IF NOT EXISTS suppliers_phone_normalized_idx
  ON suppliers (phone_normalized)
  WHERE phone_normalized IS NOT NULL;
CREATE INDEX IF NOT EXISTS suppliers_address_search_idx
  ON suppliers USING GIN (
    to_tsvector('simple',
      COALESCE(name, '') || ' ' || COALESCE(address, '') || ' ' || COALESCE(city, '') || ' '
      || COALESCE(district, '') || ' ' || COALESCE(postal_code, '')
    )
  );
CREATE INDEX IF NOT EXISTS suppliers_location_idx
  ON suppliers (lat, lng)
  WHERE lat IS NOT NULL AND lng IS NOT NULL;
CREATE INDEX IF NOT EXISTS suppliers_category_idx
  ON suppliers USING GIN (category);

CREATE TABLE IF NOT EXISTS supplier_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (supplier_id, user_id)
);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "suppliers_public_read" ON suppliers;
DROP POLICY IF EXISTS "suppliers_admin_write" ON suppliers;
DROP POLICY IF EXISTS "suppliers_verified_public_read" ON suppliers;
DROP POLICY IF EXISTS "suppliers_own_submission_read" ON suppliers;
DROP POLICY IF EXISTS "suppliers_own_submission_insert" ON suppliers;
CREATE POLICY "suppliers_verified_public_read" ON suppliers
  FOR SELECT USING (approval_status = 'approved');
CREATE POLICY "suppliers_own_submission_read" ON suppliers
  FOR SELECT USING (auth.uid() = submitted_by);
CREATE POLICY "suppliers_own_submission_insert" ON suppliers
  FOR INSERT WITH CHECK (
    auth.uid() = submitted_by
    AND verified = FALSE
    AND approval_status = 'pending'
  );

DROP POLICY IF EXISTS "supplier_reviews_own_read" ON supplier_reviews;
DROP POLICY IF EXISTS "supplier_reviews_own_insert" ON supplier_reviews;
DROP POLICY IF EXISTS "supplier_reviews_own_update" ON supplier_reviews;
CREATE POLICY "supplier_reviews_own_read" ON supplier_reviews
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "supplier_reviews_own_insert" ON supplier_reviews
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM suppliers s
      WHERE s.id = supplier_id AND s.approval_status = 'approved'
    )
  );
CREATE POLICY "supplier_reviews_own_update" ON supplier_reviews
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM suppliers s
      WHERE s.id = supplier_id AND s.approval_status = 'approved'
    )
  );

CREATE OR REPLACE FUNCTION public.search_suppliers(
  p_category TEXT DEFAULT NULL,
  p_query TEXT DEFAULT NULL,
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_radius_km DOUBLE PRECISION DEFAULT NULL,
  p_page INTEGER DEFAULT 1,
  p_page_size INTEGER DEFAULT 20,
  p_sort TEXT DEFAULT 'distance',
  p_verified_only BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  category TEXT[],
  phone TEXT,
  whatsapp TEXT,
  address TEXT,
  city TEXT,
  district TEXT,
  postal_code TEXT,
  website TEXT,
  description TEXT,
  verified BOOLEAN,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  distance_km DOUBLE PRECISION,
  rating_average NUMERIC,
  rating_count BIGINT,
  total_count BIGINT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH candidates AS (
    SELECT
      s.id,
      s.name,
      s.category,
      s.phone,
      s.whatsapp,
      s.address,
      s.city,
      s.district,
      s.postal_code,
      s.website,
      s.description,
      s.verified,
      s.lat,
      s.lng,
      s.created_at,
      CASE
        WHEN p_lat IS NULL OR p_lng IS NULL OR s.lat IS NULL OR s.lng IS NULL THEN NULL
        ELSE 6371 * 2 * ASIN(SQRT(LEAST(1, GREATEST(0,
          POWER(SIN(RADIANS(s.lat - p_lat) / 2), 2)
          + COS(RADIANS(p_lat)) * COS(RADIANS(s.lat))
          * POWER(SIN(RADIANS(s.lng - p_lng) / 2), 2)
        ))))
      END AS calculated_distance_km,
      review_stats.rating_average,
      review_stats.rating_count
    FROM public.suppliers s
    LEFT JOIN LATERAL (
      SELECT AVG(r.rating)::NUMERIC AS rating_average, COUNT(*) AS rating_count
      FROM public.supplier_reviews r
      WHERE r.supplier_id = s.id
    ) review_stats ON TRUE
    WHERE s.approval_status = 'approved'
      AND (NOT p_verified_only OR s.verified = TRUE)
      AND (p_category IS NULL OR p_category = ANY(s.category))
      AND (
        NULLIF(BTRIM(p_query), '') IS NULL
        OR TO_TSVECTOR('simple',
          COALESCE(s.name, '') || ' ' || COALESCE(s.address, '') || ' ' || COALESCE(s.city, '') || ' '
          || COALESCE(s.district, '') || ' ' || COALESCE(s.postal_code, '')
        ) @@ PLAINTEXT_TO_TSQUERY('simple', LEFT(BTRIM(p_query), 120))
      )
      AND (
        p_lat IS NULL OR p_lng IS NULL OR p_radius_km IS NULL
        OR (
          s.lat IS NOT NULL AND s.lng IS NOT NULL
          AND s.lat BETWEEN p_lat - LEAST(GREATEST(p_radius_km, 1), 250) / 111.045
            AND p_lat + LEAST(GREATEST(p_radius_km, 1), 250) / 111.045
          AND s.lng BETWEEN
            GREATEST(-180, p_lng - LEAST(180, LEAST(GREATEST(p_radius_km, 1), 250) / (111.045 * GREATEST(ABS(COS(RADIANS(p_lat))), 0.01))))
            AND LEAST(180, p_lng + LEAST(180, LEAST(GREATEST(p_radius_km, 1), 250) / (111.045 * GREATEST(ABS(COS(RADIANS(p_lat))), 0.01))))
        )
      )
  ),
  nearby AS (
    SELECT *
    FROM candidates
    WHERE p_lat IS NULL OR p_lng IS NULL OR p_radius_km IS NULL
      OR calculated_distance_km <= LEAST(GREATEST(p_radius_km, 1), 250)
  )
  SELECT
    nearby.id,
    nearby.name,
    nearby.category,
    nearby.phone,
    nearby.whatsapp,
    nearby.address,
    nearby.city,
    nearby.district,
    nearby.postal_code,
    nearby.website,
    nearby.description,
    nearby.verified,
    nearby.lat,
    nearby.lng,
    nearby.calculated_distance_km,
    nearby.rating_average,
    nearby.rating_count,
    COUNT(*) OVER () AS total_count
  FROM nearby
  ORDER BY
    CASE WHEN p_sort = 'distance' AND p_lat IS NOT NULL THEN nearby.calculated_distance_km END ASC NULLS LAST,
    CASE WHEN p_sort = 'rating' THEN nearby.rating_average END DESC NULLS LAST,
    CASE WHEN p_sort = 'verified' THEN nearby.verified END DESC NULLS LAST,
    nearby.verified DESC,
    nearby.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_page_size, 20), 1), 50)
  OFFSET (LEAST(GREATEST(COALESCE(p_page, 1), 1), 10000) - 1) * LEAST(GREATEST(COALESCE(p_page_size, 20), 1), 50);
$$;

REVOKE ALL ON FUNCTION public.search_suppliers(TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, INTEGER, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_suppliers(TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, INTEGER, INTEGER, TEXT, BOOLEAN) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.submit_supplier(
  p_name TEXT,
  p_category TEXT,
  p_address TEXT,
  p_city TEXT,
  p_district TEXT,
  p_postal_code TEXT,
  p_phone TEXT,
  p_whatsapp TEXT,
  p_website TEXT,
  p_description TEXT,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION
)
RETURNS UUID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_phone_normalized TEXT := NULLIF(regexp_replace(COALESCE(p_phone, ''), '[^0-9]', '', 'g'), '');
  v_name_normalized TEXT := LOWER(BTRIM(p_name));
  v_city_normalized TEXT := LOWER(BTRIM(p_city));
  v_address_normalized TEXT := LOWER(BTRIM(p_address));
  v_place_lock BIGINT := hashtextextended(
    'place:' || LOWER(BTRIM(p_name)) || '|' || LOWER(BTRIM(p_city)) || '|' || LOWER(BTRIM(p_address)),
    0
  );
  v_phone_lock BIGINT;
  v_supplier_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_name IS NULL OR CHAR_LENGTH(BTRIM(p_name)) NOT BETWEEN 2 AND 120
    OR p_address IS NULL OR CHAR_LENGTH(BTRIM(p_address)) NOT BETWEEN 3 AND 240
    OR p_city IS NULL OR CHAR_LENGTH(BTRIM(p_city)) NOT BETWEEN 2 AND 100
    OR CHAR_LENGTH(COALESCE(p_district, '')) > 100
    OR CHAR_LENGTH(COALESCE(p_postal_code, '')) > 16
    OR CHAR_LENGTH(COALESCE(p_phone, '')) > 32
    OR CHAR_LENGTH(COALESCE(p_whatsapp, '')) > 32
    OR CHAR_LENGTH(COALESCE(p_website, '')) > 2048
    OR CHAR_LENGTH(COALESCE(p_description, '')) > 500
  THEN
    RAISE EXCEPTION 'Invalid supplier details';
  END IF;
  IF p_category IS NULL OR p_category NOT IN (
    'cement', 'steel', 'bricks-blocks', 'sand', 'aggregate', 'tiles',
    'sanitary', 'plumbing', 'electrical', 'paints-finishes', 'timber',
    'doors-windows', 'roofing', 'glass', 'hardware', 'waterproofing', 'insulation',
    'construction-chemicals', 'tools-equipment'
  ) THEN
    RAISE EXCEPTION 'Invalid supplier category';
  END IF;
  IF (p_lat IS NULL) <> (p_lng IS NULL) THEN
    RAISE EXCEPTION 'Both coordinates are required';
  END IF;
  IF (p_lat IS NOT NULL AND (p_lat < -90 OR p_lat > 90))
    OR (p_lng IS NOT NULL AND (p_lng < -180 OR p_lng > 180))
  THEN
    RAISE EXCEPTION 'Invalid supplier coordinates';
  END IF;
  IF NULLIF(BTRIM(COALESCE(p_phone, '')), '') IS NOT NULL
    AND CHAR_LENGTH(v_phone_normalized) NOT BETWEEN 7 AND 15
  THEN
    RAISE EXCEPTION 'Invalid business phone';
  END IF;
  IF NULLIF(BTRIM(COALESCE(p_whatsapp, '')), '') IS NOT NULL
    AND CHAR_LENGTH(regexp_replace(p_whatsapp, '[^0-9]', '', 'g')) NOT BETWEEN 7 AND 15
  THEN
    RAISE EXCEPTION 'Invalid WhatsApp number';
  END IF;
  IF NULLIF(BTRIM(COALESCE(p_website, '')), '') IS NOT NULL
    AND p_website !~* '^https?://'
  THEN
    RAISE EXCEPTION 'Invalid website URL';
  END IF;

  IF v_phone_normalized IS NOT NULL THEN
    v_phone_lock := hashtextextended('phone:' || v_phone_normalized, 0);
    IF v_place_lock < v_phone_lock THEN
      PERFORM pg_advisory_xact_lock(v_place_lock);
      PERFORM pg_advisory_xact_lock(v_phone_lock);
    ELSE
      PERFORM pg_advisory_xact_lock(v_phone_lock);
      PERFORM pg_advisory_xact_lock(v_place_lock);
    END IF;
  ELSE
    PERFORM pg_advisory_xact_lock(v_place_lock);
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.suppliers s
    WHERE s.approval_status IN ('pending', 'approved')
      AND (
        (v_phone_normalized IS NOT NULL AND s.phone_normalized = v_phone_normalized)
        OR (
          LOWER(BTRIM(s.name)) = v_name_normalized
          AND LOWER(BTRIM(COALESCE(s.city, ''))) = v_city_normalized
          AND LOWER(BTRIM(COALESCE(s.address, ''))) = v_address_normalized
        )
      )
  ) THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.suppliers (
    name, category, phone, phone_normalized, whatsapp, address, city, district,
    postal_code, website, description, lat, lng, verified, approval_status, submitted_by
  ) VALUES (
    BTRIM(p_name), ARRAY[p_category], NULLIF(BTRIM(COALESCE(p_phone, '')), ''),
    v_phone_normalized, NULLIF(BTRIM(COALESCE(p_whatsapp, '')), ''),
    BTRIM(p_address), BTRIM(p_city), NULLIF(BTRIM(COALESCE(p_district, '')), ''),
    NULLIF(BTRIM(COALESCE(p_postal_code, '')), ''), NULLIF(BTRIM(COALESCE(p_website, '')), ''),
    NULLIF(BTRIM(COALESCE(p_description, '')), ''), p_lat, p_lng, FALSE, 'pending', v_user_id
  )
  RETURNING id INTO v_supplier_id;
  RETURN v_supplier_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_supplier(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_supplier(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_supplier_verification(
  p_supplier_id UUID,
  p_status TEXT,
  p_verified BOOLEAN
)
RETURNS BOOLEAN
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Admin role required';
  END IF;
  IF p_supplier_id IS NULL OR p_status IS NULL OR p_verified IS NULL
    OR p_status NOT IN ('approved', 'rejected') OR (p_verified AND p_status <> 'approved')
  THEN
    RAISE EXCEPTION 'Invalid supplier review decision';
  END IF;
  UPDATE public.suppliers
  SET approval_status = p_status,
      verified = p_verified,
      reviewed_by = auth.uid(),
      reviewed_at = NOW()
  WHERE id = p_supplier_id AND approval_status = 'pending';
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.set_supplier_verification(UUID, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_supplier_verification(UUID, TEXT, BOOLEAN) TO authenticated;
