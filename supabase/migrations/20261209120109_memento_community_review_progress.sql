-- Progress is aggregated only inside the existing role-filtered overview.
create function memento_release_private.community_review_progress(cp memento_release_private.community_packs) returns jsonb language sql stable set search_path='' as $$
 select case when cp.stage in ('queued','moderating','invited','reviewing') then
 jsonb_build_object('phase',case when cp.stage in ('queued','moderating') then 'student' else 'teacher' end,
 'total',jsonb_array_length(b.content->'questions'),
 'done',least(jsonb_array_length(b.content->'questions'),(select count(*) from memento_release_private.community_checks k where k.catalog_id=cp.id and k.revision=cp.revision)))
 else null end
 from memento_release_private.pack_blobs b
 where b.content_hash=case when cp.stage in ('queued','moderating') then cp.source_hash else cp.published_hash end
$$;
revoke all on function memento_release_private.community_review_progress(memento_release_private.community_packs) from public,anon,authenticated;
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.community_api(text,jsonb)'::regprocedure) into def;
 if position('select id,title,stage,curriculum,source_id,revision from memento_release_private.community_packs where submitter=uid' in def)=0 or position('select id,title,stage,curriculum,revision,moderator=uid as mine,teacher=uid as assigned from memento_release_private.community_packs where' in def)=0 then raise exception 'Unexpected community overview';end if;
 def:=replace(def,'select id,title,stage,curriculum,source_id,revision from memento_release_private.community_packs where submitter=uid','select id,title,stage,curriculum,source_id,revision,memento_release_private.community_review_progress(cp) as review_progress from memento_release_private.community_packs cp where submitter=uid');
 def:=replace(def,'select id,title,stage,curriculum,revision,moderator=uid as mine,teacher=uid as assigned from memento_release_private.community_packs where','select id,title,stage,curriculum,revision,moderator=uid as mine,teacher=uid as assigned,memento_release_private.community_review_progress(cp) as review_progress from memento_release_private.community_packs cp where');
 execute def;
end$$;
notify pgrst,'reload schema';