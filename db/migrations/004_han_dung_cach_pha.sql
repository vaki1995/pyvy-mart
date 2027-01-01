-- Cách pha hiện ở màn pha chế.
alter table products add column method text not null default '';

-- Một món có thể về nhiều lô khác hạn trong cùng phiếu.
alter table purchase_items add column expires_on date;
alter table purchase_items drop constraint purchase_items_purchase_id_product_id_key;
create index purchase_items_purchase on purchase_items (purchase_id);

-- Lô hàng có ghi hạn dùng. Tổng qty các lô không vượt quá số tồn; phần tồn còn lại là hàng chưa ghi hạn.
create table lots (
  id serial primary key,
  product_id int not null references products,
  purchase_id int references purchases,
  expires_on date not null,
  qty_in int not null check (qty_in > 0),
  qty int not null check (qty >= 0),
  created_at timestamptz not null default now()
);
create index lots_con on lots (expires_on) where qty > 0;
create index lots_product on lots (product_id) where qty > 0;
-- Mỗi lần xuất nhập đã lấy từ lô nào, để hủy đơn hay trả hàng thì trả đúng lô.
create table lot_moves (
  lot_id int not null references lots,
  move_id bigint not null references stock_moves,
  qty int not null check (qty <> 0),
  primary key (lot_id, move_id)
);
create index lot_moves_move on lot_moves (move_id);
alter table lots enable row level security;
alter table lot_moves enable row level security;
