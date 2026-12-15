begin;
create table if not exists private.kp5_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
 name text not null check (char_length(name) between 1 and 30),
 avatar text check (avatar is null or (char_length(avatar)<=40000 and avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$'))
);
create table if not exists private.kp5_friendships (
 a uuid not null references private.kp5_profiles(id) on delete cascade,
 b uuid not null references private.kp5_profiles(id) on delete cascade,
 requester uuid not null,
 status text not null default 'pending' check(status in ('pending','accepted')),
 primary key(a,b),check(a<b),check(requester in(a,b))
);
create table if not exists private.kp5_invitations (
 sender uuid not null references private.kp5_profiles(id) on delete cascade,
 recipient uuid not null references private.kp5_profiles(id) on delete cascade,
 room_id uuid not null references public.kp_rooms(id) on delete cascade,
 expires_at timestamptz not null default now()+interval '30 minutes',
 primary key(sender,recipient,room_id)
);
alter table private.kp5_profiles enable row level security;
alter table private.kp5_friendships enable row level security;
alter table private.kp5_invitations enable row level security;
revoke all on private.kp5_profiles,private.kp5_friendships,private.kp5_invitations from public,anon,authenticated;
create or replace function public.kp5_profile(p_name text,p_avatar text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); p private.kp5_profiles;
begin
 if me is null then raise exception 'Oturum gerekli'; end if;
 if p_name is null or char_length(btrim(p_name)) not between 1 and 30 then raise exception 'Geçersiz kullanıcı adı';end if;
 insert into private.kp5_profiles(id,name,avatar) values(me,btrim(p_name),p_avatar) on conflict(id) do update set name=excluded.name,avatar=coalesce(excluded.avatar,kp5_profiles.avatar) returning * into p;
 return jsonb_build_object('code',p.code,'name',p.name,'avatar',p.avatar);
end;$$;
create or replace function public.kp5_add_friend(p_code text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); other uuid;
begin
 if me is null then raise exception 'Oturum gerekli';end if;
 select id into other from private.kp5_profiles where code=upper(btrim(p_code));
 if other is null or other=me then raise exception 'Geçersiz arkadaş kodu';end if;
 insert into private.kp5_friendships(a,b,requester) values(least(me,other),greatest(me,other),me) on conflict(a,b) do nothing;
end;$$;
create or replace function public.kp5_accept(p_other uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Oturum gerekli';end if;
 update private.kp5_friendships set status='accepted' where a=least(auth.uid(),p_other) and b=greatest(auth.uid(),p_other) and requester=p_other and status='pending';
 if not found then raise exception 'İstek bulunamadı';end if;
end;$$;
create or replace function public.kp5_friends() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'avatar',p.avatar,'status',f.status,'incoming',f.requester<>auth.uid()) order by p.name),'[]'::jsonb)
 from private.kp5_friendships f join private.kp5_profiles p on p.id=case when f.a=auth.uid() then f.b else f.a end where auth.uid() in(f.a,f.b);
$$;
create or replace function public.kp5_invite(p_other uuid,p_room uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not private.kp_is_member(p_room) then raise exception 'Yetkisiz oda';end if;
 if not exists(select 1 from private.kp5_friendships where a=least(auth.uid(),p_other) and b=greatest(auth.uid(),p_other) and status='accepted') then raise exception 'Arkadaşlık gerekli';end if;
 perform public.kp_get_invite_code(p_room);
 insert into private.kp5_invitations(sender,recipient,room_id) values(auth.uid(),p_other,p_room) on conflict(sender,recipient,room_id) do update set expires_at=now()+interval '30 minutes';
end;$$;
create or replace function public.kp5_inbox() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'code',c.code) order by i.expires_at desc),'[]'::jsonb) from private.kp5_invitations i join private.kp5_profiles p on p.id=i.sender join private.kp_invites c on c.room_id=i.room_id where i.recipient=auth.uid() and i.expires_at>now();
$$;
revoke all on function public.kp5_profile(text,text),public.kp5_add_friend(text),public.kp5_accept(uuid),public.kp5_friends(),public.kp5_invite(uuid,uuid),public.kp5_inbox() from public,anon,authenticated;
grant execute on function public.kp5_profile(text,text),public.kp5_add_friend(text),public.kp5_accept(uuid),public.kp5_friends(),public.kp5_invite(uuid,uuid),public.kp5_inbox() to authenticated;
commit;
