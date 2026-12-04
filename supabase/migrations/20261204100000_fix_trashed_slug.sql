-- The Alias Premium Chesterfield Wingback Bed came over from WooCommerce with the slug "__trashed"
-- (the store had it in the bin). Give it a proper web address to match its page on the site.
update public.products
   set slug = 'alias-premium-chesterfield-wingback-bed-frame'
 where id = 45645 and slug = '__trashed';
