// Sample data in the shape returned by Open Library, shared by unit and e2e tests
export const dune = {
  key: '/works/OL1W',
  title: 'Dune',
  author_name: ['Frank Herbert'],
  first_publish_year: 1965,
  cover_i: 101,
  ratings_average: 4.3256,
};

export const goodOmens = {
  key: '/works/OL2W',
  title: 'Good Omens',
  author_name: ['Terry Pratchett', 'Neil Gaiman'],
  first_publish_year: 1990,
  cover_i: 102,
};

export const duneMessiah = {
  key: '/works/OL3W',
  title: 'Dune Messiah',
  author_name: ['Frank Herbert'],
  first_publish_year: 1969,
  cover_i: 103,
};

// Open Library leaves out fields it has no data for
export const bareBook = { key: '/works/OL4W', title: 'Lost Manuscript' };

export const allBooks = [dune, goodOmens, duneMessiah, bareBook];
