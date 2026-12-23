/** Cache tags for this feature. Queries and the writes that refresh them both read these. */
export const homeTags = {
  storefront: 'home-page-v3',
  page: 'home-page',
  sections: 'home-sections',
  coverPhotos: 'cover-photos',
};

/** Every part of the home page is rebuilt in the background once a day, so the order and review counts stay current. */
export const HOME_PAGE_LIFE = {
  stale: 60 * 60 * 24 * 30,
  revalidate: 60 * 60 * 24,
  expire: 60 * 60 * 24 * 365 * 2,
};
