/** All site paths in one place */
export const routes = {
  home: '/',
  cars: '/cars',
  car: (slug: string) => `/cars/${slug}`,
  offers: '/offers',
  calculator: '/finance-calculator',
  calculatorFor: (slug: string) => `/finance-calculator?car=${encodeURIComponent(slug)}`,
  compare: '/compare',
  compareWith: (a: string, b?: string) => `/compare?a=${encodeURIComponent(a)}${b ? `&b=${encodeURIComponent(b)}` : ''}`,
  about: '/about',
  contact: '/contact',
  blog: '/blog',
  article: (slug: string) => `/blog/${slug}`,
  customRequest: '/custom-request',
};
