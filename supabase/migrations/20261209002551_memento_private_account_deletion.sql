alter function public.memento_delete_account() set schema memento_release_private;
alter function memento_release_private.memento_delete_account() rename to delete_own_account;
grant usage on schema memento_release_private to authenticated;
revoke all on function memento_release_private.delete_own_account() from public,anon,authenticated;
grant execute on function memento_release_private.delete_own_account() to authenticated;
create function public.memento_delete_account() returns void language sql security invoker set search_path='' as $$ select memento_release_private.delete_own_account() $$;
revoke all on function public.memento_delete_account() from public,anon,authenticated;
grant execute on function public.memento_delete_account() to authenticated;