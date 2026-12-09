-- UPDATE OF only sees columns named in the original statement, not changes by BEFORE triggers.
drop trigger memento_pack_blob_gc on public.question_packs;
create trigger memento_pack_blob_gc after update or delete on public.question_packs for each row execute function memento_release_private.gc_pack_blob();
-- Keep a logical copy path for backups; no global payload access for regular members.
notify pgrst,'reload schema';