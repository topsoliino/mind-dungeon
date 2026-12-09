do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.community_api(text,jsonb)'::regprocedure) into def;
 if position('v memento_release_private.community_versions%rowtype' in def)=0 then raise exception 'Unexpected community API';end if;
 def:=replace(def,'v memento_release_private.community_versions%rowtype','version_row memento_release_private.community_versions%rowtype');
 def:=replace(def,'select * into v from memento_release_private.community_versions','select * into version_row from memento_release_private.community_versions');
 def:=replace(def,'where content_hash=v.blob_hash;','where content_hash=version_row.blob_hash;');
 def:=replace(def,'and blob_hash is distinct from v.blob_hash)','and blob_hash is distinct from version_row.blob_hash)');
 execute def;
end$$;
notify pgrst,'reload schema';