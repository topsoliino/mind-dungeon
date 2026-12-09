do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.catalog_api(text,jsonb)'::regprocedure) into def;
 if position('jsonb_agg(x),''[]''::jsonb) into outv from (select distinct curriculum' in def)=0 then raise exception 'Unexpected suggestions query';end if;
 execute replace(def,'jsonb_agg(x),''[]''::jsonb) into outv from (select distinct curriculum','jsonb_agg(x.curriculum),''[]''::jsonb) into outv from (select distinct curriculum');
end$$;
notify pgrst,'reload schema';