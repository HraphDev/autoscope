-- ============================================================
-- AutoScope — Schéma PostgreSQL (Phase 5)
-- ============================================================

DROP TABLE IF EXISTS predictions_log CASCADE;
DROP TABLE IF EXISTS part_offers CASCADE;
DROP TABLE IF EXISTS catalog_parts CASCADE;
DROP TABLE IF EXISTS part_fitment CASCADE;
DROP TABLE IF EXISTS vehicles_ref CASCADE;
DROP TABLE IF EXISTS cars CASCADE;

-- 1. Voitures enrichies (dataset ML principal)
CREATE TABLE cars (
    car_id                  BIGSERIAL PRIMARY KEY,
    manufacturer_canonical  TEXT NOT NULL,
    model_canonical         TEXT,
    year                    INTEGER NOT NULL,
    mileage                 NUMERIC(12, 2) NOT NULL,
    engine                  TEXT,
    transmission            TEXT,
    drivetrain              TEXT,
    fuel_type               TEXT,
    accidents_or_damage     NUMERIC(3, 1),
    one_owner               NUMERIC(3, 1),
    personal_use_only       NUMERIC(3, 1),
    price                   NUMERIC(12, 2) NOT NULL,
    vehicle_age             INTEGER NOT NULL,
    mileage_per_year        NUMERIC(12, 2),
    price_per_year          NUMERIC(12, 2)
);
CREATE INDEX idx_cars_make ON cars(manufacturer_canonical);
CREATE INDEX idx_cars_make_model ON cars(manufacturer_canonical, model_canonical);
CREATE INDEX idx_cars_year ON cars(year);
CREATE INDEX idx_cars_price ON cars(price);

-- 2. Référentiel marques/modèles (11 marchés dont MA)
CREATE TABLE vehicles_ref (
    ref_id                      BIGSERIAL PRIMARY KEY,
    region                      VARCHAR(50),
    market                      VARCHAR(10) NOT NULL,
    make_key                    VARCHAR(100),
    model_key                   VARCHAR(150),
    make                        VARCHAR(100) NOT NULL,
    model                       VARCHAR(150) NOT NULL,
    first_observed_model_year   INTEGER,
    last_observed_model_year    INTEGER,
    observed_year_count         INTEGER,
    observation_count           INTEGER,
    sources                     TEXT,
    label_types                 TEXT
);
CREATE INDEX idx_ref_market ON vehicles_ref(market);
CREATE INDEX idx_ref_make_key ON vehicles_ref(make_key);
CREATE INDEX idx_ref_make_model ON vehicles_ref(make_key, model_key);

-- 3. Pièces — compatibilité (depuis auto-parts.sqlite / mann_fitment)
CREATE TABLE part_fitment (
    fitment_id          BIGSERIAL PRIMARY KEY,
    make                VARCHAR(100),
    model               VARCHAR(150),
    engine_description  TEXT,
    engine_code         VARCHAR(100),
    production_window   VARCHAR(100),
    row_qualifiers      TEXT,
    filter_type         VARCHAR(100),
    mann_number         VARCHAR(100),
    catalog_suffix      VARCHAR(50),
    pdf_url             TEXT,
    pdf_page            INTEGER,
    pdf_line            INTEGER
);
CREATE INDEX idx_fitment_make_model ON part_fitment(make, model);

-- 4. Pièces — catalogue général
CREATE TABLE catalog_parts (
    part_id             BIGSERIAL PRIMARY KEY,
    source              VARCHAR(100),
    part_url            TEXT,
    region              VARCHAR(50),
    market              VARCHAR(50),
    locale              VARCHAR(20),
    title               VARCHAR(300),
    brand               VARCHAR(150),
    retailer_sku        VARCHAR(100),
    manufacturer_number VARCHAR(100),
    oe_number           VARCHAR(100),
    catalog_number      VARCHAR(100),
    fitment_text        TEXT,
    listed_at_url       TEXT,
    observed_at         VARCHAR(50),
    source_name         VARCHAR(150)
);

-- 5. Pièces — offres & prix vendeurs
CREATE TABLE part_offers (
    offer_id        BIGSERIAL PRIMARY KEY,
    source          VARCHAR(100),
    part_url        TEXT,
    observed_at     VARCHAR(50),
    price           NUMERIC(12, 2),
    currency        VARCHAR(10),
    stock_text      VARCHAR(100),
    stock_quantity  INTEGER,
    dispatch_days   INTEGER
);

-- 6. Journal des prédictions API (monitoring / Evidently)
CREATE TABLE predictions_log (
    prediction_id           BIGSERIAL PRIMARY KEY,
    created_at              TIMESTAMPTZ DEFAULT NOW(),
    manufacturer            VARCHAR(100),
    model                   VARCHAR(150),
    year                    INTEGER,
    mileage                 NUMERIC(12, 2),
    fuel_type               TEXT,
    transmission            TEXT,
    predicted_price_usd     NUMERIC(12, 2) NOT NULL,
    model_version           VARCHAR(50)
);
