// Simple drawings instead of photos: one per kind of product, in every colour, from five sides.
export const colours = {
  Trắng: { slug: 'trang', hex: '#f6f3ef' },
  Đen: { slug: 'den', hex: '#3a363d' },
  Be: { slug: 'be', hex: '#d8c2a0' },
  Nâu: { slug: 'nau', hex: '#8f5f40' },
  Hồng: { slug: 'hong', hex: '#e58fab' },
  Đỏ: { slug: 'do', hex: '#c2413a' },
  Cam: { slug: 'cam', hex: '#dd7a45' },
  Vàng: { slug: 'vang', hex: '#e8b94a' },
  Tím: { slug: 'tim', hex: '#957dbd' },
  'Xanh lá': { slug: 'xanh-la', hex: '#6a9a78' },
  'Xanh dương': { slug: 'xanh-duong', hex: '#5b87c4' },
  'Xanh navy': { slug: 'xanh-navy', hex: '#34466f' },
};

/** Mixes a colour with black (below 0) or white (above 0). */
function tone(hex: string, amount: number): string {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16);
    return Math.round(value + ((amount < 0 ? 0 : 255) - value) * Math.abs(amount));
  });
  return `#${channels.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

type Draw = (colour: string, dark: string, darker: string, light: string) => string;

// On a square of 400, the object stands on y = 335.
const kinds = {
  'ao-thun': (c, d, e, l) => `
    <path fill="${c}" d="M148 78 88 106Q76 112 70 124L46 184Q43 192 51 196L92 214Q99 217 103 210L118 184V322Q118 334 130 334H270Q282 334 282 322V184L297 210Q301 217 308 214L349 196Q357 192 354 184L330 124Q324 112 312 106L252 78Q200 118 148 78Z"/>
    <path fill="${d}" d="M118 184V150Q121 172 118 184ZM282 184V150Q279 172 282 184ZM118 300Q190 322 282 296V322Q282 334 270 334H130Q118 334 118 322Z" opacity=".55"/>
    <path fill="${d}" d="M148 78Q200 118 252 78L240 72Q200 100 160 72Z"/>
    <path fill="${e}" d="M160 72Q200 100 240 72Q200 84 160 72Z"/>
    <path fill="none" stroke="${e}" stroke-width="2" stroke-dasharray="5 4" opacity=".5" d="M124 322H276M53 186 98 205M347 186 302 205"/>
    <path fill="none" stroke="${l}" stroke-width="5" stroke-linecap="round" opacity=".6" d="M140 130Q136 200 142 270"/>`,
  'so-mi': (c, d, e, l) => `
    <path fill="${d}" d="M112 104Q92 112 86 134L58 300Q57 309 66 311L94 315Q102 316 104 308L128 190ZM288 104Q308 112 314 134L342 300Q343 309 334 311L306 315Q298 316 296 308L272 190Z"/>
    <path fill="${c}" d="M150 78 112 104 120 190V322Q120 334 132 334H268Q280 334 280 322V190L288 104 250 78Q200 104 150 78Z"/>
    <path fill="${d}" d="M193 104H207V334H193Z" opacity=".7"/>
    <path fill="${l}" d="M154 66 200 100 172 134 142 84ZM246 66 200 100 228 134 258 84Z"/>
    <path fill="none" stroke="${d}" stroke-width="2" d="M154 66 200 100 172 134 142 84ZM246 66 200 100 228 134 258 84Z"/>
    <path fill="${e}" d="M154 66Q200 80 246 66L200 100Z" opacity=".75"/>
    <path fill="none" stroke="${e}" stroke-width="2.5" opacity=".6" d="M224 162H262V196Q243 208 224 196Z"/>
    <g fill="${e}"><circle cx="200" cy="138" r="4"/><circle cx="200" cy="180" r="4"/><circle cx="200" cy="222" r="4"/><circle cx="200" cy="264" r="4"/><circle cx="200" cy="306" r="4"/></g>
    <path fill="${e}" opacity=".35" d="M61 284 100 291 96 312Q95 316 91 315L66 311Q57 309 58 300ZM339 284 300 291 304 312Q305 316 309 315L334 311Q343 309 342 300Z"/>`,
  vay: (c, d, e, l) => `
    <path fill="none" stroke="${e}" stroke-width="6" d="M166 104 172 56M234 104 228 56"/>
    <path fill="${c}" d="M158 104Q180 92 200 110Q220 92 242 104L246 172Q286 246 314 316Q258 340 200 336Q142 340 86 316Q114 246 154 172Z"/>
    <path fill="${d}" opacity=".6" d="M176 178Q160 260 142 332L118 326Q150 250 166 178ZM224 178Q240 260 258 332L282 326Q250 250 234 178ZM194 178H206L212 336H188Z"/>
    <path fill="${e}" d="M154 162H246L248 180H152Z"/>
    <path fill="${e}" d="M200 171 180 158Q170 171 180 184ZM200 171 220 158Q230 171 220 184Z"/>
    <path fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round" opacity=".7" d="M168 116 170 150M118 300Q136 250 156 206"/>`,
  'quan-jean': (c, d, e, l) => `
    <path fill="${c}" d="M130 62H270L300 326Q301 335 292 335H224Q216 335 215 327L200 170 185 327Q184 335 176 335H108Q99 335 100 326Z"/>
    <path fill="${d}" d="M130 62H270L273 88H127Z"/>
    <path fill="${d}" opacity=".5" d="M200 170 215 327Q216 335 224 335H236L212 150ZM200 170 185 327Q184 335 176 335H164L188 150Z"/>
    <path fill="none" stroke="#e0a75a" stroke-width="2.5" stroke-dasharray="6 4" d="M126 96Q132 126 164 122L172 90M274 96Q268 126 236 122L228 90M200 92V150Q200 162 212 160M101 318H183M217 318H299M139 126 116 312M261 126 284 312"/>
    <path fill="${e}" d="M148 58H156V92H148ZM244 58H252V92H244Z"/>
    <circle cx="200" cy="76" r="6" fill="#d9a24f"/>
    <path fill="none" stroke="${l}" stroke-width="16" stroke-linecap="round" opacity=".35" d="M154 170 144 270M246 170 256 270"/>`,
  giay: (c, d, e, l) => `
    <path fill="${c}" d="M62 286 70 176Q72 160 88 164 112 172 132 152L148 136Q156 128 164 138L212 200Q232 218 268 222 334 230 344 286Z"/>
    <path fill="${d}" d="M62 286 70 176Q72 160 88 164L100 167 112 286ZM268 222Q334 230 344 286H262Q240 256 268 222Z"/>
    <path fill="${e}" opacity=".85" d="M132 152 148 136Q156 128 164 138L176 153 146 178Z"/>
    <path fill="none" stroke="${l}" stroke-width="13" stroke-linecap="round" d="M124 262Q176 262 214 226M124 236Q160 236 190 208"/>
    <path fill="none" stroke="${e}" stroke-width="7" stroke-linecap="round" d="M166 188 190 168M182 206 206 188M200 222 222 206"/>
    <path fill="#fff" d="M54 284H346Q354 284 354 294V306Q354 330 330 330H76Q50 330 50 304V288Q50 284 54 284Z"/>
    <path fill="#d9d4d8" d="M50 308H354Q352 330 330 330H76Q52 330 50 308Z"/>
    <path fill="none" stroke="${c}" stroke-width="4" d="M52 296H352"/>`,
  tui: (c, d, e, l) => `
    <path fill="none" stroke="${e}" stroke-width="13" d="M142 178V132Q142 72 200 72T258 132V178"/>
    <path fill="${c}" d="M88 166H312Q320 166 321 174L336 320Q337 335 322 335H78Q63 335 64 320L79 174Q80 166 88 166Z"/>
    <path fill="${d}" d="M88 166H312Q320 166 321 174L326 222Q264 262 200 262T74 222L79 174Q80 166 88 166Z"/>
    <path fill="none" stroke="${l}" stroke-width="2.5" stroke-dasharray="7 5" opacity=".7" d="M84 218Q142 250 200 250T316 218M76 322H324"/>
    <rect x="180" y="240" width="40" height="34" rx="7" fill="#dcb25c"/><circle cx="200" cy="257" r="6" fill="#8d6a28"/>
    <g fill="#dcb25c"><circle cx="142" cy="184" r="9"/><circle cx="258" cy="184" r="9"/></g>`,
  'tai-nghe': (c, d, e, l) => `
    <path fill="none" stroke="${d}" stroke-width="26" stroke-linecap="round" d="M96 226V196Q96 72 200 72T304 196V226"/>
    <path fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round" d="M96 222V196Q96 72 200 72T304 196V222"/>
    <path fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round" opacity=".7" d="M128 122Q154 84 200 82"/>
    <rect x="98" y="206" width="38" height="122" rx="19" fill="${e}"/><rect x="264" y="206" width="38" height="122" rx="19" fill="${e}"/>
    <rect x="60" y="200" width="56" height="134" rx="28" fill="${c}"/><rect x="284" y="200" width="56" height="134" rx="28" fill="${c}"/>
    <rect x="60" y="200" width="22" height="134" rx="11" fill="${d}"/><rect x="318" y="200" width="22" height="134" rx="11" fill="${d}"/>
    <circle cx="98" cy="312" r="4" fill="#7fd6a0"/>`,
  sac: (c, d, e, l) => `
    <path fill="none" stroke="${e}" stroke-width="9" stroke-linecap="round" d="M222 66V48Q222 26 250 26H286Q318 26 318 62V150"/>
    <rect x="306" y="148" width="24" height="40" rx="5" fill="${e}"/><rect x="311" y="186" width="14" height="14" rx="2" fill="#c9c4cc"/>
    <rect x="112" y="64" width="164" height="271" rx="28" fill="${d}"/><rect x="106" y="64" width="160" height="271" rx="28" fill="${c}"/>
    <rect x="128" y="88" width="116" height="60" rx="12" fill="#26222b"/>
    <path fill="none" stroke="#8fe3b0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M150 106V130M164 106H178V118H164V130H178M194 130 210 106"/>
    <circle cx="196" cy="109" r="4" fill="#8fe3b0"/><circle cx="210" cy="128" r="4" fill="#8fe3b0"/>
    <path fill="${l}" opacity=".85" d="M196 186 158 250H184L174 300 216 232H190Z"/>`,
  'op-lung': (c, d, e, l) => `
    <rect x="118" y="44" width="172" height="291" rx="34" fill="${d}"/><rect x="112" y="44" width="170" height="291" rx="34" fill="${c}"/>
    <rect x="122" y="54" width="150" height="271" rx="26" fill="none" stroke="${l}" stroke-width="3" opacity=".6"/>
    <rect x="132" y="64" width="78" height="82" rx="22" fill="${e}"/>
    <g fill="#1f1b24"><circle cx="154" cy="87" r="15"/><circle cx="154" cy="123" r="15"/><circle cx="188" cy="105" r="15"/></g>
    <g fill="#6f7fa6"><circle cx="150" cy="83" r="4"/><circle cx="150" cy="119" r="4"/><circle cx="184" cy="101" r="4"/></g>
    <g fill="${l}"><circle cx="197" cy="206" r="15"/><circle cx="222" cy="224" r="15"/><circle cx="212" cy="253" r="15"/><circle cx="182" cy="253" r="15"/><circle cx="172" cy="224" r="15"/></g>
    <circle cx="197" cy="232" r="12" fill="#e8b94a"/>`,
  den: (c, d, e, l) => `
    <path fill="#fff3c4" opacity=".75" d="M142 176 60 335H300L262 176Z"/>
    <path fill="none" stroke="${e}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" d="M272 322 312 214 214 106"/>
    <circle cx="312" cy="214" r="12" fill="${d}"/>
    <path fill="${c}" d="M176 82H226Q236 82 240 92L272 170Q276 182 264 182H138Q126 182 130 170L162 92Q166 82 176 82Z"/>
    <path fill="${d}" d="M226 82Q236 82 240 92L272 170Q276 182 264 182H232L212 82Z"/>
    <path fill="none" stroke="${l}" stroke-width="6" stroke-linecap="round" opacity=".7" d="M176 100 152 162"/>
    <ellipse cx="201" cy="182" rx="50" ry="9" fill="#ffe58a"/>
    <path fill="${d}" d="M212 322Q212 308 228 308H312Q328 308 328 322V328Q328 335 320 335H220Q212 335 212 328Z"/>`,
  binh: (c, d, e, l) => `
    <path fill="none" stroke="${e}" stroke-width="11" d="M168 66Q168 34 200 34T232 66"/>
    <rect x="152" y="58" width="96" height="48" rx="12" fill="${e}"/>
    <path fill="none" stroke="${d}" stroke-width="3" d="M170 66V98M185 66V98M200 66V98M215 66V98M230 66V98"/>
    <path fill="#c9c6cc" d="M160 106H240V120H160Z"/>
    <path fill="${c}" d="M160 118H240Q268 128 268 160V311Q268 335 244 335H156Q132 335 132 311V160Q132 128 160 118Z"/>
    <path fill="${d}" d="M240 118Q268 128 268 160V311Q268 335 244 335H226Q246 330 246 306V160Q246 132 226 118Z"/>
    <path fill="none" stroke="${l}" stroke-width="10" stroke-linecap="round" opacity=".75" d="M154 164V262"/>
    <path fill="none" stroke="${l}" stroke-width="5" stroke-linecap="round" d="M198 268V214M198 236Q172 234 172 208 198 210 198 236M198 250Q224 246 224 220 198 222 198 250"/>`,
  noi: (c, d, e, l) => `
    <path fill="none" stroke="${e}" stroke-width="16" stroke-linecap="round" d="M84 220H52V246H84M316 220H348V246H316"/>
    <path fill="#dfe8ec" d="M84 186Q100 118 200 118T316 186Z"/><path fill="#fff" opacity=".7" d="M112 172Q134 136 190 132L186 140Q144 146 124 172Z"/>
    <path fill="none" stroke="${e}" stroke-width="6" d="M82 187H318"/>
    <rect x="182" y="88" width="36" height="26" rx="10" fill="${e}"/>
    <path fill="${c}" d="M80 190H320V284Q320 335 270 335H130Q80 335 80 284Z"/>
    <path fill="${d}" d="M320 190V284Q320 335 270 335H236Q290 330 290 276V190Z"/>
    <path fill="${e}" opacity=".35" d="M80 190H320V204H80Z"/>
    <path fill="none" stroke="${l}" stroke-width="9" stroke-linecap="round" opacity=".7" d="M106 226V276"/>`,
  son: (c, d, _e, l) => `
    <path fill="${c}" d="M112 182V112Q112 92 168 66Q178 62 178 76V182Z"/>
    <path fill="${d}" d="M158 182V72L168 66Q178 62 178 76V182Z"/>
    <path fill="none" stroke="${l}" stroke-width="7" stroke-linecap="round" opacity=".7" d="M126 126V164"/>
    <path fill="#dcb25c" d="M106 178H184V226H106Z"/><path fill="#f3d693" d="M114 178H126V226H114Z"/>
    <rect x="96" y="222" width="98" height="113" rx="8" fill="#2f2a33"/><rect x="108" y="232" width="10" height="92" rx="5" fill="#5a525f"/>
    <rect x="222" y="196" width="88" height="139" rx="10" fill="#2f2a33"/><rect x="234" y="208" width="10" height="116" rx="5" fill="#5a525f"/>
    <rect x="222" y="212" width="88" height="10" fill="#dcb25c"/><circle cx="272" cy="276" r="16" fill="${c}"/>`,
  kem: (c, d, e, l) => `
    <path fill="${c}" d="M122 60H278L262 276H138Z"/><path fill="${d}" d="M278 60 262 276H226L236 60Z" opacity=".6"/>
    <path fill="${d}" d="M116 46H284V70H116Z"/>
    <path fill="none" stroke="${e}" stroke-width="2" opacity=".5" d="M130 48V68M146 48V68M162 48V68M178 48V68M194 48V68M210 48V68M226 48V68M242 48V68M258 48V68M272 48V68"/>
    <circle cx="200" cy="150" r="27" fill="#f1a83b"/>
    <path stroke="#f1a83b" stroke-width="7" stroke-linecap="round" d="M200 106V96M200 204V194M156 150H146M254 150H244M169 119 162 112M238 188 231 181M169 181 162 188M238 112 231 119"/>
    <path fill="none" stroke="${e}" stroke-width="7" stroke-linecap="round" opacity=".55" d="M166 226H234M180 244H220"/>
    <path fill="#f1a83b" d="M140 276H260V318Q260 335 243 335H157Q140 335 140 318Z"/><path fill="#d98d22" d="M226 276H260V318Q260 335 243 335H220Z"/>
    <path fill="none" stroke="${l}" stroke-width="8" stroke-linecap="round" d="M144 92 154 238"/>`,
  'so-tay': (c, d, e, l) => `
    <path fill="#efe7d6" d="M122 64H308V335H122Z"/><path fill="none" stroke="#cfc3aa" stroke-width="2" d="M300 70V330M304 70V330"/>
    <path fill="${c}" d="M106 56H284Q296 56 296 68V323Q296 335 284 335H106Q94 335 94 323V68Q94 56 106 56Z"/>
    <path fill="${d}" d="M106 56H128V335H106Q94 335 94 323V68Q94 56 106 56Z"/>
    <path fill="${l}" d="M156 108H250V166H156Z"/><path fill="none" stroke="${e}" stroke-width="5" stroke-linecap="round" opacity=".6" d="M172 128H234M172 146H214"/>
    <path fill="${e}" d="M268 56H278V335H268Z"/>
    <path fill="#dcb25c" d="M196 335H208V366L202 358 196 366Z"/>`,
  'ca-phe': (c, d, e, l) => `
    <path fill="${c}" d="M112 72H288L302 322Q302 335 290 335H110Q98 335 98 322Z"/>
    <path fill="${d}" d="M112 72H140L130 335H110Q98 335 98 322ZM288 72H260L270 335H290Q302 335 302 322Z"/>
    <path fill="${e}" d="M108 50H292V84H108Z"/><path fill="none" stroke="${l}" stroke-width="2" stroke-dasharray="6 4" d="M112 76H288"/>
    <circle cx="200" cy="112" r="8" fill="${e}"/>
    <ellipse cx="200" cy="212" rx="60" ry="66" fill="#f6ecdc"/>
    <g fill="#6b4327"><ellipse cx="184" cy="208" rx="17" ry="26" transform="rotate(-24 184 208)"/><ellipse cx="219" cy="218" rx="17" ry="26" transform="rotate(20 219 218)"/></g>
    <path fill="none" stroke="#f6ecdc" stroke-width="4" stroke-linecap="round" d="M176 188Q192 206 190 228M226 196Q210 216 214 240"/>
    <path fill="none" stroke="#f6ecdc" stroke-width="6" stroke-linecap="round" d="M160 300H240"/>`,
  'binh-gom': (c, d, e, l) => `
    <path fill="${c}" d="M168 58H232Q240 58 237 68Q226 96 234 116Q304 148 304 222Q304 292 248 335H152Q96 292 96 222Q96 148 166 116Q174 96 163 68Q160 58 168 58Z"/>
    <path fill="${d}" d="M232 58Q240 58 237 68Q226 96 234 116Q304 148 304 222Q304 292 248 335H212Q270 292 270 222Q270 150 206 116Q200 96 210 68L212 58Z"/>
    <ellipse cx="200" cy="61" rx="36" ry="7" fill="${e}"/>
    <path fill="none" stroke="#f6f3ef" stroke-width="5" d="M166 120Q200 132 234 120M103 184Q200 214 297 184M108 270Q200 300 292 270"/>
    <path fill="#f6f3ef" d="M200 208Q222 232 200 264Q178 232 200 208ZM170 216Q194 230 194 264Q164 252 170 216ZM230 216Q206 230 206 264Q236 252 230 216ZM142 232Q172 236 184 264Q150 266 142 232ZM258 232Q228 236 216 264Q250 266 258 232Z"/>
    <path fill="none" stroke="${l}" stroke-width="9" stroke-linecap="round" opacity=".7" d="M126 176Q112 204 118 246"/>`,
} satisfies Record<string, Draw>;

export type Kind = keyof typeof kinds;

// Products without a choice of colour.
const OWN_COLOUR: Partial<Record<Kind, string>> = {
  'ca-phe': '#a9744f',
  kem: '#f7efe3',
  'binh-gom': '#4f78b0',
};
const BACKGROUNDS = ['#f8e6ec', '#e4edf8', '#e8f3ea', '#fbf0da', '#eee8f7', '#e2f1f1', '#f3ebe4'];

/** The picture for an address, or `undefined` when there is none. `slugs` holds one or more colours, joined by `-va-`. */
export function drawing(kind: string, slugs: string, view: string): string | undefined {
  if (!Object.hasOwn(kinds, kind) || !/^[1-5]$/.test(view)) return undefined;
  const list = Object.values(colours);
  const chosen = slugs === 'mac-dinh' ? [OWN_COLOUR[kind as Kind] ?? '#d8c2a0'] : [];
  if (chosen.length === 0) {
    for (const slug of slugs.split('-va-').slice(0, 3)) {
      const colour = list.find((entry) => entry.slug === slug);
      if (!colour) return undefined;
      chosen.push(colour.hex);
    }
  }

  const draw: Draw = kinds[kind as Kind];
  const item = (hex: string, transform = '') => {
    // Something very light needs a stronger shade, or its folds disappear.
    const shade = hex > '#f0' ? 0.1 : 0.17;
    return `<g transform="${transform}">${draw(hex, tone(hex, -shade), tone(hex, -shade * 2.6), tone(hex, 0.45))}</g>`;
  };
  const [first] = chosen as [string];
  const place = Object.keys(kinds).indexOf(kind) + list.findIndex(({ hex }) => hex === first) + 1;
  const paper = BACKGROUNDS[place % BACKGROUNDS.length]!;
  const shadow = (x: number, y: number, width: number) =>
    `<ellipse cx="${x}" cy="${y}" rx="${width}" ry="${width / 10}" fill="${tone(paper, -0.45)}" opacity=".28"/>`;

  const views: Record<string, string> = {
    1: shadow(200, 341, 130) + item(first, 'translate(20 24) scale(.9)'),
    2:
      `<circle cx="200" cy="200" r="158" fill="${tone(paper, first > '#f0' ? -0.09 : 0.6)}"/>` +
      item(first, 'rotate(-9 200 200) translate(32 34) scale(.84)'),
    3: item(first, 'translate(-150 -70) scale(1.75)'),
    4: (chosen.length === 1 ? [first, first] : chosen)
      .map((hex, index, { length }) => {
        const x = length === 2 ? 14 + index * 160 : [4, 200, 98][index]!;
        const y = length === 2 ? 98 : [58, 58, 152][index]!;
        const scale = length === 2 ? 0.53 : 0.51;
        return shadow(x + 200 * scale, y + 337 * scale, 62) + item(hex, `translate(${x} ${y}) scale(${scale})`);
      })
      .join(''),
    5:
      `<path fill="${tone(paper, -0.08)}" d="M0 286H400V400H0Z"/><circle cx="318" cy="92" r="46" fill="${tone(paper, 0.55)}"/>` +
      shadow(200, 331, 126) +
      item(first, 'translate(28 42) scale(.86)'),
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800"><path fill="${paper}" d="M0 0H400V400H0Z"/>${views[view]}</svg>`;
}
