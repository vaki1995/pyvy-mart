-- Menu quầy nước theo bảng menu của tiệm. Sửa giá, thêm món trong mục Đồ uống; file này chỉ chạy một lần.
insert into option_groups (name, min_pick, max_pick, sort) values ('Vị', 1, 1, 0);
insert into options (group_id, name, price, preset, sort) select g.id, v.name, v.price, v.preset, v.sort from option_groups g, (values
  ('Việt quất', 0, false, 0),
  ('Dâu', 0, false, 1),
  ('Chanh dây', 0, false, 2),
  ('Đào', 0, false, 3),
  ('Vải', 0, false, 4),
  ('Thơm', 0, false, 5)
) v (name, price, preset, sort) where g.name = 'Vị';
insert into option_groups (name, min_pick, max_pick, sort) values ('Topping có sẵn', 0, 5, 1);
insert into options (group_id, name, price, preset, sort) select g.id, v.name, v.price, v.preset, v.sort from option_groups g, (values
  ('Trân châu đen', 0, true, 0),
  ('Trân châu trắng', 0, true, 1),
  ('Thạch cà phê', 0, true, 2),
  ('Pudding', 0, true, 3),
  ('Rau câu phô mai', 0, true, 4)
) v (name, price, preset, sort) where g.name = 'Topping có sẵn';
insert into option_groups (name, min_pick, max_pick, sort) values ('Topping thêm', 0, 8, 2);
insert into options (group_id, name, price, preset, sort) select g.id, v.name, v.price, v.preset, v.sort from option_groups g, (values
  ('Phô mai viên (2 viên)', 5000, false, 0),
  ('Khúc bạch chân mèo', 5000, false, 1),
  ('Sương sáo', 5000, false, 2),
  ('Trân châu ô long', 5000, false, 3),
  ('Thạch quế hoa', 5000, false, 4),
  ('Đác rim thơm', 10000, false, 5),
  ('Phô mai tươi (5 viên)', 10000, false, 6),
  ('Bánh flan', 10000, false, 7)
) v (name, price, preset, sort) where g.name = 'Topping thêm';
insert into option_groups (name, min_pick, max_pick, sort) values ('Đường', 1, 1, 3);
insert into options (group_id, name, price, preset, sort) select g.id, v.name, v.price, v.preset, v.sort from option_groups g, (values
  ('Đường bình thường', 0, true, 0),
  ('Ít đường', 0, false, 1),
  ('Không đường', 0, false, 2)
) v (name, price, preset, sort) where g.name = 'Đường';
insert into option_groups (name, min_pick, max_pick, sort) values ('Đá', 1, 1, 4);
insert into options (group_id, name, price, preset, sort) select g.id, v.name, v.price, v.preset, v.sort from option_groups g, (values
  ('Đá bình thường', 0, true, 0),
  ('Ít đá', 0, false, 1),
  ('Không đá', 0, false, 2),
  ('Đá để riêng', 0, false, 3)
) v (name, price, preset, sort) where g.name = 'Đá';
insert into categories (name, sort, kind) values ('Cà phê', -10, 'nuoc') on conflict (name) do update set kind = 'nuoc', sort = excluded.sort;
insert into products (name, unit, category_id, price, min_stock, online, kind, sort, source, source_id) select v.name, 'Ly', c.id, v.price, 0, true, 'nuoc', v.sort, 'menu-nuoc', v.name from categories c, (values
  ('Cà phê đen', 18000, 0),
  ('Cà phê sữa', 20000, 1),
  ('Bạc xỉu', 25000, 2),
  ('Cà phê kem muối', 25000, 3),
  ('Ca cao kem muối', 25000, 4)
) v (name, price, sort) where c.name = 'Cà phê';
insert into product_options (product_id, group_id) select p.id, g.id from products p join categories c on c.id = p.category_id, option_groups g where p.source = 'menu-nuoc' and c.name = 'Cà phê' and g.name in ('Đường', 'Đá');
insert into categories (name, sort, kind) values ('Trà sữa', -9, 'nuoc') on conflict (name) do update set kind = 'nuoc', sort = excluded.sort;
insert into products (name, unit, category_id, price, min_stock, online, kind, sort, source, source_id) select v.name, 'Ly', c.id, v.price, 0, true, 'nuoc', v.sort, 'menu-nuoc', v.name from categories c, (values
  ('Trà sữa truyền thống', 30000, 0),
  ('Trà sữa socola', 30000, 1),
  ('Trà sữa khoai môn', 30000, 2),
  ('Trà sữa Thái xanh', 30000, 3),
  ('Trà sữa gạo rang', 30000, 4),
  ('Sữa tươi trân châu đường đen', 30000, 5),
  ('Matcha latte', 30000, 6)
) v (name, price, sort) where c.name = 'Trà sữa';
insert into product_options (product_id, group_id) select p.id, g.id from products p join categories c on c.id = p.category_id, option_groups g where p.source = 'menu-nuoc' and c.name = 'Trà sữa' and g.name in ('Topping có sẵn', 'Topping thêm', 'Đường', 'Đá');
insert into categories (name, sort, kind) values ('Trà trái cây', -8, 'nuoc') on conflict (name) do update set kind = 'nuoc', sort = excluded.sort;
insert into products (name, unit, category_id, price, min_stock, online, kind, sort, source, source_id) select v.name, 'Ly', c.id, v.price, 0, true, 'nuoc', v.sort, 'menu-nuoc', v.name from categories c, (values
  ('Trà vải', 30000, 0),
  ('Trà đào', 30000, 1),
  ('Trà lài đác thơm', 30000, 2),
  ('Trà mãng cầu', 30000, 3),
  ('Trà ô long nhãn quế hoa', 30000, 4),
  ('Trà ổi hồng', 30000, 5)
) v (name, price, sort) where c.name = 'Trà trái cây';
insert into product_options (product_id, group_id) select p.id, g.id from products p join categories c on c.id = p.category_id, option_groups g where p.source = 'menu-nuoc' and c.name = 'Trà trái cây' and g.name in ('Topping thêm', 'Đường', 'Đá');
insert into categories (name, sort, kind) values ('Đồ uống khác', -7, 'nuoc') on conflict (name) do update set kind = 'nuoc', sort = excluded.sort;
insert into products (name, unit, category_id, price, min_stock, online, kind, sort, source, source_id) select v.name, 'Ly', c.id, v.price, 0, true, 'nuoc', v.sort, 'menu-nuoc', v.name from categories c, (values
  ('Milo dầm', 20000, 0),
  ('Nước sâm sương sáo hạt chia', 20000, 1),
  ('Soda trái cây', 20000, 2),
  ('Sữa chua lắc', 25000, 3),
  ('Dừa tươi', 20000, 4),
  ('Đá me', 20000, 5),
  ('Trà tắc', 15000, 6)
) v (name, price, sort) where c.name = 'Đồ uống khác';
insert into product_options (product_id, group_id) select p.id, g.id from products p join categories c on c.id = p.category_id, option_groups g where p.source = 'menu-nuoc' and c.name = 'Đồ uống khác' and g.name in ('Đá');
insert into product_options (product_id, group_id) select p.id, g.id from products p, option_groups g where p.source = 'menu-nuoc' and p.name in ('Soda trái cây', 'Sữa chua lắc') and g.name = 'Vị';
update products set unit = 'Trái' where source = 'menu-nuoc' and name = 'Dừa tươi';
delete from product_options where product_id = (select id from products where source = 'menu-nuoc' and name = 'Dừa tươi');
