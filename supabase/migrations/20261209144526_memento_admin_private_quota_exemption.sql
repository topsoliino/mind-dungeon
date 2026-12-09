-- Administrators are exempt from the private library count and aggregate byte quota.
-- Ownership, reserved IDs, per-package size/card limits and upload budgets still apply.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.limit_pack()'::regprocedure) into def;
 if position('if not shared then' in def)=0 then raise exception 'Unexpected pack quota function';end if;
 execute replace(def,'if not shared then','if not shared and memento_release_private.community_role(new.user_id) <> ''admin'' then');
end$$;
notify pgrst,'reload schema';