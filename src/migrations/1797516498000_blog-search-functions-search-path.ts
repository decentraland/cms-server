/* eslint-disable @typescript-eslint/naming-convention */
import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate'

export const shorthands: ColumnDefinitions | undefined = undefined

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    CREATE OR REPLACE FUNCTION cms_blog_post_search_text(content jsonb, locale text)
    RETURNS text AS $$
      SELECT concat_ws(' ',
        content->'fields'->'title'->>locale,
        content->'fields'->'description'->>locale,
        cms_rich_text_to_plain(content->'fields'->'body'->locale)
      );
    $$ LANGUAGE sql IMMUTABLE SET search_path = pg_catalog, public;
  `)

  pgm.sql(`
    CREATE OR REPLACE FUNCTION cms_blog_post_weighted_tsv(content jsonb, locale text, cfg regconfig)
    RETURNS tsvector AS $$
      SELECT
        setweight(to_tsvector(cfg, coalesce(content->'fields'->'title'->>locale, '')), 'A') ||
        setweight(to_tsvector(cfg, coalesce(content->'fields'->'description'->>locale, '')), 'B') ||
        setweight(to_tsvector(cfg, cms_rich_text_to_plain(content->'fields'->'body'->locale)), 'C');
    $$ LANGUAGE sql IMMUTABLE SET search_path = pg_catalog, public;
  `)
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`ALTER FUNCTION cms_blog_post_search_text(jsonb, text) RESET search_path`)
  pgm.sql(`ALTER FUNCTION cms_blog_post_weighted_tsv(jsonb, text, regconfig) RESET search_path`)
}
