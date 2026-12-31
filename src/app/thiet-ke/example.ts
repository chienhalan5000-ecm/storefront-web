// The goods of the order that all screens of the COD flow share: section 5 of the business document. Only names and prices are
// written here. Pictures, reviews, stock and the rest come from generated products of the same kind.
import type { Group, Product } from './catalogue.ts';

/** One price for every combination of the groups, all of them in stock. */
function oneEach(base: Product, groups: Group[], price: number): Pick<Product, 'groups' | 'variants'> {
  let all: string[][] = [[]];
  for (const { values } of groups) all = all.flatMap((chosen) => values.map((value) => [...chosen, value]));
  return {
    groups,
    variants: all.map((values, index) => ({ values, price, stock: 20 + (base.variants[index]?.stock ?? 0) })),
  };
}

export function exampleProducts(generated: Product[]): Product[] {
  const like = (picture: string) => generated.find(({ pictures }) => pictures.some((src) => src.includes(picture)))!;
  const shirt = like('/ao-thun/trang/');
  const trousers = like('/quan-jean/den/');
  const vase = like('/noi/');
  const notebook = like('/so-tay/');
  const sewing = { name: 'Nhà May An Nhiên', place: 'TP. Hồ Chí Minh', rating: 4.8, productCount: 126 };
  const pottery = { name: 'Gốm Mộc Lam', place: 'Hà Nội', rating: 4.9, productCount: 58 };

  return [
    {
      ...shirt,
      ...oneEach(shirt, shirt.groups, 150_000),
      id: '2001',
      name: 'Áo thun cổ tròn',
      shop: sewing,
    },
    {
      ...trousers,
      ...oneEach(trousers, [trousers.groups[0]!, { name: 'Size', values: ['M', 'L', 'XL'] }], 200_000),
      id: '2002',
      name: 'Quần vải ống đứng',
      shop: sewing,
      attributes: [
        ['Màu', trousers.groups[0]!.values.join(', ')],
        ['Size', 'M, L, XL'],
        ['Chất liệu', 'Vải tuyết mưa, ít nhăn'],
        ['Xuất xứ', 'Việt Nam'],
      ],
      description: [
        'Ống đứng từ đùi xuống gấu, cạp cao vừa. Vải có độ rũ, giặt máy không nhăn.',
        ...trousers.description.slice(1),
      ],
      reviews: trousers.reviews.map((review) => ({ ...review, variant: `${trousers.groups[0]!.values[0]}, L` })),
    },
    {
      ...vase,
      ...oneEach(vase, [], 300_000),
      id: '2003',
      name: 'Bình gốm men lam',
      shop: pottery,
      pictures: [1, 2, 3, 4, 5].map((view) => `/thiet-ke/anh/binh-gom/mac-dinh/${view}`),
      colourPictures: {},
      attributes: [
        ['Chất liệu', 'Gốm, men lam vẽ tay'],
        ['Kích thước', 'Cao 28 cm, miệng 8 cm'],
        ['Xuất xứ', 'Việt Nam'],
      ],
      description: [
        'Bình xoay tay, nung ở 1.250 độ. Hoa sen vẽ dưới men nên không phai, mỗi chiếc khác nhau đôi chút.',
        ...vase.description.slice(1),
      ],
      reviews: vase.reviews.map((review) => ({ ...review, variant: '' })),
    },
    {
      // What a seller may type. Every page must show it as text: test/browser/typed-text.test.ts.
      ...notebook,
      id: '2004',
      name: 'Sổ tay học lập trình <script>window.injected = 1</script>',
      description: [
        'Trang bìa in dòng </script><script>window.injected = 1</script> như trong bài học đầu tiên.',
        '<img src="x" onerror="window.injected = 1">',
        ...notebook.description.slice(1),
      ],
    },
  ];
}
