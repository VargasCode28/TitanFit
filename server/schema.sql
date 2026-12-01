CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(254) NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'customer'
  CHECK (role IN ('customer', 'admin'));

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL,
  description text NOT NULL DEFAULT '',
  price_clp integer NOT NULL CHECK (price_clp > 0),
  cost_clp integer NOT NULL CHECK (cost_clp >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_active_created_at_idx
  ON products (is_active, created_at DESC);

CREATE TABLE IF NOT EXISTS product_reservations (
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  guest_id uuid,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(user_id, guest_id) = 1)
);

CREATE UNIQUE INDEX IF NOT EXISTS product_reservations_user_product_idx
  ON product_reservations (user_id, product_id)
  WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS product_reservations_guest_product_idx
  ON product_reservations (guest_id, product_id)
  WHERE guest_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS product_reservations_active_product_idx
  ON product_reservations (product_id, expires_at);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  guest_id uuid,
  payment_method text NOT NULL
    CHECK (payment_method IN ('webpay_simulado', 'transferencia_simulada')),
  status text NOT NULL DEFAULT 'simulado'
    CHECK (status = 'simulado'),
  total_clp integer NOT NULL CHECK (total_clp > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(user_id, guest_id) <= 1)
);

CREATE INDEX IF NOT EXISTS orders_user_created_at_idx
  ON orders (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name varchar(120) NOT NULL,
  unit_price_clp integer NOT NULL CHECK (unit_price_clp > 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total_clp integer NOT NULL CHECK (line_total_clp > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx
  ON order_items (order_id);
