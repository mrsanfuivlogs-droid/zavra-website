import type {
  CategoryGroup,
  HeroSlide,
  HomeSection,
  Product,
  WholesaleCategory,
  WholesaleProduct,
} from '../types/zavra';
import { withBase } from '../utils/zavraLogic';

export const BIZ = {
  wa: '917980205271',
  phones: ['+91 79802 05271', '+91 76020 74049'],
  email: 'supportzavra@gmail.com',
  site: 'https://www.zavra.in',
  domainDisplay: 'www.zavra.in',
  fb: '',
  ig: '',
};

export const BRAND_IMAGES = {
  logoMobile: withBase('/assets/zavra/brand_zlogo1.png'),
  logoDesktop: withBase('/assets/zavra/brand_zlogoD.jpg'),
  heroCouture: withBase('/src/assets/images/hero_zavra_couture_1796303812930.jpg'),
  heroEvening: withBase('/src/assets/images/hero_zavra_evening_1796303813087.jpg'),
  ladiesKurtiEditorial: withBase('/src/assets/images/editorial_ladies_kurti_1796303816387.jpg'),
  mensAtelierEditorial: withBase('/src/assets/images/editorial_mens_atelier_1796303821624.jpg'),
  menShirtsEditorial: withBase('/src/assets/images/men_shirts_editorial_1796308247720.jpg'),
  menTshirtsEditorial: withBase('/src/assets/images/men_tshirts_editorial_1796308247773.jpg'),
  menKurtaPunjabi: withBase('/src/assets/images/men_kurta_punjabi_1796308248449.jpg'),
  womenBlouseEditorial: withBase('/src/assets/images/women_blouse_editorial_1796308249376.jpg'),
  babyKidsEdit: withBase('/src/assets/images/baby_kids_newborn_edit_1796308249497.jpg'),
  kitchenEquipmentModern: withBase('/src/assets/images/kitchen_equipment_modern_1796308249748.jpg'),
  womenNightwearEditorial: withBase('/src/assets/images/women_nightwear_editorial_1796308445414.jpg'),
  womenLeggingsEditorial: withBase('/src/assets/images/women_leggings_editorial_1796308444773.jpg'),
  womenWesternEditorial: withBase('/src/assets/images/women_western_editorial_1796308446477.jpg'),
  babyKidsFestive: withBase('/src/assets/images/baby_kids_festive_editorial_1796308703401.jpg'),
  babyToysNursery: withBase('/src/assets/images/baby_toys_nursery_edit_1796308703400.jpg'),
  kitchenCookwareTools: withBase('/src/assets/images/kitchen_cookware_tools_edit_1796308702726.jpg'),
  kitchenStorageAppliances: withBase('/src/assets/images/kitchen_storage_appliances_edit_1796308703392.jpg'),
  menPantsEditorial: withBase('/src/assets/images/men_pants_trousers_editorial_1796308704858.jpg'),
  menWatchesEditorial: withBase('/src/assets/images/men_watches_luxury_editorial_1796308703991.jpg'),
  menPunjabiHeroBanner: withBase('/src/assets/images/men_punjabi_hero_banner_1796309680799.jpg'),
  babyGirlDressSolo: withBase('/src/assets/images/baby_girl_dress_solo_1796309681675.jpg'),
  babyBoyKurtaSolo: withBase('/src/assets/images/baby_boy_kurta_solo_1796309681062.jpg'),
  babyToysPlushSolo: withBase('/src/assets/images/baby_toys_plush_solo_1796309681188.jpg'),
  kitchenToolsKnivesSolo: withBase('/src/assets/images/kitchen_tools_knives_solo_1796309682960.jpg'),
  kitchenAppliancesFryer: withBase('/src/assets/images/kitchen_appliances_fryer_1796309682894.jpg'),
  kitchenStorageJarsSolo: withBase('/src/assets/images/kitchen_storage_jars_solo_1796309713289.jpg'),
  kitchenDecorVasesSolo: withBase('/src/assets/images/kitchen_decor_vases_solo_1796309713424.jpg'),
  kitchenBeddingLuxurySolo: withBase('/src/assets/images/kitchen_bedding_luxury_solo_1796309714496.jpg'),
  menKurtaEmerald: withBase('/src/assets/images/men_kurta_emerald_solo_1796309714405.jpg'),
  menJacketsEditorial: withBase('/src/assets/images/men_jackets_editorial_solo_1796309715142.jpg'),
  womenNightwearEmerald: withBase('/src/assets/images/women_nightwear_emerald_solo_1796309715253.jpg'),
  kitchenViralSlicer: withBase('/src/assets/images/kitchen_viral_gadgets_slicer_1796309975106.jpg'),
  kitchenViralRackBlender: withBase('/src/assets/images/kitchen_viral_rack_blender_1796309974733.jpg'),
  westernCoutureEmerald: withBase('/src/assets/images/western_couture_emerald_runway_1796310501890.jpg'),
  westernCoutureChampagne: withBase('/src/assets/images/western_couture_champagne_gala_1796310502664.jpg'),
  menShoesLoafersSolo: withBase('/src/assets/images/men_shoes_loafers_solo_1796325647897.jpg'),
  menAccessoriesWalletBelt: withBase('/src/assets/images/men_accessories_wallet_belt_1796325648119.jpg'),
  kidsDenimPantsSolo: withBase('/src/assets/images/kids_denim_pants_solo_1796325648035.jpg'),
  kidsShoesGlassesSolo: withBase('/src/assets/images/kids_shoes_glasses_solo_1796325649167.jpg'),
  wholesaleStayConnected: withBase('/src/assets/images/wholesale_stay_connected_1796373391308.jpg'),
};

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'women-saree',
    title: "Women's Royal Saree Edit",
    sub: '01 / 10 · WOMEN’S COUTURE · BANARASI SILK & ZARI WEAVES',
    cta: 'Buy Now · Sarees',
    link: '#t-saree-collection',
    img: BRAND_IMAGES.heroCouture,
  },
  {
    id: 'men-punjabi',
    title: "Men's Punjabi & Kurta",
    sub: '02 / 10 · MEN’S HERITAGE · ROYAL PANJABIS & TAILORED KURTAS',
    cta: "Buy Now · Men's Punjabi",
    link: '#s-men-punjabi',
    img: BRAND_IMAGES.menPunjabiHeroBanner,
  },
  {
    id: 'western-couture',
    title: 'Western Couture (₹2L–₹5L)',
    sub: '03 / 10 · HAUTE COUTURE · RUNWAY EVENING DRESSES',
    cta: 'Buy Now · 2L–5L Dresses',
    link: '#s-women-couture-dresses-2l-5l',
    img: BRAND_IMAGES.westernCoutureEmerald,
  },
  {
    id: 'ladies-kurti',
    title: 'Ladies Chikankari Kurtis',
    sub: '04 / 10 · LADIES CATALOGUE · HAND-EMBROIDERED KURTIS',
    cta: 'Buy Now · Kurti Edit',
    link: '#t-kurti-collection',
    img: BRAND_IMAGES.ladiesKurtiEditorial,
  },
  {
    id: 'bridal-lehenga',
    title: 'Bridal Mirror Lehengas',
    sub: '05 / 10 · WEDDING TROUSSEAU · HANDCRAFTED LEHENGAS',
    cta: 'Buy Now · Lehengas',
    link: '#t-lehenga-collection',
    img: withBase('/assets/zavra/look_3_lehengas.jpg'),
  },
  {
    id: 'evening-gowns',
    title: 'Reception & Gala Gowns',
    sub: '06 / 10 · ATELIER EVENING · ZARI EMBROIDERED GOWNS',
    cta: 'Buy Now · Evening Gowns',
    link: '#s-women-gowns',
    img: BRAND_IMAGES.heroEvening,
  },
  {
    id: 'ladies-nightwear',
    title: 'Ladies Nightwear & Blouses',
    sub: '07 / 10 · SILK LOUNGE · SATIN NIGHT SUITS & BLOUSES',
    cta: 'Buy Now · Nightwear',
    link: '#s-women-nightwear',
    img: BRAND_IMAGES.womenNightwearEditorial,
  },
  {
    id: 'men-shirts',
    title: "Men's Shirts & Watches",
    sub: '08 / 10 · SMART TAILORING · LINEN SHIRTS & CHRONOGRAPHS',
    cta: "Buy Now · Men's Wear",
    link: '#s-men-shirts',
    img: BRAND_IMAGES.menShirtsEditorial,
  },
  {
    id: 'baby-kids',
    title: 'Baby & Kids Wear',
    sub: '09 / 10 · LITTLE WARDROBE · FESTIVE FROCKS, KURTAS & TOYS',
    cta: 'Buy Now · Baby & Kids',
    link: '#c-kids',
    img: BRAND_IMAGES.babyGirlDressSolo,
  },
  {
    id: 'viral-kitchen',
    title: 'Viral Kitchen Gadgets & Home',
    sub: '10 / 10 · HOME & KITCHEN · TRENDING SMART GADGETS',
    cta: 'Buy Now · Kitchen Gadgets',
    link: '#s-kitchen-viral-gadgets',
    img: BRAND_IMAGES.kitchenViralSlicer,
  },
];

export const INITIAL_CATEGORIES: CategoryGroup[] = [
  {
    id: 'women',
    n: 'Women',
    subs: [
      'Sarees',
      'Kurtis',
      'Lehengas',
      'Salwar Suits',
      'Anarkalis',
      'Kurta Sets',
      'Gowns',
      'Western Dresses',
      'Couture Dresses (2L-5L)',
      'Tops',
      'Jeans',
      'Leggings',
      'Blouses',
      'Dupattas',
      'Dupatta Sets',
      'Nightwear',
      'Dress Material',
      'Chikankari',
      'Long Kurti',
      'Naira Cut',
      'Alia Cut',
      'Short Kurti',
      'Sleeveless',
      'Sharara Sets',
      'Pant Sets',
      'Palazzo Sets',
      'Designer Suits',
      'Pakistani',
      'Mirror Work',
      'Patiala',
      'Bridal Wear',
      'Party Wear',
      'Daily Wear',
      'Handbags',
      'Jewellery',
      'Footwear',
      'Makeup & Beauty',
      'Innerwear',
      'Accessories',
    ],
  },
  {
    id: 'men',
    n: 'Men',
    subs: [
      'Shirts',
      'T-Shirts',
      'Kurtas',
      'Punjabi',
      'Pants',
      'Jeans',
      'Trousers',
      'Watches',
      'Ethnic Wear',
      'Shoes',
      'Wallets',
      'Jackets',
      'Innerwear',
      'Accessories',
    ],
  },
  {
    id: 'kids',
    n: 'Toys',
    subs: [
      'Toys',
      'Educational Toys',
      'Cars & Vehicles',
      'Outdoor Games',
      'Board Games',
      'Boys Fashion',
      'Girls Fashion',
      'Baby Wear',
      'Baby Accessories',
    ],
  },
  {
    id: 'kitchen',
    n: 'Kitchen Equipment Decoration',
    subs: [
      'Viral Gadgets',
      'Cookware',
      'Kitchen Tools',
      'Kitchen Storage',
      'Home Appliances',
      'Home Decor',
      'Bedsheets',
      'Furniture',
      'Cleaning Products',
    ],
  },
  {
    id: 'wholesale',
    n: 'Wholesale and Bulk Orders',
    subs: [
      'Saree Bulk Lots',
      'Kurti Sets Bulk',
      'Lehenga & Bridal Lots',
      'Men Shirts & Kurta Lots',
      'Toys & Baby Bulk Packs',
      'Kitchen Equipment Bulk',
      'Home Decor Bulk Lots',
    ],
  },
];

export const IM_MAP: Record<string, [string, string]> = Object.fromEntries(
  Object.entries({
    'women|Sarees': ['/assets/zavra/look_1_sarees.jpg', '#faf8f4'],
    'women|Kurtis': [BRAND_IMAGES.ladiesKurtiEditorial, '#faf8f4'],
    'women|Lehengas': ['/assets/zavra/look_3_lehengas.jpg', '#faf8f4'],
    'women|Salwar Suits': ['/assets/zavra/look_5_salwar_suits.jpg', '#faf8f4'],
    'women|Anarkalis': ['/assets/zavra/hs_18_anarkalis.jpg', '#faf8f4'],
    'women|Kurta Sets': ['/assets/zavra/look_5_salwar_suits.jpg', '#faf8f4'],
    'women|Gowns': ['/assets/zavra/look_8_gowns.jpg', '#faf8f4'],
    'women|Western Dresses': [BRAND_IMAGES.womenWesternEditorial, '#faf8f4'],
    'women|Couture Dresses (2L-5L)': [BRAND_IMAGES.westernCoutureChampagne, '#faf8f4'],
    'women|Tops': ['/assets/zavra/look_9_tops.jpg', '#faf8f4'],
    'women|Jeans': ['/assets/zavra/look_14_western_dresses.jpg', '#faf8f4'],
    'women|Leggings': [BRAND_IMAGES.womenLeggingsEditorial, '#faf8f4'],
    'women|Blouses': [BRAND_IMAGES.womenBlouseEditorial, '#faf8f4'],
    'women|Dupattas': ['/assets/zavra/look_4_salwar_suits.jpg', '#faf8f4'],
    'women|Dupatta Sets': ['/assets/zavra/look_4_salwar_suits.jpg', '#faf8f4'],
    'women|Nightwear': [BRAND_IMAGES.womenNightwearEditorial, '#faf8f4'],
    'women|Dress Material': ['/assets/zavra/ws_kurti.jpg', '#faf8f4'],
    'women|Chikankari': [BRAND_IMAGES.ladiesKurtiEditorial, '#faf8f4'],
    'women|Long Kurti': ['/assets/zavra/look_2_kurtis.jpg', '#faf8f4'],
    'women|Naira Cut': ['/assets/zavra/look_6_kurtis.jpg', '#faf8f4'],
    'women|Alia Cut': ['/assets/zavra/hs_17_new_arrivals.jpg', '#faf8f4'],
    'women|Short Kurti': ['/assets/zavra/ws_kurti.jpg', '#faf8f4'],
    'women|Sleeveless': ['/assets/zavra/look_10_tops.jpg', '#faf8f4'],
    'women|Sharara Sets': ['/assets/zavra/look_4_salwar_suits.jpg', '#faf8f4'],
    'women|Pant Sets': ['/assets/zavra/look_5_salwar_suits.jpg', '#faf8f4'],
    'women|Palazzo Sets': ['/assets/zavra/look_0_kurtis.jpg', '#faf8f4'],
    'women|Designer Suits': ['/assets/zavra/demo_gown_2.jpg', '#faf8f4'],
    'women|Pakistani': ['/assets/zavra/look_4_salwar_suits.jpg', '#faf8f4'],
    'women|Mirror Work': ['/assets/zavra/look_3_lehengas.jpg', '#faf8f4'],
    'women|Patiala': ['/assets/zavra/look_5_salwar_suits.jpg', '#faf8f4'],
    'women|Bridal Wear': ['/assets/zavra/hs_20_wedding_store.jpg', '#faf8f4'],
    'women|Party Wear': ['/assets/zavra/hs_22_party_wear.jpg', '#faf8f4'],
    'women|Daily Wear': ['/assets/zavra/look_2_kurtis.jpg', '#faf8f4'],
    'women|Handbags': ['/assets/zavra/look_16_western_dresses.jpg', '#faf8f4'],
    'women|Jewellery': [BRAND_IMAGES.womenBlouseEditorial, '#faf8f4'],
    'women|Footwear': ['/assets/zavra/look_17_western_dresses.jpg', '#faf8f4'],
    'women|Makeup & Beauty': ['/assets/zavra/look_13_western_dresses.jpg', '#faf8f4'],
    'women|Innerwear': [BRAND_IMAGES.womenNightwearEmerald, '#faf8f4'],
    'women|Accessories': ['/assets/zavra/look_12_western_dresses.jpg', '#faf8f4'],
    'men|T-Shirts': [BRAND_IMAGES.menTshirtsEditorial, '#eff6ff'],
    'men|Shirts': [BRAND_IMAGES.menShirtsEditorial, '#eff6ff'],
    'men|Kurtas': [BRAND_IMAGES.menKurtaEmerald, '#fffbeb'],
    'men|Punjabi': [BRAND_IMAGES.menKurtaPunjabi, '#fffbeb'],
    'men|Pants': [BRAND_IMAGES.menPantsEditorial, '#eff6ff'],
    'men|Jeans': [BRAND_IMAGES.menPantsEditorial, '#eff6ff'],
    'men|Trousers': [BRAND_IMAGES.menPantsEditorial, '#eff6ff'],
    'men|Ethnic Wear': [BRAND_IMAGES.mensAtelierEditorial, '#fffbeb'],
    'men|Shoes': [BRAND_IMAGES.menShoesLoafersSolo, '#f7f5f0'],
    'men|Watches': [BRAND_IMAGES.menWatchesEditorial, '#f1f5f9'],
    'men|Wallets': [BRAND_IMAGES.menAccessoriesWalletBelt, '#f7f5f0'],
    'men|Innerwear': [BRAND_IMAGES.menTshirtsEditorial, '#f7f5f0'],
    'men|Jackets': [BRAND_IMAGES.menJacketsEditorial, '#f7f5f0'],
    'men|Accessories': [BRAND_IMAGES.menAccessoriesWalletBelt, '#f7f5f0'],
    'kids|Boys Fashion': [BRAND_IMAGES.babyBoyKurtaSolo, '#f7f5f0'],
    'kids|Girls Fashion': [BRAND_IMAGES.babyGirlDressSolo, '#fdf2f8'],
    'kids|Baby Wear': [BRAND_IMAGES.babyKidsEdit, '#eff6ff'],
    'kids|Toys': [BRAND_IMAGES.babyToysPlushSolo, '#fefce8'],
    'kids|Educational Toys': [BRAND_IMAGES.babyToysNursery, '#fefce8'],
    'kids|Cars & Vehicles': [BRAND_IMAGES.babyToysPlushSolo, '#fefce8'],
    'kids|Outdoor Games': [BRAND_IMAGES.babyKidsFestive, '#f0fdf4'],
    'kids|Board Games': [BRAND_IMAGES.babyToysPlushSolo, '#f0fdf4'],
    'kids|Baby Accessories': [BRAND_IMAGES.babyToysNursery, '#eff6ff'],
    'kitchen|Viral Gadgets': [BRAND_IMAGES.kitchenViralSlicer, '#fff1f2'],
    'kitchen|Cookware': [BRAND_IMAGES.kitchenCookwareTools, '#fff7ed'],
    'kitchen|Kitchen Tools': [BRAND_IMAGES.kitchenToolsKnivesSolo, '#fff7ed'],
    'kitchen|Kitchen Storage': [BRAND_IMAGES.kitchenStorageJarsSolo, '#fff7ed'],
    'kitchen|Home Decor': [BRAND_IMAGES.kitchenDecorVasesSolo, '#f0fdf4'],
    'kitchen|Bedsheets': [BRAND_IMAGES.kitchenBeddingLuxurySolo, '#fdf2f8'],
    'kitchen|Furniture': [BRAND_IMAGES.kitchenEquipmentModern, '#fefce8'],
    'kitchen|Cleaning Products': [BRAND_IMAGES.kitchenStorageAppliances, '#f0f9ff'],
    'kitchen|Home Appliances': [BRAND_IMAGES.kitchenAppliancesFryer, '#fff7ed'],
  } as Record<string, [string, string]>).map(([k, [img, bg]]) => [k, [withBase(img), bg]]),
);

export const DRESSPICS: [string, string][] = ([
  ['/assets/zavra/look_0_kurtis.jpg', 'Kurtis'],
  ['/assets/zavra/look_1_sarees.jpg', 'Sarees'],
  ['/assets/zavra/look_2_kurtis.jpg', 'Kurtis'],
  ['/assets/zavra/look_3_lehengas.jpg', 'Lehengas'],
  ['/assets/zavra/look_4_salwar_suits.jpg', 'Salwar Suits'],
  ['/assets/zavra/look_5_salwar_suits.jpg', 'Salwar Suits'],
  ['/assets/zavra/look_6_kurtis.jpg', 'Kurtis'],
  ['/assets/zavra/look_7_western_dresses.jpg', 'Western Dresses'],
  ['/assets/zavra/look_8_gowns.jpg', 'Gowns'],
  ['/assets/zavra/look_9_tops.jpg', 'Tops'],
  ['/assets/zavra/look_10_tops.jpg', 'Tops'],
  ['/assets/zavra/look_11_gowns.jpg', 'Gowns'],
  ['/assets/zavra/look_12_western_dresses.jpg', 'Western Dresses'],
  ['/assets/zavra/look_13_western_dresses.jpg', 'Western Dresses'],
  ['/assets/zavra/look_14_western_dresses.jpg', 'Western Dresses'],
  ['/assets/zavra/look_15_western_dresses.jpg', 'Western Dresses'],
  ['/assets/zavra/look_16_western_dresses.jpg', 'Western Dresses'],
  ['/assets/zavra/look_17_western_dresses.jpg', 'Western Dresses'],
] as [string, string][]).map(([img, sub]) => [withBase(img), sub]);

// Curated high-resolution Ladies Catalogue Sections shown prominently on the Luxury Homepage
const RAW_HOME_SECTIONS: HomeSection[] = [
  {
    id: 'women-catalogue',
    t: 'Signature Edit',
    grp: 'women',
    cols: 3,
    ratio: '3/4',
    tiles: [
      {
        n: 'Saree Collection',
        subtitle: 'Banarasi · Zari & Handloom Silk',
        img: '/assets/zavra/look_1_sarees.jpg',
      },
      {
        n: 'Kurti Collection',
        subtitle: 'Chikankari · Tailored Silhouettes',
        img: '/assets/zavra/look_0_kurtis.jpg',
      },
      {
        n: 'Lehenga Collection',
        subtitle: 'Bridal · Embroidered Couture',
        img: '/assets/zavra/look_3_lehengas.jpg',
      },
      {
        n: 'Gown Collection',
        subtitle: 'Evening · Sculpted Drapery',
        img: '/assets/zavra/look_11_gowns.jpg',
      },
      {
        n: 'Western Dresses',
        subtitle: 'Contemporary · Resort & Midi',
        img: '/assets/zavra/look_12_western_dresses.jpg',
        link: '#s-women-western-dresses',
      },
      {
        n: 'Ladies Nightwear',
        subtitle: 'Satin Silk · Cotton Loungewear',
        img: BRAND_IMAGES.womenNightwearEmerald,
        link: '#s-women-nightwear',
      },
      {
        n: 'Designer Blouses',
        subtitle: 'Zari Silk · Bridal & Saree Cuts',
        img: BRAND_IMAGES.womenBlouseEditorial,
        link: '#s-women-blouses',
      },
      {
        n: 'Ethnic Leggings',
        subtitle: 'Lycra Ankle & Churidar Fits',
        img: BRAND_IMAGES.womenLeggingsEditorial,
        link: '#s-women-leggings',
      },
    ],
  },
  {
    id: 'top-style',
    t: 'Top Silhouettes',
    grp: 'women',
    cols: 4,
    ratio: '3/4',
    tiles: [
      {
        n: 'Kurtis',
        subtitle: '9 Signature Cuts',
        img: '/assets/zavra/look_0_kurtis.jpg',
        sub: [
          { n: 'Long Kurti', img: '/assets/zavra/look_2_kurtis.jpg', subtitle: 'Floor-skimming line' },
          { n: 'Chikankari', img: BRAND_IMAGES.ladiesKurtiEditorial, subtitle: 'Hand-embroidered ivory' },
          { n: 'Naira Cut', img: '/assets/zavra/look_6_kurtis.jpg', subtitle: 'High-slit flared cut' },
          { n: 'Short Kurti', img: '/assets/zavra/ws_kurti.jpg', subtitle: 'Everyday tailored' },
          { n: 'Sleeveless', img: '/assets/zavra/look_10_tops.jpg', subtitle: 'Summer modern cut' },
          { n: 'Alia Cut', img: '/assets/zavra/hs_17_new_arrivals.jpg', subtitle: 'Empire gather waist' },
          { n: 'Sharara Sets', img: '/assets/zavra/look_4_salwar_suits.jpg', subtitle: 'Festive flared set' },
          { n: 'Pant Sets', img: '/assets/zavra/look_5_salwar_suits.jpg', subtitle: 'Structured 2-piece' },
          { n: 'Palazzo Sets', img: '/assets/zavra/look_0_kurtis.jpg', subtitle: 'Relaxed wide-leg' },
        ],
      },
      {
        n: 'Anarkalis',
        subtitle: 'Heritage Flared Couture',
        img: '/assets/zavra/hs_18_anarkalis.jpg',
      },
      {
        n: 'Kurta Sets',
        subtitle: 'Complete Co-ordinated Sets',
        img: '/assets/zavra/look_5_salwar_suits.jpg',
      },
      {
        n: 'Dupatta Sets',
        subtitle: 'Chiffon & Organza Drapes',
        img: '/assets/zavra/look_4_salwar_suits.jpg',
      },
      {
        n: 'New Arrivals',
        subtitle: 'Latest Atelier Releases',
        img: '/assets/zavra/hs_17_new_arrivals.jpg',
      },
      {
        n: 'Dress Material',
        subtitle: 'Unstitched Bespoke Sets',
        img: '/assets/zavra/ws_kurti.jpg',
      },
    ],
  },
  {
    id: 'occasion',
    t: 'By Occasion',
    grp: 'women',
    cols: 3,
    ratio: '3/4',
    tiles: [
      { n: 'Wedding Store', subtitle: 'Bridal & Reception Trousseau', img: '/assets/zavra/hs_20_wedding_store.jpg' },
      { n: 'Party Wear', subtitle: 'Cocktail & Evening Couture', img: '/assets/zavra/hs_22_party_wear.jpg' },
      { n: 'Daily Wear', subtitle: 'Refined Everyday Essentials', img: '/assets/zavra/look_2_kurtis.jpg' },
      { n: 'Outing Wear', subtitle: 'Resort & Weekend Edit', img: '/assets/zavra/look_12_western_dresses.jpg' },
      { n: 'Casual Wear', subtitle: 'Effortless Breathable Looks', img: '/assets/zavra/look_9_tops.jpg' },
    ],
  },
  {
    id: 'fabric',
    t: 'Artisan Fabrics',
    grp: 'women',
    cols: 3,
    ratio: '3/4',
    tiles: [
      { n: 'Silk', subtitle: 'Pure Mulberry & Zari Weaves', img: '/assets/zavra/look_1_sarees.jpg' },
      { n: 'Organza', subtitle: 'Sheer Sculpted Drapes', img: '/assets/zavra/demo_gown_1.jpg' },
      { n: 'Georgette', subtitle: 'Fluid Embroidered Movement', img: '/assets/zavra/hs_4_gown_collection.jpg' },
      { n: 'Cotton', subtitle: 'Handloom Breathable Cotton', img: '/assets/zavra/look_6_kurtis.jpg' },
      { n: 'Crepe', subtitle: 'Matte Tailored Fall', img: '/assets/zavra/look_13_western_dresses.jpg' },
      { n: 'Rayon', subtitle: 'Soft Fluid Everyday', img: '/assets/zavra/look_14_western_dresses.jpg' },
    ],
  },
  {
    id: 'best',
    t: 'Dress Materials',
    grp: 'women',
    cols: 4,
    ratio: '3/4',
    tiles: [
      { n: 'Designer Suits', subtitle: 'Atelier Unstitched Suits', img: '/assets/zavra/demo_gown_2.jpg' },
      { n: 'Pakistani', subtitle: 'Embroidered Lawn & Lace', img: '/assets/zavra/look_4_salwar_suits.jpg' },
      { n: 'Mirror Work', subtitle: 'Artisan Shisha Detailing', img: '/assets/zavra/look_3_lehengas.jpg' },
      { n: 'Patiala', subtitle: 'Classic Pleated Silhouettes', img: '/assets/zavra/look_5_salwar_suits.jpg' },
      { n: 'Kurti Fabric', subtitle: 'Running & Yardage Textiles', img: '/assets/zavra/look_0_kurtis.jpg' },
      { n: 'Top Trends', subtitle: 'Curated Seasonal Prints', img: '/assets/zavra/look_15_western_dresses.jpg' },
    ],
  },
];

export const DEFAULT_HOME_SECTIONS: HomeSection[] = RAW_HOME_SECTIONS.map((sec) => ({
  ...sec,
  tiles: sec.tiles.map((t) => ({
    ...t,
    img: withBase(t.img),
    sub: t.sub?.map((st) => ({ ...st, img: withBase(st.img) })),
  })),
}));

export const LUXURY_WOMEN_COLLECTIONS = [
  { key: 'kurti', name: 'Luxury Kurtis', img: BRAND_IMAGES.ladiesKurtiEditorial },
  { key: 'saree', name: 'Luxury Sarees', img: withBase('/assets/zavra/look_1_sarees.jpg') },
  { key: 'gown', name: 'Designer Gowns', img: withBase('/assets/zavra/look_11_gowns.jpg') },
  { key: 'westernlux', name: 'Luxury Western Dresses', img: withBase('/assets/zavra/look_13_western_dresses.jpg') },
  { key: 'intl', name: 'International Edit', img: withBase('/assets/zavra/look_15_western_dresses.jpg') },
];

export const TOP_STORY_STRIP = [
  { label: 'Women Saree', hash: 't-saree-collection', img: withBase('/assets/zavra/look_1_sarees.jpg'), badge: 'ROYAL', ring: 'from-[#EC4899] via-[#F43F5E] to-[#F59E0B]', tint: '#FFF1F2' },
  { label: 'Nightwear', hash: 's-women-nightwear', img: BRAND_IMAGES.womenNightwearEmerald, ring: 'from-[#10B981] to-[#0EA5E9]', tint: '#ECFDF5' },
  { label: 'Western Dress', hash: 's-women-western-dresses', img: withBase('/assets/zavra/look_15_western_dresses.jpg'), ring: 'from-[#A855F7] to-[#EC4899]', tint: '#FAF5FF' },
  { label: 'Blouses', hash: 's-women-blouses', img: BRAND_IMAGES.womenBlouseEditorial, ring: 'from-[#E11D48] to-[#FB923C]', tint: '#FFF1F2' },
  { label: 'Leggings', hash: 's-women-leggings', img: BRAND_IMAGES.womenLeggingsEditorial, ring: 'from-[#6366F1] to-[#14B8A6]', tint: '#EEF2FF' },
  { label: 'Men Kurta', hash: 's-men-kurtas', img: BRAND_IMAGES.menKurtaEmerald, badge: 'NEW', ring: 'from-[#059669] to-[#F59E0B]', tint: '#FEF3C7' },
  { label: 'Men Punjabi', hash: 's-men-punjabi', img: BRAND_IMAGES.menKurtaPunjabi, ring: 'from-[#2563EB] to-[#7C3AED]', tint: '#EFF6FF' },
  { label: 'Men Shirts', hash: 's-men-shirts', img: BRAND_IMAGES.menShirtsEditorial, ring: 'from-[#0284C7] to-[#2DD4BF]', tint: '#F0F9FF' },
  { label: 'Baby & Kids', hash: 'c-kids', img: BRAND_IMAGES.babyGirlDressSolo, ring: 'from-[#F43F5E] to-[#FBBF24]', tint: '#FFF7ED' },
  { label: 'Kitchen & Decor', hash: 'c-kitchen', img: BRAND_IMAGES.kitchenCookwareTools, ring: 'from-[#EA580C] to-[#F59E0B]', tint: '#FFEDD5' },
];

export const LADIES_CIRCLE_CATEGORIES = [
  { name: 'Kurta Sets', hash: 't-kurta-sets', img: BRAND_IMAGES.ladiesKurtiEditorial, bg: '#FCE7F3', ring: 'from-[#EC4899] to-[#F43F5E]' },
  { name: 'Sarees', hash: 't-saree-collection', img: withBase('/assets/zavra/look_1_sarees.jpg'), bg: '#FFE4E6', ring: 'from-[#E11D48] to-[#F59E0B]' },
  { name: 'Western Dresses', hash: 's-women-western-dresses', img: BRAND_IMAGES.womenWesternEditorial, bg: '#ECFDF5', ring: 'from-[#10B981] to-[#06B6D4]' },
  { name: 'Nightwear', hash: 's-women-nightwear', img: BRAND_IMAGES.womenNightwearEditorial, bg: '#FAE8FF', ring: 'from-[#C026D3] to-[#8B5CF6]' },
  { name: 'Blouses', hash: 's-women-blouses', img: BRAND_IMAGES.womenBlouseEditorial, bg: '#FEE2E2', ring: 'from-[#DC2626] to-[#FB923C]' },
  { name: 'Leggings', hash: 's-women-leggings', img: BRAND_IMAGES.womenLeggingsEditorial, bg: '#E0E7FF', ring: 'from-[#4F46E5] to-[#0EA5E9]' },
  { name: 'Lehengas', hash: 't-lehenga-collection', img: withBase('/assets/zavra/look_3_lehengas.jpg'), bg: '#FEF3C7', ring: 'from-[#D97706] to-[#F43F5E]' },
  { name: 'Gowns', hash: 't-gown-collection', img: withBase('/assets/zavra/look_8_gowns.jpg'), bg: '#F3E8FF', ring: 'from-[#7C3AED] to-[#EC4899]' },
  { name: 'Anarkalis', hash: 't-anarkalis', img: withBase('/assets/zavra/hs_18_anarkalis.jpg'), bg: '#E0F2FE', ring: 'from-[#0284C7] to-[#14B8A6]' },
  { name: 'Salwar Suits', hash: 't-salwar-suits', img: withBase('/assets/zavra/look_5_salwar_suits.jpg'), bg: '#FEF9C3', ring: 'from-[#CA8A04] to-[#E11D48]' },
];

export const OCCASION_COLLAGE = [
  { title: 'Celebration Suits', hash: 't-salwar-suits', img: withBase('/assets/zavra/look_5_salwar_suits.jpg'), span: 'tall' as const },
  { title: 'The Bridesmaid Collective', hash: 't-lehenga-collection', img: withBase('/assets/zavra/look_3_lehengas.jpg'), span: 'wide' as const },
  { title: 'Party & Cocktail', hash: 't-party-wear', img: withBase('/assets/zavra/look_13_western_dresses.jpg'), span: 'normal' as const },
  { title: 'Salwar & Palazzo', hash: 't-dress-material', img: withBase('/assets/zavra/look_4_salwar_suits.jpg'), span: 'normal' as const },
  { title: 'Reception Gowns', hash: 't-gown-collection', img: withBase('/assets/zavra/look_8_gowns.jpg'), span: 'normal' as const },
  { title: 'Festive Kurtis', hash: 't-kurti-collection', img: withBase('/assets/zavra/look_6_kurtis.jpg'), span: 'normal' as const },
];

export const CURATED_EDITS = [
  { title: 'All Things Evening', subtitle: 'Sculpted Gowns', hash: 'lx-gown', img: BRAND_IMAGES.heroEvening },
  { title: 'Western Resort Edit', subtitle: 'Midi & Floral Dresses', hash: 's-women-western-dresses', img: BRAND_IMAGES.womenWesternEditorial },
  { title: 'Royal Banarasi Sarees', subtitle: 'Heritage Zari Silk', hash: 'lx-saree', img: BRAND_IMAGES.heroCouture },
  { title: 'Lounge & Nightwear', subtitle: 'Silk Piped Sets', hash: 's-women-nightwear', img: BRAND_IMAGES.womenNightwearEditorial },
];

export const WESTERN_COUTURE_SUBCATEGORIES = [
  { label: 'Couture 2L–5L', hash: 's-women-couture-dresses-2l-5l', badge: 'ATELIER' },
  { label: 'Western Dresses', hash: 's-women-western-dresses' },
  { label: 'Evening Gowns', hash: 's-women-gowns' },
  { label: 'Tops & Co-ords', hash: 's-women-tops' },
  { label: 'Ladies Nightwear', hash: 's-women-nightwear' },
];

export const WESTERN_COUTURE_SHOWCASE = [
  {
    id: 'paris-emerald-silk-duchesse-couture-gown',
    title: 'Emerald Silk Duchesse Couture Dress',
    sub: 'Runway Crystal Train · Haute Couture',
    priceInr: 285000,
    mrpInr: 340000,
    img: BRAND_IMAGES.westernCoutureEmerald,
    tag: '₹2.85 Lakh',
  },
  {
    id: 'milan-champagne-corset-cape-couture-dress',
    title: 'Champagne Satin Corset Gala Dress',
    sub: 'Hand-Beaded Bodice · Cape Drape',
    priceInr: 475000,
    mrpInr: 525000,
    img: BRAND_IMAGES.westernCoutureChampagne,
    tag: '₹4.75 Lakh',
  },
  {
    id: 'athenian-sculpted-silk-evening-couture-dress',
    title: 'Obsidian Runway Draped Couture Dress',
    sub: 'Architectural Satin · Gala Cut',
    priceInr: 350000,
    mrpInr: 410000,
    img: BRAND_IMAGES.heroEvening,
    tag: '₹3.50 Lakh',
  },
  {
    id: 'atelier-pearl-embellished-western-midi-dress',
    title: 'Ivory Resort Couture Silk Western Dress',
    sub: 'Limited Runway Piece · Bespoke Fit',
    priceInr: 220000,
    mrpInr: 265000,
    img: withBase('/assets/zavra/look_15_western_dresses.jpg'),
    tag: '₹2.20 Lakh',
  },
];

export const MENS_FEATURED_BANNERS = [
  {
    kicker: 'Festive & Tailored Collection',
    title: "Men's Kurta",
    sub: 'Emerald raw silk, ivory resham embroidery & festive linen kurtas crafted for effortless grandeur.',
    cta: "Shop Men's Kurta",
    hash: 's-men-kurtas',
    img: BRAND_IMAGES.menKurtaEmerald,
    badge: 'Featured Edit',
  },
  {
    kicker: 'Royal Heritage Craft',
    title: 'Men’s Punjabi',
    sub: 'Signature ivory zari Panjabis, velvet waistcoats & handwoven ceremonial sets for weddings.',
    cta: 'Shop Punjabi Collection',
    hash: 's-men-punjabi',
    img: BRAND_IMAGES.menKurtaPunjabi,
    badge: 'Atelier Signature',
  },
];

export const MENS_SHOWCASE_CARDS = [
  { title: 'Shirts', sub: 'Oxford, Linen & Casual', hash: 's-men-shirts', img: BRAND_IMAGES.menShirtsEditorial, bg: 'from-[#DBEAFE] to-[#EFF6FF]', btn: 'bg-[#1E40AF]' },
  { title: 'T-Shirts', sub: 'Polo & Supima Crew', hash: 's-men-t-shirts', img: BRAND_IMAGES.menTshirtsEditorial, bg: 'from-[#FFEDD5] to-[#FFF7ED]', btn: 'bg-[#C2410C]' },
  { title: 'Pants & Jeans', sub: 'Chinos, Formal & Denim', hash: 's-men-pants', img: BRAND_IMAGES.menPantsEditorial, bg: 'from-[#E0E7FF] to-[#EEF2FF]', btn: 'bg-[#3730A3]' },
  { title: 'Jackets & Blazers', sub: 'Suede & Tailored Layers', hash: 's-men-jackets', img: BRAND_IMAGES.menJacketsEditorial, bg: 'from-[#FEF3C7] to-[#FFFBEB]', btn: 'bg-[#B45309]' },
  { title: 'Bandhgalas & Suits', sub: 'Evening & Wedding Tailoring', hash: 's-men-ethnic-wear', img: BRAND_IMAGES.mensAtelierEditorial, bg: 'from-[#FCE7F3] to-[#FDF2F8]', btn: 'bg-[#9D174D]' },
  { title: 'Watches', sub: 'Chronograph & Dress', hash: 's-men-watches', img: BRAND_IMAGES.menWatchesEditorial, bg: 'from-[#CCFBF1] to-[#F0FDFA]', btn: 'bg-[#0F766E]' },
];

export const BABY_KIDS_SHOWCASE_CARDS = [
  { title: 'Baby Clothing', sub: 'Organic Rompers 0–18M', hash: 's-kids-baby-wear', img: BRAND_IMAGES.babyKidsEdit, imgClass: 'object-top', bg: 'from-[#DBEAFE] to-[#EFF6FF]', btn: 'bg-[#1D4ED8]' },
  { title: 'Girls Wear', sub: 'Floral Dresses & Frocks', hash: 's-kids-girls-fashion', img: BRAND_IMAGES.babyGirlDressSolo, imgClass: 'object-top', bg: 'from-[#FCE7F3] to-[#FDF2F8]', btn: 'bg-[#BE185D]' },
  { title: 'Boys Wear', sub: 'Ethnic Kurtas & Sets', hash: 's-kids-boys-fashion', img: BRAND_IMAGES.babyBoyKurtaSolo, imgClass: 'object-top', bg: 'from-[#E0F2FE] to-[#F0F9FF]', btn: 'bg-[#0369A1]' },
  { title: 'Baby Accessories', sub: 'Muslin Swaddles & Care', hash: 's-kids-baby-accessories', img: BRAND_IMAGES.babyToysNursery, imgClass: 'object-left', bg: 'from-[#FEF9C3] to-[#FEFCE8]', btn: 'bg-[#B45309]' },
  { title: 'Toys & Plush', sub: 'Teddy, Bunny & Blocks', hash: 's-kids-toys', img: BRAND_IMAGES.babyToysPlushSolo, imgClass: 'object-center', bg: 'from-[#DCFCE7] to-[#F0FDF4]', btn: 'bg-[#15803D]' },
  { title: 'Sibling Festive Sets', sub: 'Matched Festive Pairs', hash: 's-kids-educational-toys', img: BRAND_IMAGES.babyKidsFestive, imgClass: 'object-top', bg: 'from-[#F3E8FF] to-[#FAF5FF]', btn: 'bg-[#7E22CE]' },
];

export const KITCHEN_DECOR_SHOWCASE_CARDS = [
  { title: 'Viral Kitchen Gadgets', group: 'Trending Viral', sub: 'Chopper, Slicer & Oil Mist', hash: 's-kitchen-viral-gadgets', img: BRAND_IMAGES.kitchenViralSlicer, imgClass: 'object-center', bg: 'from-[#FFE4E6] to-[#FFF1F2]', btn: 'bg-[#BE185D]' },
  { title: 'Cookware Sets', group: 'Kitchen Equipment', sub: 'Copper & Cast Iron', hash: 's-kitchen-cookware', img: BRAND_IMAGES.kitchenCookwareTools, imgClass: 'object-center', bg: 'from-[#FFEDD5] to-[#FFF7ED]', btn: 'bg-[#B83B22]' },
  { title: 'Kitchen Tools', group: 'Kitchen Equipment', sub: 'Damascus Knives & Prep', hash: 's-kitchen-kitchen-tools', img: BRAND_IMAGES.kitchenToolsKnivesSolo, imgClass: 'object-center', bg: 'from-[#FEF3C7] to-[#FFFBEB]', btn: 'bg-[#B45309]' },
  { title: 'Kitchen Storage', group: 'Kitchen Equipment', sub: 'Glass Airtight Jars', hash: 's-kitchen-kitchen-storage', img: BRAND_IMAGES.kitchenStorageJarsSolo, imgClass: 'object-center', bg: 'from-[#E0F2FE] to-[#F0F9FF]', btn: 'bg-[#0369A1]' },
  { title: 'Home Appliances', group: 'Kitchen Equipment', sub: 'Air Fryer & Blender', hash: 's-kitchen-home-appliances', img: BRAND_IMAGES.kitchenAppliancesFryer, imgClass: 'object-center', bg: 'from-[#F3E8FF] to-[#FAF5FF]', btn: 'bg-[#6D28D9]' },
  { title: 'Spice Racks & Juicers', group: 'Trending Viral', sub: '360° Organizer & USB Blender', hash: 's-kitchen-viral-gadgets', img: BRAND_IMAGES.kitchenViralRackBlender, imgClass: 'object-center', bg: 'from-[#CCFBF1] to-[#F0FDFA]', btn: 'bg-[#0F766E]' },
  { title: 'Home Decoration', group: 'Home Decoration', sub: 'Ceramic Vases & Accents', hash: 's-kitchen-home-decor', img: BRAND_IMAGES.kitchenDecorVasesSolo, imgClass: 'object-center', bg: 'from-[#DCFCE7] to-[#F0FDF4]', btn: 'bg-[#166534]' },
  { title: 'Bedsheets & Linens', group: 'Home Decoration', sub: 'Egyptian Cotton Sets', hash: 's-kitchen-bedsheets', img: BRAND_IMAGES.kitchenBeddingLuxurySolo, imgClass: 'object-center', bg: 'from-[#FCE7F3] to-[#FDF2F8]', btn: 'bg-[#9D174D]' },
];

export const CHEX: Record<string, string> = {
  red: '#b91c1c',
  blue: '#1d4ed8',
  white: '#ffffff',
  ivory: '#faf6ee',
  green: '#15803d',
  'bottle green': '#14532d',
  black: '#151311',
  navy: '#1e293b',
  'navy blue': '#1e293b',
  'sky blue': '#38bdf8',
  'royal blue': '#1e40af',
  maroon: '#6d1a2b',
  wine: '#72182d',
  grey: '#8a8f98',
  gray: '#8a8f98',
  charcoal: '#374151',
  pink: '#db2777',
  'rani pink': '#be185d',
  'baby pink': '#f9a8d4',
  'hot pink': '#db2777',
  yellow: '#eab308',
  mustard: '#ca8a04',
  beige: '#d8c3a5',
  brown: '#78350f',
  orange: '#ea580c',
  purple: '#6b21a8',
  cream: '#f5efdc',
  gold: '#b08b45',
  khaki: '#a89f78',
  olive: '#4d5d2b',
  silver: '#cbd5e1',
  multicolour: '#b08b45',
};

const RAW_PRODUCTS = `women|Sarees|Red Zari Silk Saree|3499|1999|F|Red,Maroon
women|Sarees|Ivory Gold Tissue Zari Saree|4999|2899|F|Ivory,Gold
women|Kurtis|Ivory Chikankari Embroidered Kurti|1899|1199|A|White,Pink,Blue
women|Kurtis|Royal Amethyst Embroidered Kurti|1599|999|A|Purple,Maroon
women|Lehengas|Navy Embroidered Lehenga|8999|5499|L3|Navy
women|Lehengas|Crimson Bridal Mirror Lehenga|11999|7499|L3|Red,Maroon
women|Salwar Suits|Green Salwar Suit with Dupatta|2999|1799|A|Green,Yellow
women|Gowns|Purple Party Gown|4999|2999|L3|Purple,Wine
women|Western Dresses|Coral Floral Pleated Midi Dress|2499|1599|A|Orange,Green,Pink
women|Western Dresses|Cobalt Botanical Summer Flare Dress|1999|1199|A|Blue,White
women|Western Dresses|Champagne Satin Wrap Cocktail Dress|2999|1899|A|Beige,Black
women|Western Dresses|Emerald Tiered Resort Maxi Dress|2699|1699|A|Green,Gold
women|Couture Dresses (2L-5L)|Paris Emerald Silk Duchesse Couture Gown|340000|285000|L3|Green,Black
women|Couture Dresses (2L-5L)|Milan Champagne Corset Cape Couture Dress|525000|475000|L3|Gold,Cream
women|Couture Dresses (2L-5L)|Athenian Sculpted Silk Evening Couture Dress|410000|350000|L3|Black,Wine
women|Couture Dresses (2L-5L)|Atelier Pearl Embellished Western Midi Dress|265000|220000|L3|Ivory,White
women|Tops|Yellow Cotton Top|799|499|A|Yellow,White
women|Jeans|Women's Blue Jeans|1799|1099|J|Blue
women|Leggings|Black Stretch Ethnic Leggings|699|449|F|Black,Navy
women|Leggings|Ivory Lycra Ankle-Fit Leggings|799|499|F|Ivory,White,Beige
women|Blouses|Maroon Zari Silk Designer Blouse|1499|899|L3|Maroon,Gold
women|Blouses|Crimson Hand-Embroidered Saree Blouse|1799|1099|L3|Red,Maroon
women|Dupattas|Pink Chiffon Dupatta|899|549|F|Pink
women|Nightwear|Rose Pink Satin Piped Lounge Set|1899|1199|A|Pink,Ivory
women|Nightwear|Blush Cotton Breathable Night Suit|1299|799|A|Pink,Baby Pink
women|Nightwear|Champagne Silk Lace Trim Sleep Set|2199|1399|A|Cream,Gold
women|Nightwear|Midnight Satin Shirt & Trouser Nightwear|1999|1299|A|Navy,Black
men|Shirts|Sky Blue Linen Button-Down Shirt|1999|1299|A|Sky Blue,White
men|Shirts|Emerald Checked Cotton Casual Shirt|1799|1099|A|Green,Blue
men|Shirts|Midnight Tailored Oxford Formal Shirt|2199|1399|A|Navy,Black,White
men|Shirts|Ivory Pure Linen Resort Shirt|2499|1499|A|White,Beige
men|T-Shirts|Royal Navy Knit Polo T-Shirt|1299|799|A|Blue,Black,Green
men|T-Shirts|Crisp White Supima Crew T-Shirt|999|599|A|White,Black,Grey
men|T-Shirts|Charcoal Heavyweight Lounge T-Shirt|1199|699|A|Charcoal,Olive
men|T-Shirts|Terracotta Slub Cotton Henley T-Shirt|1199|749|A|Orange,Brown
men|Kurtas|Ivory Gold Resham Festive Kurta|3299|1999|A|Ivory,Gold
men|Kurtas|Midnight Bandhgala Silk Embroidered Kurta|3899|2499|A|Black,Navy
men|Kurtas|Sand Linen Straight Mandarin Kurta|2499|1499|A|Beige,White
men|Punjabi|Royal Ivory Zari Ceremonial Punjabi|3699|2299|A|Ivory,Gold
men|Punjabi|Charcoal Atelier Silk Punjabi Set|3999|2499|A|Black,Charcoal
men|Punjabi|Festive Amber Handloom Cotton Punjabi|2899|1799|A|Mustard,Ivory
men|Pants|Sand Tailored Pleated Chino Pants|2499|1499|J|Beige,Khaki
men|Pants|Classic Indigo Slim Tapered Denim Jeans|2299|1399|J|Blue,Black
men|Pants|Jet Black Stretch Formal Trousers|2599|1599|J|Black,Charcoal
men|Pants|Olive Utility Cargo Lounge Pants|2199|1299|J|Olive,Brown
men|Jeans|Men's Slim Fit Jeans|2199|1399|J|Blue,Black
men|Trousers|Tailored Ivory Linen Trousers|2299|1499|J|Beige,Black
men|Watches|Steel Blue Chronograph Wrist Watch|4999|2999|F|Silver,Black,Navy
men|Watches|Champagne Gold Minimalist Dress Watch|4499|2699|F|Gold,Brown
men|Watches|Obsidian Matte Leather Strap Watch|3999|2399|F|Black,Brown
men|Watches|Dual-Time Sapphire Executive Watch|5499|3499|F|Silver,Gold
men|Ethnic Wear|Heritage Silk Kurta & Punjabi Duo|3499|2199|A|Ivory,Black
men|Shoes|White Sneakers|2999|1899|H|White
men|Wallets|Brown Leather Wallet|999|599|F|Brown
men|Innerwear|Cotton Vest|499|299|A|White,Grey
men|Jackets|Navy Bomber Jacket|3499|2199|A|Navy
kids|Boys Fashion|Boys Printed T-Shirt & Denim Jacket Set|1299|799|K|Blue
kids|Girls Fashion|Girls Pink Party Frock|1499|899|K|Pink
kids|Baby Wear|Baby Organic Cotton Hooded Romper|999|599|B|Blue,White
kids|Baby Accessories|Baby Muslin Swaddle & Cap Set|799|499|B|White,Beige
kids|Toys|Soft Teddy Bear|799|499|N|Brown
kids|Educational Toys|Stacking Rings Toy|599|399|N|Multicolour
kids|Board Games|Classic Wooden Chess Set|1199|799|N|Black,Brown
kids|Girls Fashion|Coral Blossom Festive Pleated Frock|1799|1199|K|Pink,Orange
kitchen|Viral Gadgets|Rechargeable Electric Mini Garlic & Onion Chopper|1499|899|N|Green,White
kitchen|Viral Gadgets|12-in-1 Stainless Steel Mandoline Vegetable Dicer|1999|1199|N|Silver,Green
kitchen|Viral Gadgets|360° Rotating Bamboo & Steel 16-Jar Spice Organizer|2999|1899|N|Black,Brown
kitchen|Viral Gadgets|Portable USB Smoothie & Juice Blender Cup|2199|1349|N|Black,Silver
kitchen|Viral Gadgets|Brushed Brass & Borosilicate Olive Oil Mister Sprayer|999|599|N|Gold,White
kitchen|Cookware|Hammered Copper & Cast Iron Dutch Oven Set|4999|3199|N|Brown,Green
kitchen|Cookware|Crimson Enamel Non-Stick Casserole Cookware|3499|2199|N|Red,Black
kitchen|Kitchen Tools|Damascus Steel 5-Piece Magnetic Knife Block Set|3999|2499|N|Silver,Brown
kitchen|Kitchen Tools|Copper-Handled Stainless Utensil & Whisk Crock Set|1499|899|N|Silver,Brown
kitchen|Kitchen Storage|Airtight Borosilicate Pantry Jar Set (12-Piece)|2499|1599|N|Multicolour
kitchen|Home Appliances|Matte Cream Digital Air Fryer 5L|6999|4499|N|Cream,Gold
kitchen|Home Appliances|Artisan Matte Espresso Maker & Steel Grinder Set|12999|8999|N|Cream,Silver
kitchen|Home Decor|Sculpted Ceramic Vase Trio & Brass Taper Set|2299|1499|N|Cream,Gold
kitchen|Bedsheets|Egyptian Cotton Botanical Double Bedsheet Set|2499|1499|N|Ivory,Green
kitchen|Furniture|Bouclé Accent Lounge Chair & Oak Side Table|8999|5999|N|Cream,Brown
kitchen|Cleaning Products|Silicone Countertop Drying Mat & Dish Organizer|1199|699|N|Black,Grey`;

const SZ_MAP: Record<string, string[]> = {
  A: ['S', 'M', 'L', 'XL', 'XXL'],
  J: ['28', '30', '32', '34'],
  H: ['6', '7', '8', '9', '10'],
  F: ['Free size'],
  L3: ['S', 'M', 'L', 'XL', 'XXL'],
  K: ['2-3Y', '4-5Y', '6-7Y'],
  B: ['0-6M', '6-12M', '12-18M'],
  N: ['Standard'],
};

const DEMO_GOWN: Product = {
  id: 'maroon-embroidered-gown',
  c: 'women',
  s: 'Gowns',
  n: 'Maroon Embroidered Gown',
  m: 4999,
  p: 2999,
  st: 12,
  sz: ['S', 'M', 'L', 'XL', 'XXL'],
  cl: ['Maroon', 'Black', 'Navy Blue', 'Bottle Green', 'Rani Pink', 'Mustard', 'Royal Blue'],
  sku: 'ZV-WOMEN-DEMO',
  imgs: [
    '/assets/zavra/demo_gown_0.jpg',
    '/assets/zavra/demo_gown_1.jpg',
    '/assets/zavra/demo_gown_2.jpg',
    '/assets/zavra/demo_gown_3.jpg',
    '/assets/zavra/demo_gown_4.jpg',
    '/assets/zavra/demo_gown_5.jpg',
  ].map((u) => withBase(u)),
  brand: 'ZAVRA',
  mat: 'Georgette with heavy zari embroidery & silk lining',
  len: 'Floor Length (58 in)',
  pat: 'Hand-finished Embroidered Bodice',
  occ: 'Reception, Festive & Evening Soirée',
  care: 'Dry Clean Only',
  orig: 'India',
  lx: 'gown',
  hl: [
    'Heavy zari & sequin craftsmanship across bodice and flare',
    'Breathable satin-crepe inner lining for effortless drape',
    'Available in 7 signature evening shades',
    'Pan-India & worldwide courier delivery',
  ],
  desc: 'A signature evening gown from the ZAVRA Atelier crafted in flowing georgette with intricate heritage embroidery.',
};

const PRODUCT_IMAGE_POOLS: Record<string, string[]> = {
  'women|Western Dresses': [
    BRAND_IMAGES.womenWesternEditorial,
    '/assets/zavra/look_12_western_dresses.jpg',
    '/assets/zavra/look_15_western_dresses.jpg',
    '/assets/zavra/look_7_western_dresses.jpg',
  ],
  'women|Couture Dresses (2L-5L)': [
    BRAND_IMAGES.westernCoutureEmerald,
    BRAND_IMAGES.westernCoutureChampagne,
    BRAND_IMAGES.heroEvening,
    '/assets/zavra/look_15_western_dresses.jpg',
  ],
  'kids|Girls Fashion': [
    BRAND_IMAGES.babyGirlDressSolo,
    BRAND_IMAGES.babyKidsFestive,
  ],
  'women|Nightwear': [
    BRAND_IMAGES.womenNightwearEditorial,
    BRAND_IMAGES.womenNightwearEmerald,
  ],
  'women|Sarees': [
    '/assets/zavra/look_1_sarees.jpg',
    BRAND_IMAGES.heroCouture,
  ],
  'women|Lehengas': [
    '/assets/zavra/look_3_lehengas.jpg',
    '/assets/zavra/hs_20_wedding_store.jpg',
  ],
  'women|Kurtis': [
    BRAND_IMAGES.ladiesKurtiEditorial,
    '/assets/zavra/look_0_kurtis.jpg',
    '/assets/zavra/look_6_kurtis.jpg',
  ],
  'men|Kurtas': [
    BRAND_IMAGES.menKurtaEmerald,
    BRAND_IMAGES.menKurtaPunjabi,
    BRAND_IMAGES.menPunjabiHeroBanner,
  ],
  'men|Punjabi': [
    BRAND_IMAGES.menPunjabiHeroBanner,
    BRAND_IMAGES.mensAtelierEditorial,
    BRAND_IMAGES.menKurtaPunjabi,
  ],
  'men|Pants': [
    BRAND_IMAGES.menPantsEditorial,
    BRAND_IMAGES.menJacketsEditorial,
  ],
  'kitchen|Viral Gadgets': [
    BRAND_IMAGES.kitchenViralSlicer,
    BRAND_IMAGES.kitchenViralRackBlender,
    BRAND_IMAGES.kitchenToolsKnivesSolo,
    BRAND_IMAGES.kitchenAppliancesFryer,
    BRAND_IMAGES.kitchenStorageJarsSolo,
  ],
  'kitchen|Cookware': [
    BRAND_IMAGES.kitchenCookwareTools,
    BRAND_IMAGES.kitchenEquipmentModern,
  ],
  'kitchen|Home Appliances': [
    BRAND_IMAGES.kitchenAppliancesFryer,
    BRAND_IMAGES.kitchenStorageAppliances,
  ],
};

const subCounter: Record<string, number> = {};

export const INITIAL_PRODUCTS: Product[] = [
  DEMO_GOWN,
  ...RAW_PRODUCTS.split('\n').map((line, idx) => {
    const [c, s, n, m, p, z, cl] = line.split('|');
    const id = n
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const key = `${c}|${s}`;
    const pos = subCounter[key] || 0;
    subCounter[key] = pos + 1;
    const imEntry = IM_MAP[key];
    const pool = PRODUCT_IMAGE_POOLS[key] || [];
    const rotatedPool = pool.length
      ? [...pool.slice(pos % pool.length), ...pool.slice(0, pos % pool.length)]
      : [];
    const extraLook = DRESSPICS.filter((d) => d[1] === s).map((d) => d[0]);
    const imgs = Array.from(
      new Set([...rotatedPool, ...(imEntry ? [imEntry[0]] : []), ...extraLook]),
    )
      .slice(0, 6)
      .map((u) => withBase(u));

    return {
      id,
      c,
      s,
      n,
      m: Number(m),
      p: Number(p),
      st: 5 + ((idx * 7) % 40),
      sz: SZ_MAP[z] || ['Standard'],
      cl: cl.split(','),
      sku: `ZV-${c.toUpperCase()}-${String(idx + 1).padStart(3, '0')}`,
      imgs,
      brand: 'ZAVRA',
      orig: 'India',
      lx: c === 'women' && ['Sarees', 'Kurtis', 'Gowns'].includes(s) ? s.toLowerCase().replace(/s$/, '') : undefined,
    } satisfies Product;
  }),
];

// ================= WHOLESALE DATA (Preserved faithfully from index_30) =================

export const WHOLESALE_BANNER_IMG = withBase('/assets/zavra/ws_banner.jpg');
export const WHOLESALE_STAY_IMG = BRAND_IMAGES.wholesaleStayConnected;

export const WHOLESALE_HERO_SLIDES: HeroSlide[] = [
  {
    id: 'ws-slide-saree',
    title: 'Banarasi Silk Saree Bulk Lots',
    sub: 'FACTORY RATE FROM ₹890/PC · MOQ 10 PCS',
    cta: 'Buy Now · Saree Lots',
    link: '#wc-saree',
    img: BRAND_IMAGES.heroCouture,
  },
  {
    id: 'ws-slide-kurti',
    title: 'Lucknowi Chikankari Kurti Packs',
    sub: 'SET OF 8 / 16 PCS · PURE MUSLIN COTTON',
    cta: 'Buy Now · Kurti Lots',
    link: '#wc-kurti',
    img: BRAND_IMAGES.ladiesKurtiEditorial,
  },
  {
    id: 'ws-slide-lehenga',
    title: 'Bridal Mirror Lehenga Sets',
    sub: 'BRIDAL & PARTY TROUSSEAU · MOQ 5 SETS',
    cta: 'Buy Now · Lehenga Sets',
    link: '#wc-lehenga',
    img: withBase('/assets/zavra/look_3_lehengas.jpg'),
  },
  {
    id: 'ws-slide-western',
    title: 'Western & Satin Maxi Dresses',
    sub: 'BOUTIQUE EXPORT QUALITY · MOQ 10 PCS',
    cta: 'Buy Now · Western Bulk',
    link: '#wc-maxi',
    img: BRAND_IMAGES.westernCoutureEmerald,
  },
  {
    id: 'ws-slide-panjabi',
    title: "Men's Velvet Waistcoat & Panjabi",
    sub: 'FESTIVE EID & WEDDING BALES · MOQ 10 SETS',
    cta: "Buy Now · Panjabi Lots",
    link: '#wc-panjabi',
    img: BRAND_IMAGES.menPunjabiHeroBanner,
  },
  {
    id: 'ws-slide-shirts',
    title: "Men's Pure Linen & Oxford Shirts",
    sub: '12-PIECE BOX PACKING · M TO XXL',
    cta: "Buy Now · Men's Shirts",
    link: '#wc-shirt',
    img: BRAND_IMAGES.menShirtsEditorial,
  },
  {
    id: 'ws-slide-watches',
    title: "Men's Chronograph Watches & Shoes",
    sub: '10-PC GIFT BOX & LEATHER LOAFERS',
    cta: 'Buy Now · Men Accessories',
    link: '#wc-watch',
    img: BRAND_IMAGES.menWatchesEditorial,
  },
  {
    id: 'ws-slide-kids',
    title: 'Baby Girl & Kids Festive Bulk',
    sub: 'PARTY FROCKS & KURTA SETS · 1–10 YEARS',
    cta: 'Buy Now · Kids & Baby',
    link: '#wc-babygirl',
    img: BRAND_IMAGES.babyGirlDressSolo,
  },
  {
    id: 'ws-slide-kitchen',
    title: 'Viral Kitchen Gadgets Cartons',
    sub: 'FAST-MOVING SMART CHOPPERS · MOQ 20 PCS',
    cta: 'Buy Now · Viral Kitchen',
    link: '#wc-kitchen',
    img: BRAND_IMAGES.kitchenViralSlicer,
  },
  {
    id: 'ws-slide-bedding',
    title: '400TC Bedsheets & Ceramic Decor',
    sub: 'KING SIZE BALES & HOME ACCENTS · FREE PAN-INDIA SHIPPING',
    cta: 'Buy Now · Home & Decor',
    link: '#wc-kbed',
    img: BRAND_IMAGES.kitchenBeddingLuxurySolo,
  },
];

export const WHOLESALE_DEF_IMGS: Record<string, string> = Object.fromEntries(
  Object.entries({
    saree: '/assets/zavra/look_1_sarees.jpg',
    kurti: BRAND_IMAGES.ladiesKurtiEditorial,
    lehenga: '/assets/zavra/look_3_lehengas.jpg',
    gown: '/assets/zavra/look_11_gowns.jpg',
    westerndress: BRAND_IMAGES.womenWesternEditorial,
    maxi: BRAND_IMAGES.westernCoutureEmerald,
    jumpsuit: '/assets/zavra/look_12_western_dresses.jpg',
    tops: '/assets/zavra/look_9_tops.jpg',
    kaftan: BRAND_IMAGES.womenNightwearEmerald,
    indowestern: BRAND_IMAGES.westernCoutureChampagne,
    anarkali: '/assets/zavra/hs_18_anarkalis.jpg',
    salwar: '/assets/zavra/look_5_salwar_suits.jpg',
    dupatta: '/assets/zavra/look_4_salwar_suits.jpg',
    blouse: BRAND_IMAGES.womenBlouseEditorial,
    panjabi: BRAND_IMAGES.menPunjabiHeroBanner,
    menkurti: BRAND_IMAGES.menKurtaEmerald,
    shirt: BRAND_IMAGES.menShirtsEditorial,
    tshirt: BRAND_IMAGES.menTshirtsEditorial,
    jeans: BRAND_IMAGES.menPantsEditorial,
    menshoes: BRAND_IMAGES.menShoesLoafersSolo,
    watch: BRAND_IMAGES.menWatchesEditorial,
    sherwani: BRAND_IMAGES.mensAtelierEditorial,
    accessories: BRAND_IMAGES.menAccessoriesWalletBelt,
    kids: BRAND_IMAGES.babyKidsFestive,
    babygirl: BRAND_IMAGES.babyGirlDressSolo,
    babyboy: BRAND_IMAGES.babyBoyKurtaSolo,
    kidspants: BRAND_IMAGES.kidsDenimPantsSolo,
    kidsshoes: BRAND_IMAGES.kidsShoesGlassesSolo,
    kidsglasses: BRAND_IMAGES.babyToysNursery,
    kitchen: BRAND_IMAGES.kitchenViralSlicer,
    kcook: BRAND_IMAGES.kitchenCookwareTools,
    kstorage: BRAND_IMAGES.kitchenStorageJarsSolo,
    ktools: BRAND_IMAGES.kitchenToolsKnivesSolo,
    kapp: BRAND_IMAGES.kitchenAppliancesFryer,
    kdecor: BRAND_IMAGES.kitchenDecorVasesSolo,
    kbed: BRAND_IMAGES.kitchenBeddingLuxurySolo,
  }).map(([k, v]) => [k, withBase(v)]),
);

export const WHOLESALE_CATEGORIES: WholesaleCategory[] = [
  { id: 'saree', name: 'Saree', mapTo: 'women|Sarees', group: 'women' },
  { id: 'kurti', name: 'Kurti', displayName: 'Ladies Kurti', mapTo: 'women|Kurtis', group: 'women' },
  { id: 'lehenga', name: 'Lehenga', mapTo: 'women|Lehengas', group: 'women' },
  { id: 'gown', name: 'Gown', mapTo: 'women|Gowns', group: 'women' },
  { id: 'westerndress', name: 'Western Dress', mapTo: 'women|Western Dresses', group: 'women' },
  { id: 'maxi', name: 'Maxi Dress', mapTo: 'women|Couture Dresses (2L-5L)', group: 'women' },
  { id: 'jumpsuit', name: 'Jumpsuit & Co-ord Set', mapTo: 'women|Western Dresses', group: 'women' },
  { id: 'tops', name: 'Tops & Tunics', mapTo: 'women|Tops', group: 'women' },
  { id: 'kaftan', name: 'Kaftan & Abaya', mapTo: 'women|Nightwear', group: 'women' },
  { id: 'indowestern', name: 'Indo-Western', mapTo: 'women|Couture Dresses (2L-5L)', group: 'women' },
  { id: 'anarkali', name: 'Anarkali Suit', mapTo: 'women|Salwar Suits', group: 'women' },
  { id: 'salwar', name: 'Salwar Suit', mapTo: 'women|Salwar Suits', group: 'women' },
  { id: 'dupatta', name: 'Dupatta & Scarf', mapTo: 'women|Dupattas', group: 'women' },
  { id: 'blouse', name: 'Blouse', mapTo: 'women|Blouses', group: 'women' },
  { id: 'panjabi', name: 'Panjabi', mapTo: 'men|Punjabi', group: 'men' },
  { id: 'menkurti', name: "Men's Kurti", mapTo: 'men|Kurtas', group: 'men' },
  { id: 'shirt', name: 'Shirt', mapTo: 'men|Shirts', group: 'men' },
  { id: 'tshirt', name: 'T-Shirt', mapTo: 'men|T-Shirts', group: 'men' },
  { id: 'jeans', name: 'Jeans', mapTo: 'men|Pants', group: 'men' },
  { id: 'menshoes', name: "Men's Shoes", mapTo: 'men|Shoes', group: 'men' },
  { id: 'watch', name: 'Watch', mapTo: 'men|Watches', group: 'men' },
  { id: 'sherwani', name: 'Sherwani', mapTo: 'men|Ethnic Wear', group: 'men' },
  { id: 'accessories', name: 'Fashion Accessories', mapTo: 'men|Wallets', group: 'accessories' },
  { id: 'kids', name: 'Kids Wear', mapTo: 'kids|Baby Wear', group: 'kids' },
  { id: 'babygirl', name: 'Baby Girl Dress', mapTo: 'kids|Girls Fashion', group: 'kids' },
  { id: 'babyboy', name: 'Baby Boy Dress', mapTo: 'kids|Boys Fashion', group: 'kids' },
  { id: 'kidspants', name: 'Kids Pants & Jeans', group: 'kids' },
  { id: 'kidsshoes', name: 'Kids Shoes', group: 'kids' },
  { id: 'kidsglasses', name: 'Kids Sunglasses', group: 'kids' },
  { id: 'kitchen', name: 'Viral Kitchen Gadgets', mapTo: 'kitchen|Viral Gadgets', group: 'kitchen' },
  { id: 'kcook', name: 'Cookware', mapTo: 'kitchen|Cookware', group: 'kitchen' },
  { id: 'kstorage', name: 'Kitchen Storage', mapTo: 'kitchen|Kitchen Storage', group: 'kitchen' },
  { id: 'ktools', name: 'Kitchen Tools', mapTo: 'kitchen|Kitchen Tools', group: 'kitchen' },
  { id: 'kapp', name: 'Home Appliances', mapTo: 'kitchen|Home Appliances', group: 'kitchen' },
  { id: 'kdecor', name: 'Home Decor', mapTo: 'kitchen|Home Decor', group: 'kitchen' },
  { id: 'kbed', name: 'Bedsheets', mapTo: 'kitchen|Bedsheets', group: 'kitchen' },
];

export const INITIAL_WHOLESALE_PRODUCTS: WholesaleProduct[] = [
  // Ladies Wear (All 14 categories with unique photos & realistic bulk lots)
  { id: 'wp-saree-1', name: 'Banarasi Zari Border Silk Saree Lot', price: 890, unit: 'piece', moq: 10, cat: 'saree', sub: 'Banarasi Silk', fabric: 'Katan Silk Blend', sizes: 'Free Size (6.3m with Blouse)', colors: 'Red, Maroon, Royal Blue, Gold', lead: '2–3 Days Dispatch', imgs: [withBase('/assets/zavra/look_1_sarees.jpg'), BRAND_IMAGES.heroCouture] },
  { id: 'wp-saree-2', name: 'Ivory Gold Tissue Zari Boutique Saree Lot', price: 1250, unit: 'piece', moq: 10, cat: 'saree', sub: 'Festive Tissue', fabric: 'Tissue Organza Silk', sizes: 'Free Size (6.3m)', colors: 'Ivory, Champagne, Peach', lead: '3–4 Days Dispatch', imgs: [BRAND_IMAGES.heroCouture, withBase('/assets/zavra/look_1_sarees.jpg')] },
  { id: 'wp-kurti-1', name: 'Lucknowi Chikankari Cotton Kurti Catalogue (Set of 8)', price: 540, unit: 'piece', moq: 16, cat: 'kurti', sub: 'Chikankari', fabric: '100% Pure Muslin Cotton', sizes: 'M, L, XL, XXL', colors: 'Ivory, Lavender, Mint, Rose', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.ladiesKurtiEditorial, withBase('/assets/zavra/look_0_kurtis.jpg')] },
  { id: 'wp-kurti-2', name: 'Royal Zari Embroidered Straight Kurti Pack', price: 480, unit: 'piece', moq: 20, cat: 'kurti', sub: 'Straight Kurti', fabric: 'Heavy Rayon Slub', sizes: 'S, M, L, XL, XXL', colors: 'Purple, Teal, Mustard, Wine', lead: '2 Days Dispatch', imgs: [withBase('/assets/zavra/look_0_kurtis.jpg'), withBase('/assets/zavra/look_6_kurtis.jpg')] },
  { id: 'wp-lehenga-1', name: 'Bridal Mirror-Work Zari Lehenga Choli Set', price: 2950, unit: 'set', moq: 5, cat: 'lehenga', sub: 'Bridal Lehenga', fabric: 'Velvet & Silk with Net Dupatta', sizes: 'Semi-Stitched Free Size (Up to 44)', colors: 'Crimson, Navy, Bottle Green', lead: '4–5 Days Dispatch', imgs: [withBase('/assets/zavra/look_3_lehengas.jpg'), withBase('/assets/zavra/hs_20_wedding_store.jpg')] },
  { id: 'wp-gown-1', name: 'Reception Georgette Zari Evening Gown Lot', price: 1450, unit: 'piece', moq: 8, cat: 'gown', sub: 'Evening Gown', fabric: 'Heavy Georgette with Crepe Lining', sizes: 'S, M, L, XL, XXL', colors: 'Maroon, Emerald, Midnight, Wine', lead: '3 Days Dispatch', imgs: [withBase('/assets/zavra/look_11_gowns.jpg'), withBase('/assets/zavra/look_8_gowns.jpg')] },
  { id: 'wp-western-1', name: 'Floral Resort Pleated Western Midi Dress Lot', price: 640, unit: 'piece', moq: 15, cat: 'westerndress', sub: 'Midi Dress', fabric: 'Soft Georgette Pleat', sizes: 'S, M, L, XL', colors: 'Coral, Cobalt, Lavender', lead: '2–3 Days Dispatch', imgs: [BRAND_IMAGES.womenWesternEditorial, withBase('/assets/zavra/look_15_western_dresses.jpg')] },
  { id: 'wp-maxi-1', name: 'Parisian Draped Silk-Satin Maxi Dress Bulk', price: 980, unit: 'piece', moq: 10, cat: 'maxi', sub: 'Satin Maxi', fabric: 'Japanese Satin Silk', sizes: 'S, M, L, XL', colors: 'Emerald, Champagne, Noir', lead: '3–4 Days Dispatch', imgs: [BRAND_IMAGES.westernCoutureEmerald, withBase('/assets/zavra/look_13_western_dresses.jpg')] },
  { id: 'wp-jumpsuit-1', name: 'Tailored Co-ord & Resort Jumpsuit Bundle', price: 590, unit: 'set', moq: 12, cat: 'jumpsuit', sub: 'Co-ord Set', fabric: 'Twill Crepe Blend', sizes: 'S, M, L, XL', colors: 'Olive, Ivory, Rust', lead: '2–3 Days Dispatch', imgs: [withBase('/assets/zavra/look_12_western_dresses.jpg'), withBase('/assets/zavra/look_16_western_dresses.jpg')] },
  { id: 'wp-tops-1', name: 'Export Boutique Summer Tops & Tunics Assortment', price: 320, unit: 'piece', moq: 25, cat: 'tops', sub: 'Tunic Tops', fabric: 'Combed Cotton Cambric', sizes: 'S, M, L, XL', colors: 'Mustard, White, Blush, Sky', lead: '2 Days Dispatch', imgs: [withBase('/assets/zavra/look_9_tops.jpg'), withBase('/assets/zavra/look_10_tops.jpg')] },
  { id: 'wp-kaftan-1', name: 'Piped Satin Kaftan & Loungewear Bulk Pack', price: 560, unit: 'set', moq: 15, cat: 'kaftan', sub: 'Lounge Kaftan', fabric: 'Modal Satin Silk', sizes: 'M, L, XL, XXL', colors: 'Emerald, Rose Pink, Navy', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.womenNightwearEmerald, BRAND_IMAGES.womenNightwearEditorial] },
  { id: 'wp-indowestern-1', name: 'Cape Drape Corset Indo-Western Boutique Set', price: 1850, unit: 'set', moq: 6, cat: 'indowestern', sub: 'Cape Gown', fabric: 'Raw Silk & Organza', sizes: 'S, M, L, XL', colors: 'Champagne Gold, Ivory, Rose', lead: '4 Days Dispatch', imgs: [BRAND_IMAGES.westernCoutureChampagne, BRAND_IMAGES.heroEvening] },
  { id: 'wp-anarkali-1', name: '3-Piece Flared Mirror-Work Anarkali Wholesale', price: 1180, unit: 'set', moq: 10, cat: 'anarkali', sub: '3-Piece Anarkali', fabric: 'Chanderi Silk Blend', sizes: 'M, L, XL, XXL', colors: 'Ivory, Rani Pink, Emerald', lead: '3 Days Dispatch', imgs: [withBase('/assets/zavra/hs_18_anarkalis.jpg'), withBase('/assets/zavra/look_2_kurtis.jpg')] },
  { id: 'wp-salwar-1', name: 'Festive Embroidered Salwar Suit & Dupatta Bulk', price: 850, unit: 'set', moq: 12, cat: 'salwar', sub: '3-Piece Suit', fabric: 'Cotton Silk with Banarasi Dupatta', sizes: 'M, L, XL, XXL', colors: 'Bottle Green, Yellow, Wine', lead: '2–3 Days Dispatch', imgs: [withBase('/assets/zavra/look_5_salwar_suits.jpg'), withBase('/assets/zavra/look_4_salwar_suits.jpg')] },
  { id: 'wp-dupatta-1', name: 'Gota Patti & Zari Border Silk Dupatta Carton', price: 240, unit: 'piece', moq: 30, cat: 'dupatta', sub: 'Festive Dupatta', fabric: 'Chiffon & Organza', sizes: '2.4 Meters Standard', colors: 'Assorted 10 Festive Colours', lead: '1–2 Days Dispatch', imgs: [withBase('/assets/zavra/look_4_salwar_suits.jpg'), withBase('/assets/zavra/look_5_salwar_suits.jpg')] },
  { id: 'wp-blouse-1', name: 'Readymade Heavy Zari Bridal Saree Blouse Lot', price: 420, unit: 'piece', moq: 20, cat: 'blouse', sub: 'Bridal Blouse', fabric: 'Banglori Silk with Phantom Padding', sizes: '34, 36, 38, 40, 42', colors: 'Maroon, Gold, Red, Black, Bottle Green', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.womenBlouseEditorial] },

  // Men's Wear (All 9 categories with unique matched photos)
  { id: 'wp-panjabi-1', name: 'Royal Velvet Waistcoat & Zari Panjabi Wholesale Set', price: 1150, unit: 'set', moq: 10, cat: 'panjabi', sub: 'Ceremonial Panjabi', fabric: 'Jacquard Silk Cotton', sizes: '38, 40, 42, 44', colors: 'Ivory & Black, Cream & Maroon', lead: '3 Days Dispatch', imgs: [BRAND_IMAGES.menPunjabiHeroBanner, BRAND_IMAGES.menKurtaPunjabi] },
  { id: 'wp-menkurti-1', name: 'Emerald Raw Silk Men’s Festive Kurta Bundle', price: 780, unit: 'piece', moq: 12, cat: 'menkurti', sub: 'Silk Kurta', fabric: 'Art Raw Silk', sizes: 'M, L, XL, XXL', colors: 'Emerald, Mustard, Ivory, Navy', lead: '2–3 Days Dispatch', imgs: [BRAND_IMAGES.menKurtaEmerald, BRAND_IMAGES.menKurtaPunjabi] },
  { id: 'wp-shirt-1', name: 'Pure Linen & Oxford Men’s Tailored Shirt Box (12 Pcs)', price: 520, unit: 'piece', moq: 24, cat: 'shirt', sub: 'Formal & Linen', fabric: '100% Linen Cotton Blend', sizes: 'M, L, XL, XXL', colors: 'Sky Blue, White, Navy, Charcoal', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.menShirtsEditorial] },
  { id: 'wp-tshirt-1', name: 'Supima Cotton Collar Polo & Crew T-Shirt Wholesale', price: 310, unit: 'piece', moq: 30, cat: 'tshirt', sub: 'Polo & Crew', fabric: '240 GSM Combed Supima Cotton', sizes: 'M, L, XL, XXL', colors: 'Royal Navy, White, Charcoal, Olive', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.menTshirtsEditorial] },
  { id: 'wp-jeans-1', name: 'Stretch Pleated Chinos & Slim Denim Jeans Lot', price: 620, unit: 'piece', moq: 20, cat: 'jeans', sub: 'Chinos & Denim', fabric: 'Lycra Stretch Twill & Denim', sizes: '28, 30, 32, 34, 36', colors: 'Sand, Indigo, Jet Black, Khaki', lead: '2–3 Days Dispatch', imgs: [BRAND_IMAGES.menPantsEditorial] },
  { id: 'wp-menshoes-1', name: 'Artisan Cognac Leather Loafers & White Sneakers Pair Lot', price: 950, unit: 'pair', moq: 12, cat: 'menshoes', sub: 'Loafers & Sneakers', fabric: 'Genuine Burnished Leather & Suede', sizes: 'UK 6 to UK 10 Assorted', colors: 'Cognac Brown, Crisp White', lead: '3–4 Days Dispatch', imgs: [BRAND_IMAGES.menShoesLoafersSolo] },
  { id: 'wp-watch-1', name: 'Executive Sapphire Chronograph Men’s Watch Box (10 Pcs)', price: 1190, unit: 'piece', moq: 10, cat: 'watch', sub: 'Chronograph', fabric: '316L Stainless Case & Leather Strap', sizes: '42mm Case Dial', colors: 'Champagne Gold, Steel Blue, Obsidian', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.menWatchesEditorial] },
  { id: 'wp-sherwani-1', name: 'Black Velvet & Bandhgala Groom Sherwani Lot', price: 2450, unit: 'set', moq: 5, cat: 'sherwani', sub: 'Bandhgala Sherwani', fabric: 'Italian Suiting & Jamawar', sizes: '38, 40, 42, 44', colors: 'Obsidian Black, Ivory, Maroon', lead: '4–5 Days Dispatch', imgs: [BRAND_IMAGES.mensAtelierEditorial, BRAND_IMAGES.menJacketsEditorial] },
  { id: 'wp-accessories-1', name: 'Full-Grain Leather Wallet, Braided Belt & Pocket Square Gift Kit', price: 460, unit: 'set', moq: 20, cat: 'accessories', sub: 'Men Gift Kit', fabric: 'Genuine Bridle Leather & Pure Silk', sizes: 'Universal Gift Box', colors: 'Saddle Brown, Espresso, Black', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.menAccessoriesWalletBelt] },

  // Kids & Baby (All 6 categories with unique matched photos)
  { id: 'wp-kids-1', name: 'Sibling Festive Kurta & Patiala Combo Pack (8 Pairs)', price: 540, unit: 'set', moq: 16, cat: 'kids', sub: 'Festive Kids', fabric: 'Breathable Mulmul Cotton', sizes: '2Y to 10Y Assorted', colors: 'Royal Blue, Coral, Mustard', lead: '2–3 Days Dispatch', imgs: [BRAND_IMAGES.babyKidsFestive] },
  { id: 'wp-babygirl-1', name: 'Boutique Coral Floral Twirl Baby Girl Dress Lot', price: 420, unit: 'piece', moq: 18, cat: 'babygirl', sub: 'Party Frock', fabric: 'Pure Cotton with Soft Lining', sizes: '1–2Y, 3–4Y, 5–6Y, 7–8Y', colors: 'Coral Pink, Peach, Lavender', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.babyGirlDressSolo] },
  { id: 'wp-babyboy-1', name: 'Sky-Blue Silk Kurta & Nehru Jacket Baby Boy Set', price: 490, unit: 'set', moq: 15, cat: 'babyboy', sub: 'Ethnic Set', fabric: 'Soft Silk Blend', sizes: '1–2Y, 3–4Y, 5–6Y', colors: 'Sky Blue, Cream, Mint', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.babyBoyKurtaSolo] },
  { id: 'wp-kidspants-1', name: 'Organic Indigo Denim & Cargo Joggers Kids Pack', price: 340, unit: 'piece', moq: 24, cat: 'kidspants', sub: 'Jeans & Joggers', fabric: 'Soft Enzyme-Washed Cotton Denim', sizes: '2Y to 12Y Assorted', colors: 'Indigo, Khaki Beige, Navy Stripes', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.kidsDenimPantsSolo] },
  { id: 'wp-kidsshoes-1', name: 'Pastel High-Top Sneakers & Soft Sole Baby Loafers Lot', price: 390, unit: 'pair', moq: 20, cat: 'kidsshoes', sub: 'Sneakers & Loafers', fabric: 'Breathable Canvas & Soft Sole', sizes: 'EU 19–30 Mixed Assortment', colors: 'Blush Pink, Mint, Sky Blue, Tan', lead: '2–3 Days Dispatch', imgs: [BRAND_IMAGES.kidsShoesGlassesSolo] },
  { id: 'wp-kidsglasses-1', name: 'UV400 Kids Sunglasses, Organic Toys & Muslin Care Kit', price: 290, unit: 'set', moq: 25, cat: 'kidsglasses', sub: 'Glasses & Toys', fabric: 'BPA-Free Beechwood & Polarized Frame', sizes: '0–8 Years Universal', colors: 'Pastel Assorted', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.babyToysNursery, BRAND_IMAGES.kidsShoesGlassesSolo] },

  // Kitchen & Home (All 7 categories including Viral Gadgets with distinct crisp photos)
  { id: 'wp-kitchen-1', name: 'Viral Mini Electric Garlic Chopper & 12-in-1 Dicer Carton', price: 380, unit: 'piece', moq: 20, cat: 'kitchen', sub: 'Viral Gadgets', fabric: 'ABS Food-Grade + 304 Stainless Blades', sizes: 'Standard Export Box', colors: 'Sage Green, White', lead: '1–2 Days Dispatch', imgs: [BRAND_IMAGES.kitchenViralSlicer, BRAND_IMAGES.kitchenViralRackBlender] },
  { id: 'wp-kcook-1', name: 'Hammered Copper & Enamel Cast Iron Dutch Oven Bulk', price: 1490, unit: 'set', moq: 10, cat: 'kcook', sub: 'Cast Iron & Copper', fabric: 'Heavy Cast Iron & Pure Copper Exterior', sizes: '3L & 5L Twin Pack', colors: 'Copper, Forest Green, Crimson', lead: '3 Days Dispatch', imgs: [BRAND_IMAGES.kitchenCookwareTools, BRAND_IMAGES.kitchenEquipmentModern] },
  { id: 'wp-kstorage-1', name: 'Borosilicate Airtight Pantry Jar & 360° Spice Organizer Lot', price: 590, unit: 'set', moq: 15, cat: 'kstorage', sub: 'Glass Canisters', fabric: 'High-Borosilicate Glass & Bamboo Lid', sizes: '12-Jar & 16-Jar Sets', colors: 'Clear Glass / Natural Bamboo', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.kitchenStorageJarsSolo, BRAND_IMAGES.kitchenViralRackBlender] },
  { id: 'wp-ktools-1', name: 'Damascus Steel 5-Piece Knife Block & Copper Utensil Lot', price: 890, unit: 'set', moq: 12, cat: 'ktools', sub: 'Chef Knives', fabric: 'Forged Japanese High-Carbon Steel', sizes: '5-Piece Walnut Block', colors: 'Walnut & Brushed Steel', lead: '2–3 Days Dispatch', imgs: [BRAND_IMAGES.kitchenToolsKnivesSolo] },
  { id: 'wp-kapp-1', name: 'Matte Cream Digital Air Fryer 5L & USB Smoothie Blender', price: 2150, unit: 'piece', moq: 8, cat: 'kapp', sub: 'Air Fryer & Blender', fabric: 'Matte BPA-Free Housing + Non-Stick Basket', sizes: '5 Litre / 220V-240V Export Plug', colors: 'Matte Cream, Obsidian Black', lead: '3–4 Days Dispatch', imgs: [BRAND_IMAGES.kitchenAppliancesFryer, BRAND_IMAGES.kitchenStorageAppliances] },
  { id: 'wp-kdecor-1', name: 'Minimalist Ceramic Vase Trio & Brass Taper Centrepiece Set', price: 620, unit: 'set', moq: 15, cat: 'kdecor', sub: 'Ceramic Accents', fabric: 'Hand-Fired Stoneware & Brass', sizes: '3-Vase Assorted Heights', colors: 'Ivory Cream, Sand Stone', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.kitchenDecorVasesSolo] },
  { id: 'wp-kbed-1', name: '400TC Egyptian Cotton Botanical King Bedsheet Bale (10 Sets)', price: 740, unit: 'set', moq: 15, cat: 'kbed', sub: 'King Bedsheets', fabric: '100% Combed Egyptian Cotton Sateen', sizes: 'King 108x108 in + 2 Pillow Covers', colors: 'Botanical Sage, Ivory Blush, Pearl', lead: '2 Days Dispatch', imgs: [BRAND_IMAGES.kitchenBeddingLuxurySolo] },
];

export const WHOLESALE_SECTIONS: {
  id: 'women' | 'men' | 'kids' | 'kitchen';
  label: string;
  catIds: string[];
}[] = [
  {
    id: 'women',
    label: 'Ladies Wear',
    catIds: [
      'kurti',
      'saree',
      'lehenga',
      'gown',
      'westerndress',
      'maxi',
      'jumpsuit',
      'tops',
      'kaftan',
      'indowestern',
      'anarkali',
      'salwar',
      'dupatta',
      'blouse',
    ],
  },
  {
    id: 'men',
    label: "Men's Wear",
    catIds: [
      'panjabi',
      'menkurti',
      'shirt',
      'tshirt',
      'jeans',
      'menshoes',
      'watch',
      'sherwani',
      'accessories',
    ],
  },
  {
    id: 'kids',
    label: 'Kids & Baby',
    catIds: ['kids', 'babygirl', 'babyboy', 'kidspants', 'kidsshoes', 'kidsglasses'],
  },
  {
    id: 'kitchen',
    label: 'Kitchen & Home',
    catIds: ['kitchen', 'kcook', 'kstorage', 'ktools', 'kapp', 'kdecor', 'kbed'],
  },
];

export const WHOLESALE_COUNTRIES: [string, string][] = [
  ['🇧🇩', 'Bangladesh'],
  ['🇳🇵', 'Nepal'],
  ['🇧🇹', 'Bhutan'],
  ['🇯🇵', 'Japan'],
  ['🇺🇸', 'USA'],
  ['🇪🇺', 'Europe'],
  ['🇦🇪', 'Dubai / UAE'],
  ['🇲🇾', 'Malaysia'],
  ['🇸🇦', 'Saudi Arabia'],
  ['🇶🇦', 'Qatar'],
  ['🌍', 'Other Gulf countries'],
];

export const POLICY_PAGES: Record<string, { title: string; sections: { heading: string; bullets?: string[]; body?: string }[] }> = {
  'about-us': {
    title: 'About Maison ZAVRA',
    sections: [
      {
        heading: 'International Couture & Craftsmanship',
        body: 'ZAVRA (www.zavra.in) is an international fashion house uniting heritage Indian handloom weaving, fine zari embroidery, and contemporary silhouettes for global wardrobes across India, UAE, Europe, North America, and Asia-Pacific.',
      },
      {
        heading: 'Our Divisions',
        bullets: [
          'Ladies Atelier: Banarasi sarees, hand-embroidered kurtis, bridal lehengas, evening gowns, and bespoke unstitched dress materials.',
          'Menswear Tailoring: Structured bandhgalas, panjabis, fine cotton shirts, and accessories.',
          'Bulk & Wholesale Atelier: Dedicated B2B boutique supply with global freight logistics and minimum order flexibility.',
        ],
      },
    ],
  },
  'shipping-delivery': {
    title: 'Shipping & Global Delivery',
    sections: [
      {
        heading: 'Pan-India & Worldwide Dispatch',
        bullets: [
          'Pan-India standard shipping is ₹100; complimentary delivery & Cash on Delivery on orders of ₹2,999 and above.',
          'Metropolitan cities receive parcels within 3–5 business days; remote destinations within 5–8 business days.',
          'International express air courier available to USA, UK, Europe, UAE, Saudi Arabia, Qatar, Bangladesh, Nepal, Malaysia, and Japan.',
        ],
      },
    ],
  },
  'returns-refunds-exchange': {
    title: 'Returns, Refunds & Exchange',
    sections: [
      {
        heading: '7-Day Atelier Return Policy',
        bullets: [
          'Request a return or size exchange within 7 days of delivery.',
          'Garments must be unworn with original atelier tags and packaging intact.',
          'For damaged or incorrect items, report within 48 hours of receipt with unboxing photos.',
        ],
      },
    ],
  },
  'payment-policy': {
    title: 'Payment Policy',
    sections: [
      {
        heading: 'Accepted Payment Methods',
        bullets: [
          'Cash on Delivery (COD): Available across India, complimentary on orders of ₹2,999 and above.',
          'International Orders: Wire transfer, UPI/RuPay international cards, and concierge WhatsApp invoice checkout.',
        ],
      },
    ],
  },
  'terms-conditions': {
    title: 'Terms & Conditions',
    sections: [
      {
        heading: 'Terms of Service',
        body: 'By placing an order with ZAVRA (www.zavra.in), you agree to our pricing, authenticity, and dispatch policies. Handloom weaves and artisan embroidery naturally carry subtle artisanal variations.',
      },
    ],
  },
  'product-policy': {
    title: 'Product & Craftsmanship Policy',
    sections: [
      {
        heading: 'Artisanal Authenticity',
        bullets: [
          'All photographs reflect true garment detailing under studio daylight; slight tonal variations may occur across displays.',
          'Handwoven silk, chikankari, and zari pieces require dry cleaning or gentle cold care as marked.',
        ],
      },
    ],
  },
  'privacy-policy': {
    title: 'Privacy Policy & Tracking Disclosure',
    sections: [
      {
        heading: 'Data Protection & Order Fulfillment',
        body: 'We collect only the contact and delivery details necessary to fulfill your orders securely via Firebase and courier partners. Your bag and wishlist stay saved locally for convenience.',
      },
      {
        heading: 'Meta Pixel, Conversions API (CAPI) & Ad Attribution',
        bullets: [
          'When you accept marketing cookies, ZAVRA uses Meta Pixel and server-side Conversions API (CAPI) to measure PageView, ViewContent, Search, AddToCart, InitiateCheckout, AddPaymentInfo, and Purchase events in INR.',
          'All customer contact fields sent via server-side CAPI are cryptographically hashed (SHA-256) prior to transmission and paired with unique event IDs to prevent duplicate reporting.',
          'Campaign UTM parameters (utm_source, utm_medium, utm_campaign) are stored locally in your browser to understand which lookbooks and ads helped you discover ZAVRA.',
          'You may choose Essential Only at any time via the Cookie & Ad Preferences prompt to disable non-essential marketing pixels.',
        ],
      },
    ],
  },
  faqs: {
    title: 'Frequently Asked Questions',
    sections: [
      {
        heading: 'Orders & Delivery',
        bullets: [
          'Where does ZAVRA ship? Across all Indian pin codes and worldwide to USA, Europe, Gulf nations, and Asia.',
          'When is Cash on Delivery free? On all domestic orders of ₹2,999 and above.',
          'How do I place a wholesale order? Visit the Bulk & Wholesale page, choose your category or quantity, or message our wholesale desk directly on WhatsApp.',
        ],
      },
    ],
  },
  'international-shopping-payments': {
    title: 'International Shopping & Payments',
    sections: [
      {
        heading: 'Global Concierge Delivery',
        body: 'ZAVRA ships internationally to the USA, UK, Europe, UAE, Saudi Arabia, Qatar, Bangladesh, Nepal, Bhutan, Japan, and Malaysia. Switch currency at the top bar to view estimates in USD, EUR, GBP, AED, and more.',
      },
    ],
  },
  'track-order': {
    title: 'Track Your Order',
    sections: [
      {
        heading: 'Order Concierge',
        body: 'After placing an order, you receive an order reference code (e.g., ZV...). Contact our concierge via WhatsApp with your Order ID for live courier tracking updates.',
      },
    ],
  },
  'contact-us': {
    title: 'Client Concierge & Contact',
    sections: [
      {
        heading: 'Direct Atelier Desk',
        bullets: [
          `Website: ${BIZ.domainDisplay}`,
          `Email: ${BIZ.email}`,
          `WhatsApp & Phone: ${BIZ.phones.join(' · ')}`,
        ],
      },
    ],
  },
  'sell-on-zavra': {
    title: 'Partner With ZAVRA',
    sections: [
      {
        heading: 'Artisan & Brand Partnerships',
        body: 'Designers, heritage weavers, and boutique manufacturers can apply to showcase curated collections on ZAVRA.',
      },
    ],
  },
  'bulk-wholesale-orders': {
    title: 'Bulk & Wholesale Terms',
    sections: [
      {
        heading: 'B2B Trade & Export Supply',
        bullets: [
          'Factory-direct wholesale rates across Ladies Wear, Men’s Wear, Kids & Baby, and Kitchen & Home categories.',
          'Dedicated MOQ options and air/sea dispatch across India and 11+ international destinations.',
          'Visit the Bulk & Wholesale Portal or message our trade desk directly on WhatsApp for custom quotes.',
        ],
      },
    ],
  },
};
