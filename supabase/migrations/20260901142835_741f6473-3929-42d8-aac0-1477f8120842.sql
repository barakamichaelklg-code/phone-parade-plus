
-- GRANTS
GRANT SELECT ON public.categories, public.brands, public.shops, public.products, public.product_images, public.reviews, public.coupons TO anon;
GRANT SELECT ON public.categories, public.brands, public.shops, public.products, public.product_images, public.reviews, public.coupons TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shops, public.products, public.product_images, public.reviews, public.coupons, public.categories, public.brands TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.user_roles, public.addresses, public.cart_items, public.favorites, public.orders, public.order_items, public.payments, public.chats, public.messages, public.notifications TO authenticated;
GRANT ALL ON public.categories, public.brands, public.shops, public.products, public.product_images, public.reviews, public.coupons, public.profiles, public.user_roles, public.addresses, public.cart_items, public.favorites, public.orders, public.order_items, public.payments, public.chats, public.messages, public.notifications TO service_role;

-- REALTIME
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.chats REPLICA IDENTITY FULL;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
DO $$ BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.messages; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.chats; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

-- ROLES for existing user
INSERT INTO public.user_roles (user_id, role) VALUES
  ('7cefd500-4f25-447a-b597-5013b9b9688c','vendor'),
  ('7cefd500-4f25-447a-b597-5013b9b9688c','admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- CATEGORIES
INSERT INTO public.categories (id, name, slug, icon, sort_order) VALUES
  ('11111111-0000-4000-8000-000000000001','Smartphones','smartphones','Smartphone',1),
  ('11111111-0000-4000-8000-000000000002','Tablettes','tablettes','Tablet',2),
  ('11111111-0000-4000-8000-000000000003','Écouteurs & Audio','audio','Headphones',3),
  ('11111111-0000-4000-8000-000000000004','Chargeurs & Câbles','chargeurs','Cable',4),
  ('11111111-0000-4000-8000-000000000005','Coques & Protection','coques','Shield',5),
  ('11111111-0000-4000-8000-000000000006','Montres connectées','montres','Watch',6);

-- BRANDS
INSERT INTO public.brands (id, name, slug) VALUES
  ('22222222-0000-4000-8000-000000000001','Apple','apple'),
  ('22222222-0000-4000-8000-000000000002','Samsung','samsung'),
  ('22222222-0000-4000-8000-000000000003','Xiaomi','xiaomi'),
  ('22222222-0000-4000-8000-000000000004','Tecno','tecno'),
  ('22222222-0000-4000-8000-000000000005','Infinix','infinix'),
  ('22222222-0000-4000-8000-000000000006','Anker','anker');

-- SHOPS
INSERT INTO public.shops (id, owner_id, name, slug, description, phone, email, address, city, country, status, rating, logo_url, banner_url) VALUES
  ('33333333-0000-4000-8000-000000000001','7cefd500-4f25-447a-b597-5013b9b9688c','Mobile Store Abidjan','mobile-store-abidjan','Spécialiste des smartphones neufs et reconditionnés avec garantie 12 mois.','+225 07 00 00 00','contact@mobilestore.ci','Plateau, Rue du Commerce','Abidjan','Côte d''Ivoire','active',4.7,'https://picsum.photos/seed/shop1logo/200/200','https://picsum.photos/seed/shop1banner/1200/400'),
  ('33333333-0000-4000-8000-000000000002','7cefd500-4f25-447a-b597-5013b9b9688c','TechAccess Dakar','techaccess-dakar','Accessoires premium : audio, chargeurs, protection et montres connectées.','+221 77 000 00 00','hello@techaccess.sn','Plateau, Avenue Pompidou','Dakar','Sénégal','active',4.5,'https://picsum.photos/seed/shop2logo/200/200','https://picsum.photos/seed/shop2banner/1200/400');

-- PRODUCTS
INSERT INTO public.products (id, shop_id, category_id, brand_id, title, slug, description, price, compare_at_price, currency, stock, color, memory, ram, warranty_months, is_active, is_featured, rating, sales_count) VALUES
  ('44444444-0000-4000-8000-000000000001','33333333-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000001','22222222-0000-4000-8000-000000000001','iPhone 15 Pro Max 256 Go','iphone-15-pro-max-256','Écran Super Retina XDR 6,7", puce A17 Pro, châssis titane, appareil photo 48 Mpx.',899000,999000,'XOF',12,'Titane naturel','256 Go','8 Go',12,true,true,4.9,42),
  ('44444444-0000-4000-8000-000000000002','33333333-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000001','22222222-0000-4000-8000-000000000002','Samsung Galaxy S24 Ultra','samsung-galaxy-s24-ultra','S Pen intégré, zoom 100x, écran Dynamic AMOLED 2X 6,8".',849000,929000,'XOF',9,'Noir titane','512 Go','12 Go',24,true,true,4.8,31),
  ('44444444-0000-4000-8000-000000000003','33333333-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000001','22222222-0000-4000-8000-000000000003','Xiaomi Redmi Note 13 Pro','xiaomi-redmi-note-13-pro','Capteur 200 Mpx, charge turbo 67W, AMOLED 120 Hz.',185000,215000,'XOF',34,'Bleu','256 Go','8 Go',12,true,true,4.6,120),
  ('44444444-0000-4000-8000-000000000004','33333333-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000001','22222222-0000-4000-8000-000000000004','Tecno Camon 30','tecno-camon-30','Selfie 50 Mpx, batterie 5000 mAh, charge rapide 70W.',135000,NULL,'XOF',50,'Vert','256 Go','8 Go',12,true,false,4.3,88),
  ('44444444-0000-4000-8000-000000000005','33333333-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000001','22222222-0000-4000-8000-000000000005','Infinix Note 40 Pro','infinix-note-40-pro','Charge MagCharge 20W, écran AMOLED 120 Hz, Helio G99.',129000,149000,'XOF',27,'Noir','256 Go','12 Go',12,true,false,4.4,64),
  ('44444444-0000-4000-8000-000000000006','33333333-0000-4000-8000-000000000001','11111111-0000-4000-8000-000000000002','22222222-0000-4000-8000-000000000001','iPad Air M2 11"','ipad-air-m2-11','Puce M2, écran Liquid Retina, compatible Apple Pencil Pro.',529000,NULL,'XOF',7,'Gris sidéral','128 Go','8 Go',12,true,true,4.8,18),
  ('44444444-0000-4000-8000-000000000007','33333333-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000003','22222222-0000-4000-8000-000000000001','AirPods Pro 2 USB-C','airpods-pro-2-usbc','Réduction de bruit active, audio spatial, boîtier MagSafe.',159000,179000,'XOF',40,'Blanc',NULL,NULL,12,true,true,4.7,210),
  ('44444444-0000-4000-8000-000000000008','33333333-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000003','22222222-0000-4000-8000-000000000006','Anker Soundcore Q30','anker-soundcore-q30','Casque ANC hybride, 40h d''autonomie, Bluetooth 5.0.',49000,59000,'XOF',60,'Noir',NULL,NULL,18,true,false,4.5,175),
  ('44444444-0000-4000-8000-000000000009','33333333-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000004','22222222-0000-4000-8000-000000000006','Chargeur Anker 65W GaN','anker-65w-gan','3 ports USB-C/USB-A, technologie GaN compacte.',29000,NULL,'XOF',80,'Blanc',NULL,NULL,24,true,false,4.6,320),
  ('44444444-0000-4000-8000-000000000010','33333333-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000004','22222222-0000-4000-8000-000000000006','Câble USB-C 100W tressé 2m','cable-usbc-100w','Charge rapide 100W, nylon tressé haute résistance.',9000,12000,'XOF',150,'Gris',NULL,NULL,12,true,false,4.4,540),
  ('44444444-0000-4000-8000-000000000011','33333333-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000005','22222222-0000-4000-8000-000000000002','Coque antichoc Galaxy S24','coque-antichoc-s24','Protection militaire MIL-STD-810G, bords renforcés.',7500,NULL,'XOF',200,'Transparent',NULL,NULL,6,true,false,4.2,410),
  ('44444444-0000-4000-8000-000000000012','33333333-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000006','22222222-0000-4000-8000-000000000002','Galaxy Watch 6 Classic','galaxy-watch-6-classic','Lunette rotative, suivi santé avancé, GPS intégré.',219000,249000,'XOF',15,'Argent',NULL,NULL,24,true,true,4.6,55);

-- PRODUCT IMAGES
INSERT INTO public.product_images (product_id, url, sort_order)
SELECT p.id, 'https://picsum.photos/seed/' || p.slug || '/900/900', 0 FROM public.products p;
INSERT INTO public.product_images (product_id, url, sort_order)
SELECT p.id, 'https://picsum.photos/seed/' || p.slug || '-2/900/900', 1 FROM public.products p;
