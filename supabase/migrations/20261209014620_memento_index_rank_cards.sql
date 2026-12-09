-- Rank lookups need only a known card ID, its type and the count of options.
-- Do not decompress images or expand the entire card array for each answer.
create function memento_release_private.pack_rank_index(payload jsonb) returns jsonb language sql immutable strict set search_path='' as $$
 select coalesce(jsonb_object_agg(q.card->>'id',jsonb_build_object(
 'type',q.card->'type',
 'choices',case when jsonb_typeof(q.card->'choices')='array' then to_jsonb(array_fill(null::integer,array[jsonb_array_length(q.card->'choices')])) else 'null'::jsonb end
 ) order by q.ord desc),'{}'::jsonb)
 from jsonb_array_elements(payload->'questions') with ordinality q(card,ord)
 where jsonb_typeof(q.card->'id')='string'
$$;
revoke all on function memento_release_private.pack_rank_index(jsonb) from public,anon,authenticated;
alter table memento_release_private.pack_blobs add column rank_index jsonb generated always as (memento_release_private.pack_rank_index(content)) stored;
do $$declare def text; before_sql text:='select card into q from memento_release_private.pack_contents p cross join lateral jsonb_array_elements(p.data->''questions'') card where p.user_id=uid and p.pack_id=k->>0 and card->>''id''=k->>1 limit 1;';begin
 select pg_get_functiondef('memento_release_private.record_ranked(timestamptz,jsonb,text,jsonb)'::regprocedure) into def;
 if position(before_sql in def)=0 then raise exception 'Unexpected rank lookup';end if;
 execute replace(def,before_sql,'select b.rank_index->(k->>1) into q from public.question_packs p join memento_release_private.pack_blobs b on b.content_hash=p.blob_hash where p.user_id=uid and p.pack_id=k->>0;');
end$$;
-- Certificate lookups use the already calculated SHA-256, with unchanged owner restrictions.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.faculty_api(text,jsonb)'::regprocedure) into def;
 if position('from memento_release_private.pack_contents q join memento_release_private.pack_reviews r on r.content_hash=memento_release_private.review_hash(q.data)' in def)=0 then raise exception 'Unexpected certificate lookup';end if;
 execute replace(def,'from memento_release_private.pack_contents q join memento_release_private.pack_reviews r on r.content_hash=memento_release_private.review_hash(q.data)','from public.question_packs q join memento_release_private.pack_reviews r on r.content_hash=q.blob_hash');
end$$;
notify pgrst,'reload schema';