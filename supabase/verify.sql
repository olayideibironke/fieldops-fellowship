-- Read-only post-migration verification; run against FieldOps Fellowship only.
select t.tablename, t.rowsecurity
from pg_tables t where t.schemaname='public' and t.tablename in ('profiles','requests') order by 1;
select tablename,policyname,cmd,roles,qual,with_check from pg_policies
where schemaname='public' and tablename in ('profiles','requests') order by tablename,policyname;
select count(*) as profile_records from public.profiles;
select count(*) as maintenance_requests from public.requests;
