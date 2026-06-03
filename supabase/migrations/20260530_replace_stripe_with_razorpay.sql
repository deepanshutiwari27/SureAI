do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'stripe_customer_id'
  ) and not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'razorpay_payment_id'
  ) then
    alter table public.profiles rename column stripe_customer_id to razorpay_payment_id;
  end if;
end $$;
