// Invented products for the design preview: a generator with a fixed seed, so every start shows the same shop.
// Nothing here is real. ECM-10 replaces this file with answers of the bff.
import { colours, type Kind } from './drawings.ts';
import { exampleProducts } from './example.ts';

export type Group = { name: string; values: string[] };
export type Variant = { values: string[]; price: number; stock: number };
export type Review = { author: string; rating: number; variant: string; text: string; writtenAt: Date };
export type Shop = { name: string; place: string; rating: number; productCount: number };
export type Product = {
  id: string;
  name: string;
  category: string;
  addedAt: Date;
  /** Addresses of the pictures. */
  pictures: string[];
  /** The first group is the colour if the product has colours; then `colourPictures` has one picture per colour. */
  groups: Group[];
  colourPictures: Record<string, string>;
  variants: Variant[];
  shop: Shop;
  attributes: [name: string, value: string][];
  description: string[];
  // Not in spec 01, only for the look.
  rating: number;
  ratingCount: number;
  soldCount: number;
  reviews: Review[];
};

export const categories = [
  { id: 'thoi-trang-nu', name: 'Thời trang nữ' },
  { id: 'thoi-trang-nam', name: 'Thời trang nam' },
  { id: 'dien-tu', name: 'Điện tử, phụ kiện' },
  { id: 'nha-cua', name: 'Nhà cửa, đời sống' },
  { id: 'lam-dep', name: 'Sức khoẻ, làm đẹp' },
  { id: 'van-phong-pham', name: 'Văn phòng phẩm' },
  { id: 'thuc-pham', name: 'Thực phẩm' },
];

type Colour = keyof typeof colours;
type Template = {
  kind: Kind;
  category: string;
  /** One of each list makes a name; the last list is left out now and then. */
  words: [string[], string[], string[]];
  price: [from: number, to: number];
  colours?: Colour[];
  options?: Group;
  attributes: [string, string][];
  description: string;
};

const SIZES = { name: 'Size', values: ['S', 'M', 'L', 'XL'] };

const templates: Template[] = [
  {
    kind: 'ao-thun',
    category: 'thoi-trang-nam',
    words: [
      ['Áo thun cổ tròn', 'Áo thun tay ngắn', 'Áo thun nam nữ'],
      ['cotton 100% form rộng', 'cotton co giãn bốn chiều', 'vải dày dặn dáng suông'],
      ['mặc nhà hay đi chơi đều hợp', 'không xù lông, không phai màu sau nhiều lần giặt máy'],
    ],
    price: [89, 189],
    colours: ['Trắng', 'Đen', 'Xanh navy', 'Hồng', 'Be'],
    options: SIZES,
    attributes: [
      ['Chất liệu', 'Cotton 100%, 230 g/m²'],
      ['Kiểu dáng', 'Suông, vai rơi'],
    ],
    description: 'Vải cotton hai chiều dày vừa phải, mặc mát và không lộ. Cổ áo bo gân, giặt nhiều lần không bị giãn.',
  },
  {
    kind: 'tai-nghe',
    category: 'dien-tu',
    words: [
      ['Tai nghe chụp tai', 'Tai nghe không dây', 'Tai nghe chụp tai không dây'],
      ['chống ồn, pin 40 giờ', 'gập gọn, có mic đàm thoại', 'đệm êm, nghe cả ngày không đau tai'],
      ['kết nối cùng lúc hai thiết bị', 'dùng cho điện thoại, máy tính bảng và máy tính xách tay'],
    ],
    price: [259, 890],
    colours: ['Đen', 'Trắng', 'Xanh dương'],
    attributes: [
      ['Kết nối', 'Bluetooth 5.3 và dây 3,5 mm'],
      ['Thời lượng pin', '40 giờ'],
      ['Bảo hành', '12 tháng'],
    ],
    description: 'Đệm tai bằng mút hoạt tính bọc da mềm, đeo lâu không nóng. Sạc 10 phút nghe được khoảng 3 giờ.',
  },
  {
    kind: 'vay',
    category: 'thoi-trang-nu',
    words: [
      ['Váy hai dây', 'Đầm xoè dự tiệc', 'Váy đi biển'],
      ['vải lụa mềm có lót trong', 'dáng dài qua gối', 'eo chun tôn dáng'],
      ['phù hợp đi làm, đi chơi và chụp ảnh ngoài trời', 'có túi hai bên'],
    ],
    price: [179, 459],
    colours: ['Hồng', 'Đỏ', 'Xanh lá', 'Vàng'],
    options: { name: 'Size', values: ['S', 'M', 'L'] },
    attributes: [
      ['Chất liệu', 'Lụa pha, có lớp lót'],
      ['Chiều dài', '112 cm'],
    ],
    description: 'Dáng xoè nhẹ, eo chun phía sau nên dễ mặc với nhiều vóc người. Dây áo chỉnh được độ dài.',
  },
  {
    kind: 'binh',
    category: 'nha-cua',
    words: [
      ['Bình giữ nhiệt', 'Bình nước giữ nhiệt'],
      ['inox 304 hai lớp', 'nắp khoá chống tràn', 'có quai xách tay'],
      ['giữ nóng 12 giờ, giữ lạnh 24 giờ', 'mang đi học, đi làm, đi tập'],
    ],
    price: [119, 320],
    colours: ['Xanh lá', 'Hồng', 'Trắng', 'Đen'],
    options: { name: 'Dung tích', values: ['350 ml', '500 ml', '750 ml'] },
    attributes: [
      ['Chất liệu', 'Inox 304, nắp nhựa PP'],
      ['Giữ nhiệt', 'Nóng 12 giờ, lạnh 24 giờ'],
    ],
    description: 'Hai lớp inox hút chân không, cầm bên ngoài không nóng tay. Miệng rộng nên cho đá và rửa đều dễ.',
  },
  {
    kind: 'giay',
    category: 'thoi-trang-nam',
    words: [
      ['Giày thể thao', 'Giày chạy bộ', 'Giày sneaker'],
      ['đế êm chống trượt', 'lưới thoáng khí siêu nhẹ', 'cổ thấp dễ phối đồ'],
      ['đi học, đi làm, đi bộ đường dài', 'tặng kèm một đôi dây giày'],
    ],
    price: [299, 750],
    colours: ['Trắng', 'Xanh dương', 'Đen'],
    options: { name: 'Size', values: ['39', '40', '41', '42', '43'] },
    attributes: [
      ['Chất liệu', 'Vải lưới, da tổng hợp'],
      ['Đế', 'Cao su, cao 3 cm'],
    ],
    description: 'Phần thân bằng vải lưới nên chân không bí. Form giày vừa chân, chân bè nên chọn lớn hơn một size.',
  },
  {
    kind: 'son',
    category: 'lam-dep',
    words: [
      ['Son lì', 'Son thỏi'],
      ['mềm môi, lâu trôi', 'chất nhung mịn', 'có dưỡng ẩm'],
      ['không khô môi, dùng được hằng ngày', 'màu lên chuẩn ngay từ lớp đầu tiên'],
    ],
    price: [99, 289],
    colours: ['Đỏ', 'Cam', 'Nâu', 'Hồng'],
    attributes: [
      ['Khối lượng', '3,5 g'],
      ['Hạn dùng', '36 tháng, 12 tháng sau khi mở'],
    ],
    description: 'Chất son mịn, lướt nhẹ và không lộ vân môi. Màu trên ảnh có thể khác đôi chút tuỳ màn hình.',
  },
  {
    kind: 'den',
    category: 'nha-cua',
    words: [
      ['Đèn bàn học', 'Đèn để bàn'],
      ['chống loá ba mức sáng', 'chân đế gỗ', 'cổ xoay linh hoạt'],
      ['cắm điện hoặc dùng pin sạc', 'ánh sáng vàng ấm cho phòng ngủ'],
    ],
    price: [149, 420],
    colours: ['Vàng', 'Trắng', 'Xanh lá'],
    attributes: [
      ['Công suất', '9 W'],
      ['Nguồn điện', 'USB-C, 5 V'],
      ['Bảo hành', '6 tháng'],
    ],
    description: 'Ba mức sáng, chạm để đổi. Ánh sáng dịu, không nhấp nháy, phù hợp đọc sách buổi tối.',
  },
  {
    kind: 'tui',
    category: 'thoi-trang-nu',
    words: [
      ['Túi xách tay', 'Túi đeo chéo', 'Túi công sở'],
      ['da mềm khoá kim loại', 'đựng vừa A4', 'cỡ nhỏ nhiều ngăn'],
      ['kèm dây đeo dài tháo rời', 'đi làm, đi tiệc, đi du lịch ngắn ngày'],
    ],
    price: [199, 590],
    colours: ['Nâu', 'Đen', 'Be', 'Đỏ'],
    attributes: [
      ['Chất liệu', 'Da tổng hợp'],
      ['Kích thước', '28 × 21 × 11 cm'],
    ],
    description: 'Ngăn chính có khoá kéo, bên trong hai ngăn nhỏ để điện thoại và thẻ. Đế túi cứng nên đứng được.',
  },
  {
    kind: 'ca-phe',
    category: 'thuc-pham',
    words: [
      ['Cà phê rang xay', 'Cà phê nguyên hạt'],
      ['Robusta đậm vị', 'Arabica thơm nhẹ', 'phối trộn pha phin'],
      ['rang mới mỗi tuần', 'túi có van một chiều giữ mùi thơm lâu'],
    ],
    price: [75, 180],
    options: { name: 'Khối lượng', values: ['250 g', '500 g', '1 kg'] },
    attributes: [
      ['Độ rang', 'Vừa đậm'],
      ['Hạn dùng', '12 tháng kể từ ngày rang'],
    ],
    description: 'Hạt được rang mộc, không tẩm bơ và hương liệu. Pha phin 20 g cà phê với 60 ml nước nóng.',
  },
  {
    kind: 'so-mi',
    category: 'thoi-trang-nam',
    words: [
      ['Áo sơ mi dài tay', 'Áo sơ mi công sở'],
      ['chống nhăn', 'vải oxford đứng dáng', 'vải bamboo thoáng mát'],
      ['dễ ủi, mặc đi làm cả ngày vẫn phẳng', 'dáng ôm vừa'],
    ],
    price: [159, 379],
    colours: ['Xanh dương', 'Trắng', 'Hồng', 'Đen'],
    options: SIZES,
    attributes: [
      ['Chất liệu', 'Cotton pha, ít nhăn'],
      ['Kiểu cổ', 'Cổ đức'],
    ],
    description: 'Vải đứng nhưng không cứng, phơi khô gần như không cần ủi. Đường may hai kim, cúc dự phòng bên trong.',
  },
  {
    kind: 'sac',
    category: 'dien-tu',
    words: [
      ['Pin sạc dự phòng', 'Sạc dự phòng'],
      ['sạc nhanh 22,5 W', 'nhỏ gọn bỏ túi', 'hai cổng ra'],
      ['mang được lên máy bay', 'kèm dây USB-C, màn hình hiện phần trăm pin'],
    ],
    price: [219, 560],
    colours: ['Xanh dương', 'Trắng', 'Đen'],
    options: { name: 'Dung lượng', values: ['10.000 mAh', '20.000 mAh'] },
    attributes: [
      ['Cổng', '1 USB-C, 1 USB-A'],
      ['Bảo hành', '12 tháng'],
    ],
    description: 'Tự ngắt khi đầy và khi quá nóng. Loại 10.000 mAh sạc được khoảng hai lần cho điện thoại thông dụng.',
  },
  {
    kind: 'noi',
    category: 'nha-cua',
    words: [
      ['Nồi chống dính', 'Nồi nấu canh'],
      ['đáy từ dùng mọi loại bếp', 'phủ men gốm', 'có nắp kính'],
      ['tay cầm không nóng', 'dễ rửa, nấu ít dầu mỡ'],
    ],
    price: [189, 520],
    colours: ['Đỏ', 'Be', 'Xanh lá'],
    options: { name: 'Cỡ', values: ['18 cm', '20 cm', '24 cm'] },
    attributes: [
      ['Chất liệu', 'Nhôm đúc phủ men gốm'],
      ['Loại bếp', 'Từ, ga, hồng ngoại'],
    ],
    description:
      'Đáy dày nên nóng đều, nấu cháo và kho không cháy một chỗ. Nên dùng muỗng gỗ hoặc silicon để giữ lớp phủ.',
  },
  {
    kind: 'kem',
    category: 'lam-dep',
    words: [
      ['Kem chống nắng', 'Sữa chống nắng'],
      ['SPF 50+ không nhờn rít', 'cho da dầu và da nhạy cảm', 'nâng tông tự nhiên'],
      ['tuýp 50 ml', 'không cồn, không hương liệu, tuýp 50 ml'],
    ],
    price: [129, 345],
    attributes: [
      ['Dung tích', '50 ml'],
      ['Chỉ số', 'SPF 50+, PA++++'],
    ],
    description: 'Thấm nhanh, không để lại vệt trắng. Thoa trước khi ra nắng 15 phút và thoa lại sau mỗi hai giờ.',
  },
  {
    kind: 'quan-jean',
    category: 'thoi-trang-nu',
    words: [
      ['Quần jean ống rộng', 'Quần jean ống suông'],
      ['lưng cao', 'co giãn nhẹ', 'vải dày không phai'],
      ['che khuyết điểm, đi giày thấp vẫn dài chân', 'lên gấu miễn phí'],
    ],
    price: [229, 489],
    colours: ['Xanh navy', 'Xanh dương', 'Đen'],
    options: { name: 'Size', values: ['26', '27', '28', '29', '30'] },
    attributes: [
      ['Chất liệu', 'Denim cotton 98%'],
      ['Chiều dài', '98 cm'],
    ],
    description: 'Vải denim đã giặt trước nên không co thêm. Ống suông thẳng từ đùi, đi giày thấp vẫn gọn.',
  },
  {
    kind: 'op-lung',
    category: 'dien-tu',
    words: [
      ['Ốp lưng điện thoại', 'Ốp điện thoại silicon'],
      ['chống sốc bốn góc', 'viền mềm bảo vệ camera', 'lót nhung bên trong'],
      ['không ố vàng, không bám vân tay', 'hỗ trợ sạc không dây'],
    ],
    price: [39, 129],
    colours: ['Tím', 'Hồng', 'Đen', 'Xanh lá', 'Vàng'],
    options: { name: 'Cỡ máy', values: ['6,1 inch', '6,7 inch'] },
    attributes: [
      ['Chất liệu', 'Silicon mềm'],
      ['Độ dày', '1,8 mm'],
    ],
    description: 'Bề mặt nhám nhẹ, cầm không trơn. Viền cao hơn màn hình 1 mm nên úp máy xuống bàn không bị xước.',
  },
  {
    kind: 'so-tay',
    category: 'van-phong-pham',
    words: [
      ['Sổ tay bìa cứng', 'Sổ kế hoạch', 'Sổ ghi chép'],
      ['A5 200 trang', 'giấy kem chống lem', 'kẻ chấm, có dây thun'],
      ['mở phẳng 180 độ, viết bút máy không thấm', 'kèm hai dây đánh dấu trang'],
    ],
    price: [45, 139],
    colours: ['Xanh navy', 'Đỏ', 'Be', 'Xanh lá'],
    attributes: [
      ['Khổ giấy', 'A5, 100 g/m²'],
      ['Số trang', '200'],
    ],
    description: 'Giấy màu kem dịu mắt, viết hai mặt không thấm. Bìa cứng bọc vải, có túi giấy ở bìa sau.',
  },
];

const SHOP_FIRST = ['Tiệm', 'Xưởng', 'Nhà', 'Góc'];
const SHOP_LAST = ['Mây Chiều', 'Lá Bàng', 'Hẻm Nhỏ', 'Nắng Sớm', 'Gió Đồng', 'Bến Cũ'];
const PLACES = ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Hải Phòng', 'Đồng Nai', 'Huế', 'Lâm Đồng'];
const AUTHORS = [
  'Ngọc A.',
  'Minh T.',
  'Thu H.',
  'Quốc B.',
  'Lan P.',
  'Hải Đ.',
  'Bích N.',
  'Tuấn K.',
  'My L.',
  'Phúc V.',
];
const REVIEWS: [rating: number, text: string][] = [
  [5, 'Hàng đúng như mô tả, đóng gói kỹ. Mình sẽ mua thêm một cái nữa cho em gái.'],
  [5, 'Giao nhanh hơn dự kiến một ngày. Dùng được hai tuần, đến giờ vẫn rất ổn.'],
  [4, 'Chất lượng tốt so với giá. Màu ở ngoài đậm hơn trong ảnh một chút.'],
  [5, 'Lần thứ ba mua ở shop này, lần nào cũng hài lòng.'],
  [4, 'Shop trả lời tin nhắn nhanh, tư vấn đúng. Hộp hơi móp nhưng hàng bên trong không sao.'],
  [5, 'Mẹ mình rất thích. Nhìn chắc chắn, cầm thấy đáng tiền.'],
  [3, 'Dùng được, nhưng nên đọc kỹ thông số trước khi đặt vì hơi khác với mình nghĩ.'],
  [5, 'Mua để tặng, người nhận khen đẹp. Có kèm thiệp viết tay rất dễ thương.'],
];
const COMMON_TEXT = [
  'Shop kiểm tra từng sản phẩm trước khi gửi và quay lại lúc đóng gói. Đơn đặt trước 15 giờ được gửi trong ngày, trừ Chủ nhật.',
  'Nếu nhận hàng bị lỗi hoặc không đúng loại đã đặt, bạn nhắn cho shop trong 7 ngày để đổi. Vui lòng giữ nguyên tem và hộp.',
];

/** mulberry32: a short generator of numbers from 0 to 1 that starts from a seed. */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROUNDS = 5; // products per template
const DAY = 24 * 60 * 60 * 1000;
const TODAY = Date.UTC(2026, 11, 20, 3);

export function createProducts(): Product[] {
  const random = seeded(35);
  const between = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));
  const pick = <T>(list: readonly T[]): T => list[between(0, list.length - 1)]!;

  const shops = SHOP_LAST.flatMap((last) =>
    SHOP_FIRST.slice(0, 2 + (last.length % 3)).map((first) => ({
      name: `${first} ${last}`,
      place: pick(PLACES),
      rating: between(44, 50) / 10,
      productCount: between(12, 480),
    })),
  );

  const generated = Array.from({ length: templates.length * ROUNDS }, (_, index): Product => {
    const template = templates[index % templates.length]!;
    const round = Math.floor(index / templates.length);
    const [nouns, details, tails] = template.words;
    // Three nouns with three details would repeat after three rounds, so the details move on by one.
    const shift = nouns.length === details.length ? Math.floor(round / nouns.length) : 0;
    const name = [nouns[round % nouns.length], details[(round + shift) % details.length]];
    if (round % 2 === 0) name.push(tails[(round / 2) % tails.length]);

    const all = template.colours ?? [];
    const own =
      all.length > 0 ? [...all.slice(round % all.length), ...all.slice(0, round % all.length)].slice(0, 4) : [];
    const groups: Group[] = [];
    if (own.length > 0) groups.push({ name: 'Màu', values: own });
    if (template.options) groups.push(template.options);

    const base = (Math.floor(between(...template.price) / 10) * 10 + 9) * 1000;
    const step = Math.ceil(base / 60_000) * 5000; // the next size costs a little more
    let variants: Variant[] = [{ values: [], price: base, stock: 0 }];
    for (const { name: group, values } of groups) {
      variants = variants.flatMap((variant) =>
        values.map((value, position) => ({
          values: [...variant.values, value],
          price: variant.price + (group === 'Màu' ? 0 : position * step),
          stock: 0,
        })),
      );
    }
    for (const variant of variants) variant.stock = random() < 0.18 ? 0 : between(1, 160);
    variants[0]!.stock ||= 12;

    const picture = (view: number, ...names: Colour[]) =>
      `/thiet-ke/anh/${template.kind}/${names.map((colour) => colours[colour].slug).join('-va-') || 'mac-dinh'}/${view}`;
    const main = own.slice(0, 1);
    const views = [1, 2, 3, 4, 5].map((view) => (view === 4 ? picture(4, ...own.slice(0, 3)) : picture(view, ...main)));
    views.unshift(...views.splice(round % 3 === 2 ? 4 : round % 3, 1)); // not the same view on every card

    const ratingCount = Math.floor(10 ** (0.5 + random() * 3));
    return {
      id: String(1001 + index),
      name: name.join(' '),
      category: template.category,
      addedAt: new Date(TODAY - between(0, 300 * 24) * (DAY / 24)),
      pictures: views,
      groups,
      colourPictures: Object.fromEntries(own.map((colour) => [colour, picture(1, colour)])),
      variants,
      shop: pick(shops),
      attributes: [
        ...groups.map(({ name: group, values }): [string, string] => [group, values.join(', ')]),
        ...template.attributes,
        ['Xuất xứ', 'Việt Nam'],
      ],
      description: [template.description, ...COMMON_TEXT],
      rating: between(42, 50) / 10,
      ratingCount,
      soldCount: ratingCount * between(2, 6),
      reviews: [0, 1, 2].map((position) => {
        const [rating, text] = REVIEWS[(index + position * 3) % REVIEWS.length]!;
        const variant = pick(variants).values.join(', ');
        const writtenAt = new Date(TODAY - (position * 9 + between(1, 8)) * DAY);
        return { author: AUTHORS[(index * 3 + position) % AUTHORS.length]!, rating, variant, text, writtenAt };
      }),
    };
  });
  return [...generated, ...exampleProducts(generated)];
}

export const products = createProducts();
