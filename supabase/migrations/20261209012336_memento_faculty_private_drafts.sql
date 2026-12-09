-- Drafts are visible only to the assigned teacher until feedback is submitted.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.faculty_api(text,jsonb)'::regprocedure) into def;
 if position('r.state,r.feedback,r.created_at' in def)=0 or position('''decisions'',rr.decisions,''feedback'',rr.feedback' in def)=0 then raise exception 'Unexpected faculty API';end if;
 def:=replace(def,'r.state,r.feedback,r.created_at','r.state,case when r.state=''pending'' then '''' else r.feedback end as feedback,r.created_at');
 def:=replace(def,'''decisions'',rr.decisions,''feedback'',rr.feedback','''decisions'',case when uid=rr.owner_id and rr.state=''pending'' then ''{}''::jsonb else rr.decisions end,''feedback'',case when uid=rr.owner_id and rr.state=''pending'' then '''' else rr.feedback end');
 execute def;
end $$;