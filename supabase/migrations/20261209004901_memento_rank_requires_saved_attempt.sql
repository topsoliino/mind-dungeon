-- Rank only a valid submitted answer accompanied by exactly one newly saved review attempt.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.record_ranked(timestamptz,jsonb,text,jsonb)'::regprocedure) into def;
 if position('valid_count integer:=0;' in def)=0 or position('result:=public.memento_save_delta(expected_at,changes,profile_name);' in def)=0 then raise exception 'Unexpected ranked implementation';end if;
 def:=replace(def,'valid_count integer:=0;','valid_count integer:=0; valid_keys text[]:=''{ }''; newp jsonb; old_attempt text; new_attempt text;');
 def:=replace(def,'''{ }''','''{}''');
 def:=replace(def,'valid_count:=valid_count+1;','valid_count:=valid_count+1;valid_keys:=array_append(valid_keys,key);');
 def:=replace(def,'result:=public.memento_save_delta(expected_at,changes,profile_name);','result:=public.memento_save_delta(expected_at,changes,profile_name);
 select progress into newp from public.memento_saves where user_id=uid;
 valid_count:=0;
 foreach key in array valid_keys loop
 old_attempt:=coalesce(oldp#>>array[''review'',key,''attempts''],''0'');
 new_attempt:=newp#>>array[''review'',key,''attempts''];
 if old_attempt~''^[0-9]{1,10}$'' and new_attempt~''^[0-9]{1,10}$'' then
 if new_attempt::bigint=old_attempt::bigint+1 then valid_count:=valid_count+1;end if;
 end if;
 end loop;');
 execute def;
end $$;