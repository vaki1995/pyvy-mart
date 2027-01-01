-- Đồ uống bán chung hệ thống với hàng hóa. Nguyên liệu cũng là một món trong kho, tính theo g, ml hoặc cái.
alter table products add column kind text not null default 'hang' check (kind in ('hang', 'nuoc', 'nguyen_lieu'));
alter table products add column sort int not null default 0;
create index products_kind on products (kind) where active;
alter table categories add column kind text not null default 'hang' check (kind in ('hang', 'nuoc', 'nguyen_lieu'));

create table option_groups (
  id serial primary key,
  name text not null unique,
  min_pick int not null default 0 check (min_pick >= 0),
  max_pick int not null default 1 check (max_pick >= 1),
  sort int not null default 0
);
create table options (
  id serial primary key,
  group_id int not null references option_groups on delete cascade,
  name text not null,
  price int not null default 0 check (price >= 0),
  preset boolean not null default false,
  active boolean not null default true,
  ingredient_id int references products,
  ingredient_qty int not null default 0 check (ingredient_qty >= 0),
  sort int not null default 0,
  unique (group_id, name)
);
create table product_options (
  product_id int not null references products on delete cascade,
  group_id int not null references option_groups on delete cascade,
  primary key (product_id, group_id)
);
create table recipes (
  product_id int not null references products on delete cascade,
  ingredient_id int not null references products,
  qty int not null check (qty > 0),
  primary key (product_id, ingredient_id)
);

create table shifts (
  id serial primary key,
  opened_by int not null references users,
  opened_at timestamptz not null default now(),
  opening_cash int not null check (opening_cash >= 0),
  closed_by int references users,
  closed_at timestamptz,
  expected_cash int,
  counted_cash int check (counted_cash >= 0),
  note text not null default ''
);
-- Tiệm có một ngăn tiền, nên mỗi lúc chỉ mở một ca.
create unique index shifts_one_open on shifts ((true)) where closed_at is null;
create table cash_moves (
  id serial primary key,
  shift_id int not null references shifts,
  amount int not null check (amount <> 0),
  reason text not null,
  user_id int references users,
  created_at timestamptz not null default now()
);

create table returns (
  id serial primary key,
  order_id int not null references orders,
  refund int not null check (refund >= 0),
  method text not null check (method in ('tien_mat', 'chuyen_khoan', 'doi_hang')),
  reason text not null,
  used_order_id int references orders,
  shift_id int references shifts,
  user_id int references users,
  created_at timestamptz not null default now()
);
create index returns_order on returns (order_id);

alter table order_items
  add column kind text not null default 'hang',
  add column note text not null default '',
  add column options jsonb not null default '[]',
  add column list_price int,
  add column returned int not null default 0,
  add constraint order_items_returned check (returned between 0 and qty);
create table return_items (
  return_id int not null references returns on delete cascade,
  order_item_id int not null references order_items,
  qty int not null check (qty > 0),
  amount int not null,
  restock boolean not null,
  primary key (return_id, order_item_id)
);

alter table orders
  add column discount int not null default 0 check (discount >= 0),
  add column discount_note text not null default '',
  add column surcharge int not null default 0 check (surcharge >= 0),
  add column surcharge_note text not null default '',
  add column return_credit int not null default 0,
  add column cash_given int,
  add column request_id text unique,
  add column token text unique,
  add column contact_name text not null default '',
  add column contact_phone text not null default '',
  add column deliver_when text not null default '',
  add column if_missing text not null default '',
  add column brew text check (brew in ('cho', 'dang_pha', 'xong')),
  add column paid_at timestamptz,
  add column shift_id int references shifts;
update orders set paid_at = coalesce(done_at, created_at) where paid;
create index orders_open on orders (status) where status in ('moi', 'dang_soan', 'dang_giao');
create index orders_brew on orders (brew) where brew in ('cho', 'dang_pha');

alter table stock_moves drop constraint stock_moves_kind_check;
alter table stock_moves add constraint stock_moves_kind_check check (kind in ('nhap', 'ban', 'huy_don', 'kiem_ke', 'hao_hut', 'dau_ky', 'tra_hang'));
create index stock_moves_order on stock_moves (order_id) where order_id is not null;

-- Khách đăng nhập trên website. verified: tiệm đã xác nhận đúng chủ số điện thoại, khi đó mới được đổi điểm.
alter table customers add column password_hash text, add column verified boolean not null default true;
create table customer_sessions (
  token_hash text primary key,
  customer_id int not null references customers on delete cascade,
  expires_at timestamptz not null
);

-- Nội dung đang hiện trên màn hình quay về phía khách, khi màn hình là một máy riêng.
create table displays (
  key text primary key,
  data jsonb not null default '{}',
  at timestamptz not null default now()
);

alter table option_groups enable row level security;
alter table options enable row level security;
alter table product_options enable row level security;
alter table recipes enable row level security;
alter table shifts enable row level security;
alter table cash_moves enable row level security;
alter table returns enable row level security;
alter table return_items enable row level security;
alter table customer_sessions enable row level security;
alter table displays enable row level security;
