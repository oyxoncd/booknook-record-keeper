CREATE TABLE public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL,
  email varchar(255) NOT NULL UNIQUE,
  password_hash varchar(255) NOT NULL,
  role varchar(20) NOT NULL DEFAULT 'admin',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.authors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name varchar(100) NOT NULL,
  last_name varchar(100) NOT NULL,
  birth_year integer,
  country varchar(100),
  biography text,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(255) NOT NULL,
  author_id uuid NOT NULL REFERENCES public.authors(id) ON DELETE RESTRICT,
  isbn varchar(20) UNIQUE,
  genre varchar(100),
  publication_year integer,
  description text,
  cover_url text,
  status varchar(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'borrowed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX books_author_id_idx ON public.books (author_id);
CREATE INDEX books_created_at_idx ON public.books (created_at DESC);
CREATE INDEX authors_created_at_idx ON public.authors (created_at DESC);

GRANT ALL ON public.users, public.authors, public.books TO service_role;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER authors_set_updated_at BEFORE UPDATE ON public.authors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER books_set_updated_at BEFORE UPDATE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE FUNCTION public.list_books(
  p_search text, p_genre text, p_status text, p_author_id uuid,
  p_sort_by text, p_order text, p_limit integer, p_offset integer
) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = public AS $$
  WITH filtered AS (
    SELECT b.*, a.first_name, a.last_name, a.country AS author_country, a.photo_url AS author_photo_url
    FROM books b
    JOIN authors a ON a.id = b.author_id
    WHERE (p_search IS NULL
           OR b.title ILIKE '%' || p_search || '%'
           OR b.isbn ILIKE '%' || p_search || '%'
           OR b.genre ILIKE '%' || p_search || '%'
           OR (a.first_name || ' ' || a.last_name) ILIKE '%' || p_search || '%')
      AND (p_genre IS NULL OR b.genre = p_genre)
      AND (p_status IS NULL OR b.status = p_status)
      AND (p_author_id IS NULL OR b.author_id = p_author_id)
  ), paged AS (
    SELECT f.*, row_number() OVER (
      ORDER BY
        CASE WHEN p_sort_by = 'title' AND p_order = 'asc' THEN f.title END ASC,
        CASE WHEN p_sort_by = 'title' AND p_order = 'desc' THEN f.title END DESC,
        CASE WHEN p_sort_by = 'publication_year' AND p_order = 'asc' THEN f.publication_year END ASC NULLS LAST,
        CASE WHEN p_sort_by = 'publication_year' AND p_order = 'desc' THEN f.publication_year END DESC NULLS LAST,
        CASE WHEN p_sort_by = 'created_at' AND p_order = 'asc' THEN f.created_at END ASC,
        f.created_at DESC, f.id
    ) AS rn
    FROM filtered f
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM filtered),
    'data', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', p.id, 'title', p.title, 'author_id', p.author_id, 'isbn', p.isbn,
        'genre', p.genre, 'publication_year', p.publication_year,
        'description', p.description, 'cover_url', p.cover_url, 'status', p.status,
        'created_at', p.created_at, 'updated_at', p.updated_at,
        'author', jsonb_build_object(
          'id', p.author_id, 'first_name', p.first_name, 'last_name', p.last_name,
          'country', p.author_country, 'photo_url', p.author_photo_url)
      ) ORDER BY p.rn)
      FROM paged p WHERE p.rn > p_offset AND p.rn <= p_offset + p_limit
    ), '[]'::jsonb)
  );
$$;

CREATE FUNCTION public.list_authors(p_search text) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC, t.id), '[]'::jsonb)
  FROM (
    SELECT a.*, (SELECT count(*) FROM books b WHERE b.author_id = a.id)::int AS books_count
    FROM authors a
    WHERE p_search IS NULL
       OR (a.first_name || ' ' || a.last_name) ILIKE '%' || p_search || '%'
       OR a.country ILIKE '%' || p_search || '%'
  ) t;
$$;

CREATE FUNCTION public.dashboard_stats() RETURNS jsonb
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT jsonb_build_object(
    'totalBooks', (SELECT count(*) FROM books),
    'totalAuthors', (SELECT count(*) FROM authors),
    'availableBooks', (SELECT count(*) FROM books WHERE status = 'available'),
    'borrowedBooks', (SELECT count(*) FROM books WHERE status = 'borrowed')
  );
$$;

REVOKE EXECUTE ON FUNCTION public.list_books(text, text, text, uuid, text, text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.list_authors(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.dashboard_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_books(text, text, text, uuid, text, text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_authors(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.dashboard_stats() TO service_role;

INSERT INTO public.users (name, email, password_hash) VALUES
  ('Demo Kutubxonachi', 'admin@kutubxona.uz', '$2b$10$Abtq2.pCHexqBwm8YtycVuGT37LGgzEJKI4H/kktqmjzpkVGkYUHy');

INSERT INTO public.authors (id, first_name, last_name, birth_year, country, biography, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Abdulla', 'Qodiriy', 1894, 'O''zbekiston', 'O''zbek romanchiligining asoschisi, "O''tkan kunlar" va "Mehrobdan chayon" romanlari muallifi.', now() - interval '6 days', now() - interval '6 days'),
  ('a0000000-0000-4000-8000-000000000002', 'Abdulhamid', 'Cho''lpon', 1897, 'O''zbekiston', 'Shoir, yozuvchi va tarjimon; yangi o''zbek she''riyatining yirik namoyandasi.', now() - interval '5 days', now() - interval '5 days'),
  ('a0000000-0000-4000-8000-000000000003', 'O''tkir', 'Hoshimov', 1941, 'O''zbekiston', 'O''zbekiston xalq yozuvchisi, "Dunyoning ishlari" va "Ikki eshik orasi" asarlari muallifi.', now() - interval '4 days', now() - interval '4 days'),
  ('a0000000-0000-4000-8000-000000000004', 'Chingiz', 'Aytmatov', 1928, 'Qirg''iziston', 'Jahonga mashhur qirg''iz yozuvchisi, "Jamila" va "Oq kema" qissalari muallifi.', now() - interval '3 days', now() - interval '3 days'),
  ('a0000000-0000-4000-8000-000000000005', 'Fyodor', 'Dostoyevskiy', 1821, 'Rossiya', 'Rus adabiyotining buyuk yozuvchisi, psixologik roman ustasi.', now() - interval '2 days', now() - interval '2 days'),
  ('a0000000-0000-4000-8000-000000000006', 'George', 'Orwell', 1903, 'Buyuk Britaniya', 'Ingliz yozuvchisi va publitsisti, "1984" va "Molxona" asarlari muallifi.', now() - interval '1 day', now() - interval '1 day');

INSERT INTO public.books (title, author_id, isbn, genre, publication_year, description, status, created_at, updated_at) VALUES
  ('O''tkan kunlar', 'a0000000-0000-4000-8000-000000000001', '978-9943-01-001-1', 'Tarixiy roman', 1926, 'Otabek va Kumushning muhabbati hamda XIX asr Turkiston hayoti haqidagi birinchi o''zbek romani.', 'available', now() - interval '10 hours', now() - interval '10 hours'),
  ('Mehrobdan chayon', 'a0000000-0000-4000-8000-000000000001', '978-9943-01-002-8', 'Tarixiy roman', 1929, 'Qo''qon xonligi davridagi adolatsizlik va Anvar bilan Ra''noning taqdiri haqida roman.', 'borrowed', now() - interval '9 hours', now() - interval '9 hours'),
  ('Kecha va kunduz', 'a0000000-0000-4000-8000-000000000002', '978-9943-01-003-5', 'Roman', 1936, 'XX asr boshidagi Turkiston jamiyati va Zebi taqdiri tasvirlangan roman.', 'available', now() - interval '8 hours', now() - interval '8 hours'),
  ('Dunyoning ishlari', 'a0000000-0000-4000-8000-000000000003', '978-9943-01-004-2', 'Qissa', 1982, 'Ona haqidagi ta''sirli hikoyalardan tashkil topgan qissa.', 'available', now() - interval '7 hours', now() - interval '7 hours'),
  ('Ikki eshik orasi', 'a0000000-0000-4000-8000-000000000003', '978-9943-01-005-9', 'Roman', 1986, 'Urush yillari va undan keyingi davr odamlari taqdiri haqida roman.', 'borrowed', now() - interval '6 hours', now() - interval '6 hours'),
  ('Jamila', 'a0000000-0000-4000-8000-000000000004', '978-9943-01-006-6', 'Qissa', 1958, 'Urush yillarida ovulda tug''ilgan muhabbat haqidagi mashhur qissa.', 'available', now() - interval '5 hours', now() - interval '5 hours'),
  ('Oq kema', 'a0000000-0000-4000-8000-000000000004', '978-9943-01-007-3', 'Qissa', 1970, 'Yolg''iz bola va uning ertaklarga ishonchi haqida falsafiy qissa.', 'available', now() - interval '4 hours', now() - interval '4 hours'),
  ('Jinoyat va jazo', 'a0000000-0000-4000-8000-000000000005', '978-9943-01-008-0', 'Roman', 1866, 'Raskolnikovning jinoyati va vijdon azobi haqidagi psixologik roman.', 'borrowed', now() - interval '3 hours', now() - interval '3 hours'),
  ('1984', 'a0000000-0000-4000-8000-000000000006', '978-9943-01-009-7', 'Antiutopiya', 1949, 'Totalitar jamiyat va shaxs erkinligi haqidagi antiutopik roman.', 'available', now() - interval '2 hours', now() - interval '2 hours'),
  ('Molxona', 'a0000000-0000-4000-8000-000000000006', '978-9943-01-010-3', 'Satira', 1945, 'Hayvonlar fermasi misolida hokimiyat va tenglik haqida satirik qissa.', 'available', now() - interval '1 hour', now() - interval '1 hour');