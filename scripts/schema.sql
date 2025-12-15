-- Crime Visualization Platform Database Schema
-- PostgreSQL + PostGIS

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Drop existing table if it exists (for clean setup)
DROP TABLE IF EXISTS crimes CASCADE;

-- Create the main crimes table
CREATE TABLE crimes (
    dr_no BIGINT PRIMARY KEY,
    date_reported DATE NOT NULL,
    date_occurrence TIMESTAMP NOT NULL,
    time_occurrence TIME,
    area_name VARCHAR(50),
    part_1_2 SMALLINT,
    crime_code INTEGER NOT NULL,
    crime_desc VARCHAR(255) NOT NULL,
    mocodes TEXT,
    victim_age SMALLINT,
    victim_sex CHAR(10),
    victim_descent VARCHAR(50),
    premise VARCHAR(255),
    weapon VARCHAR(255),
    status VARCHAR(100),
    location VARCHAR(255),
    geom GEOMETRY(Point, 4326) NOT NULL
);

-- Create indexes for common query patterns
CREATE INDEX idx_crimes_date_occurrence ON crimes(date_occurrence);
CREATE INDEX idx_crimes_date_reported ON crimes(date_reported);
CREATE INDEX idx_crimes_crime_code ON crimes(crime_code);
CREATE INDEX idx_crimes_crime_desc ON crimes(crime_desc);
CREATE INDEX idx_crimes_area_name ON crimes(area_name);
CREATE INDEX idx_crimes_victim_sex ON crimes(victim_sex);
CREATE INDEX idx_crimes_victim_age ON crimes(victim_age);
CREATE INDEX idx_crimes_status ON crimes(status);

-- Spatial index for geometry queries (most important for map performance)
CREATE INDEX idx_crimes_geom ON crimes USING GIST(geom);

-- Composite indexes for common filter combinations
CREATE INDEX idx_crimes_date_area ON crimes(date_occurrence, area_name);
CREATE INDEX idx_crimes_date_crime ON crimes(date_occurrence, crime_code);

-- Create a view for easier querying with lat/lon
CREATE OR REPLACE VIEW crimes_with_coords AS
SELECT 
    dr_no,
    date_reported,
    date_occurrence,
    time_occurrence,
    area_name,
    part_1_2,
    crime_code,
    crime_desc,
    mocodes,
    victim_age,
    victim_sex,
    victim_descent,
    premise,
    weapon,
    status,
    location,
    ST_Y(geom) as lat,
    ST_X(geom) as lon,
    geom
FROM crimes;

-- Aggregated table for daily counts (for timeline performance)
CREATE TABLE IF NOT EXISTS daily_crime_counts (
    date DATE PRIMARY KEY,
    total_count INTEGER NOT NULL,
    by_area JSONB,
    by_crime_type JSONB
);

-- Function to refresh daily counts
CREATE OR REPLACE FUNCTION refresh_daily_counts()
RETURNS void AS $$
BEGIN
    TRUNCATE daily_crime_counts;
    
    INSERT INTO daily_crime_counts (date, total_count, by_area, by_crime_type)
    SELECT 
        date_occurrence::date as date,
        COUNT(*) as total_count,
        jsonb_object_agg(COALESCE(area_name, 'Unknown'), area_count) as by_area,
        jsonb_object_agg(COALESCE(crime_desc, 'Unknown'), crime_count) as by_crime_type
    FROM (
        SELECT 
            date_occurrence,
            area_name,
            crime_desc,
            COUNT(*) OVER (PARTITION BY date_occurrence::date, area_name) as area_count,
            COUNT(*) OVER (PARTITION BY date_occurrence::date, crime_desc) as crime_count
        FROM crimes
    ) sub
    GROUP BY date_occurrence::date;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions (adjust as needed for your setup)
-- GRANT SELECT ON crimes TO web_user;
-- GRANT SELECT ON crimes_with_coords TO web_user;
-- GRANT SELECT ON daily_crime_counts TO web_user;

COMMENT ON TABLE crimes IS 'LA Crime data from 2020 to present';
COMMENT ON COLUMN crimes.dr_no IS 'Division of Records Number - unique identifier';
COMMENT ON COLUMN crimes.geom IS 'Point geometry in WGS84 (EPSG:4326)';
