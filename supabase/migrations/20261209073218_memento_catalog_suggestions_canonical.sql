-- Persist only canonical curriculum fields, never arbitrary client metadata.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.faculty_api(text,jsonb)'::regprocedure) into def;
 if position('then args->''curriculum'' else curriculum end' in def)=0 then raise exception 'Unexpected curriculum write';end if;
 execute replace(def,'then args->''curriculum'' else curriculum end','then jsonb_build_object(''degree'',args#>>''{curriculum,degree}'',''semester'',(args#>>''{curriculum,semester}'')::int,''module_code'',args#>>''{curriculum,module_code}'',''module_name'',btrim(args#>>''{curriculum,module_name}''),''event_name'',btrim(args#>>''{curriculum,event_name}'')) else curriculum end');
end$$;
-- Suggestions are scoped to a degree and semester, not limited by the first catalogue page.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.catalog_api(text,jsonb)'::regprocedure) into def;
 if position('elsif operation=''properties'' then' in def)=0 then raise exception 'Unexpected catalogue';end if;
 execute replace(def,'elsif operation=''properties'' then','elsif operation=''suggestions'' then
 if not exists(select 1 from memento_release_private.faculty where user_id=uid and state=''approved'') then raise exception ''Nur freigegebene Lehrpersonen.'' using errcode=''42501'';end if;
 select coalesce(jsonb_agg(x),''[]''::jsonb) into outv from (select distinct curriculum from memento_release_private.study_catalog where curriculum->>''degree''=args->>''degree'' and curriculum->>''semester''=args->>''semester'' order by curriculum limit 200) x;
 perform memento_release_private.charge_download(uid,outv);return outv;
 elsif operation=''properties'' then');
end$$;
notify pgrst,'reload schema';