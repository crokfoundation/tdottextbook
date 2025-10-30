-- public.generated_sites 테이블에 random_code 컬럼 추가
-- 이 컬럼은 생성된 웹사이트에 접근할 고유한 랜덤 코드를 저장합니다.

ALTER TABLE public.generated_sites
ADD COLUMN random_code TEXT UNIQUE;

COMMENT ON COLUMN public.generated_sites.random_code IS 'Unique random code for accessing the published website.';
