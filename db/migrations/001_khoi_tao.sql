-- Tiền lưu bằng số nguyên đồng. Số tồn là số nguyên theo đơn vị bán.
create table users (
  id serial primary key,
  username text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('owner', 'staff')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table sessions (
  token_hash text primary key,
  user_id int not null references users on delete cascade,
  expires_at timestamptz not null
);
create table login_attempts (
  username text primary key,
  failed int not null default 0,
  locked_until timestamptz
);

create table settings (
  key text primary key,
  value jsonb not null
);

create table categories (
  id serial primary key,
  name text not null unique,
  sort int not null default 0
);
-- Bỏ dấu để tìm "sua tuoi" ra "Sữa tươi".
create function khong_dau(t text) returns text language sql immutable parallel safe as $$
  select lower(translate(normalize(t, NFC), 'áàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÉÈẺẼẸÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤƯỨỪỬỮỰÝỲỶỸỴĐ', 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyydaaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'))
$$;

create table products (
  id serial primary key,
  barcode text unique,
  name text not null,
  name_search text generated always as (khong_dau(name)) stored,
  unit text not null default '',
  brand text not null default '',
  category_id int references categories on delete set null,
  price int not null check (price >= 0),
  cost int not null default 0 check (cost >= 0),
  stock int not null default 0,
  min_stock int not null default 5 check (min_stock >= 0),
  image_url text not null default '',
  description text not null default '',
  online boolean not null default false,
  active boolean not null default true,
  source text,
  source_id text,
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, source_id)
);
create index products_category on products (category_id);

create table stock_moves (
  id bigserial primary key,
  product_id int not null references products,
  qty int not null check (qty <> 0),
  balance int not null,
  kind text not null check (kind in ('nhap', 'ban', 'huy_don', 'kiem_ke', 'hao_hut', 'dau_ky')),
  order_id int,
  purchase_id int,
  note text not null default '',
  user_id int references users,
  created_at timestamptz not null default now()
);
create index stock_moves_product on stock_moves (product_id, id desc);

create table suppliers (
  id serial primary key,
  name text not null unique,
  phone text not null default '',
  note text not null default ''
);
create table purchases (
  id serial primary key,
  supplier_id int not null references suppliers,
  status text not null default 'nhap_tam' check (status in ('nhap_tam', 'da_nhan', 'huy')),
  paid int not null default 0 check (paid >= 0),
  note text not null default '',
  total int not null default 0,
  user_id int references users,
  created_at timestamptz not null default now(),
  received_at timestamptz
);
create table purchase_items (
  id serial primary key,
  purchase_id int not null references purchases on delete cascade,
  product_id int not null references products,
  qty int not null check (qty > 0),
  cost int not null check (cost >= 0),
  unique (purchase_id, product_id)
);

create table customers (
  id serial primary key,
  name text not null,
  phone text not null unique,
  block text not null default '',
  apartment text not null default '',
  note text not null default '',
  points int not null default 0 check (points >= 0),
  spent bigint not null default 0,
  created_at timestamptz not null default now()
);

create table vouchers (
  id serial primary key,
  code text not null unique check (code = upper(code)),
  name text not null,
  kind text not null check (kind in ('phan_tram', 'so_tien', 'phi_giao')),
  value int not null default 0 check (value >= 0),
  max_discount int check (max_discount > 0),
  min_order int not null default 0 check (min_order >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  usage_limit int check (usage_limit > 0),
  per_customer int check (per_customer > 0),
  used int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'phan_tram' or value between 1 and 100)
);

create table orders (
  id serial primary key,
  channel text not null check (channel in ('quay', 'dien_thoai', 'app', 'website')),
  status text not null default 'moi' check (status in ('moi', 'dang_soan', 'dang_giao', 'hoan_tat', 'huy')),
  customer_id int references customers,
  deliver_to text not null default '',
  note text not null default '',
  payment text not null check (payment in ('tien_mat', 'vietqr')),
  paid boolean not null default false,
  subtotal int not null,
  voucher_id int references vouchers,
  voucher_discount int not null default 0,
  points_used int not null default 0,
  points_discount int not null default 0,
  shipping_fee int not null default 0,
  total int not null check (total >= 0),
  points_earned int not null default 0,
  user_id int references users,
  created_at timestamptz not null default now(),
  done_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text not null default ''
);
create index orders_created on orders (created_at desc);
create index orders_customer on orders (customer_id);
create table order_items (
  id serial primary key,
  order_id int not null references orders on delete cascade,
  product_id int not null references products,
  name text not null,
  qty int not null check (qty > 0),
  price int not null,
  cost int not null
);
create index order_items_order on order_items (order_id);
create index order_items_product on order_items (product_id);

create table point_moves (
  id bigserial primary key,
  customer_id int not null references customers,
  points int not null check (points <> 0),
  balance int not null,
  kind text not null check (kind in ('tich', 'doi', 'hoan', 'thu_hoi', 'dieu_chinh')),
  order_id int references orders,
  note text not null default '',
  user_id int references users,
  created_at timestamptz not null default now()
);
create index point_moves_customer on point_moves (customer_id, id desc);

alter table stock_moves add foreign key (order_id) references orders;
alter table stock_moves add foreign key (purchase_id) references purchases;

-- Trên Supabase, chặn API công khai: chỉ máy chủ của tiệm (kết nối trực tiếp) đọc được.
alter table users enable row level security;
alter table sessions enable row level security;
alter table login_attempts enable row level security;
alter table settings enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table stock_moves enable row level security;
alter table suppliers enable row level security;
alter table purchases enable row level security;
alter table purchase_items enable row level security;
alter table customers enable row level security;
alter table vouchers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table point_moves enable row level security;
