// =====================================================================================
//  PRODUCTS AND PRICES - this is the ONLY file you edit to change prices or add products.
//  The home page, the "See all" pages, the product page and the people pages all read it.
//
//  CHANGE A PRICE     edit the  p:  number   (p: 760 means R760).
//                     p: on a category line below = the price for everything in it.
//                     p: on one tee / accessory   = that item's own price.
//                     was: 950  adds a crossed-out old price.
//  ADD A TEE          copy one line in TEES, change n: (name) and the photo names.
//                     { n: 'new name', p: 760, v: [{ a: 'front.jpg', b: 'back.jpg' }] }
//                     colours: v: [{ c: 'B', a: 'x_B.jpg' }, { c: 'W', a: 'x_W.jpg' }]   (B = black, W = white)
//  ADD AN ACCESSORY   copy one line in ACCESSORIES. For named colours use  cn: 'Pink', hex: '#dba5a2'.
//  PHOTOS             put the picture files in the photos/ folder, then write their names here.
//
//  After a price change (or a new item with its own price), open  prices.html  on your computer,
//  copy the SQL it shows and run it once in Supabase > SQL Editor. That keeps the checkout in step.
// =====================================================================================

const P = {
    tee: { n: 'Pirara Logo Print Oversized', p: 760, was: 950 },
    hoodie: { n: 'Oversized hoodie', p: 0 },
    hat: { n: 'Bucket hat', p: 700 }
};

const SIZES = ['S', 'M', 'L', 'XL'];

const TEES = [
    { n: 'chelete', p: 760, v: [{ a: 'tee1_front.jpg', b: 'tee1-back.jpg' }] },
    { n: 'ka lezaza', p: 760, v: [{ a: 'tee2-front.jpg', b: 'tee2-back.jpg' }] },
    { n: 'chomi tsa bahumi', p: 760, v: [{ c: 'B', a: 'tee3-back_B.jpg' }, { c: 'W', a: 'tee3-back_W.jpg' }] },
    { n: 'tee 4', v: [{ c: 'B', a: 'tee4-back_B.jpg' }, { c: 'W', a: 'tee4-back_W.jpg' }] },
    { n: 'strata ke office', p: 760, v: [{ a: 'tee5-front.jpg', b: 'tee5-back.jpg' }] },
    { n: 'manyikinyoso', p: 760, v: [{ c: 'B', a: 'tee6-front_B.jpg', b: 'tee6-back_B.jpg' }, { c: 'W', a: 'tee6-back_W.jpg' }] },
    { n: 'ditlo namela runx', p: 760, v: [{ a: 'tee8-front.jpg', b: 'tee8-back.jpg' }] },
    { n: 'kota gaena kotana', p: 760, v: [{ c: 'B', a: 'tee9-front_B.jpg', b: 'tee9-back_B.jpg' }, { c: 'W', a: 'tee9-front_W.jpg', b: 'tee9-back_W.jpg' }] },
    { n: 'ke chopper bonice', p: 760, v: [{ a: 'tee10-front.jpg', b: 'tee10-back.jpg' }] },
    { n: 'jacaranda city', p: 780, v: [{ a: 'tee11-front.jpg', b: 'tee11-back.jpg' }] },
    { n: 'mkhwanazi x motjeka', p: 760, v: [{ c: 'B', a: 'tee12-front_B.jpg' }, { c: 'W', a: 'tee12-front_W.jpg', b: 'tee12-back_W.jpg' }] },
    { n: 'thapelo di landile', p: 760, v: [{ c: 'B', a: 'tee13-front_B.jpg', b: 'tee13-back_B.jpg' }, { c: 'W', a: 'tee13-front_W.jpg', b: 'tee13-back_W.jpg' }] },
    { n: 'se palletse maspala', p: 760, v: [{ a: 'tee14-front.jpg' }] },
    { n: 'tooluse tsa strata', p: 700, v: [{ a: 'tee15-front.jpg' }] },
    { n: 'tseyere ka legeja', p: 760, v: [{ a: 'tee16-back.jpg' }] },
    { n: 'bosso ya dibosso', p: 760, v: [{ a: 'tee17-front.jpg' }] },
    { n: '2 lefatshe', p: 760, v: [{ a: 'tee18-back.jpg' }] },
    { n: 'chipi nthwe boima', p: 760, v: [{ c: 'W', a: 'tee19-front_W.jpg' }, { c: 'pink', cn: 'Pink', hex: '#ec4f9a', a: 'tee19-front_P.jpg' }] },
    { n: 'issa country', p: 760, v: [{ a: 'tee20-front.jpg' }] }
];

const ACCESSORIES = [
    { n: 'Bucket hat', v: [
        { c: 'tan', cn: 'Tan', hex: '#d9bf9b', a: 'hat1.jpg' },
        { c: 'beige', cn: 'Beige', hex: '#eadbb8', a: 'hat2.jpg' }] },
    { n: 'Suede cap', p: 650, v: [
        { c: 'mustard', cn: 'Mustard', hex: '#d9a21b', a: 'cap1-front.jpg', b: 'cap1-side.jpg' },
        { c: 'brown', cn: 'Brown', hex: '#a9582f', a: 'cap2.jpg' }] },
    { n: 'Sunglasses', v: [{ a: 'sunglasses1.jpg' }] }
];

// Photos that slide on the "Shop by category" tiles on the home page (files in photos/)
const TILE_PHOTOS = {
    tee: ['tile-tee-01.jpg','tile-tee-02.jpg','tile-tee-03.jpg','tile-tee-04.jpg','tile-tee-05.jpg','tile-tee-06.jpg','tile-tee-07.jpg','tile-tee-08.jpg','tile-tee-09.jpg','tile-tee-10.jpg','tile-tee-11.jpg','tile-tee-12.jpg','tile-tee-13.jpg','tile-tee-14.jpg','tile-tee-15.jpg'],
    hat: ['hat1.jpg', 'hat2.jpg', 'hat3.jpg', 'cap1-front.jpg', 'cap1-side.jpg', 'cap2.jpg', 'sunglasses1.jpg']
    // hoodie: [ ...add hoodie photos here and that tile will slide too... ]
};
const TILE_SECONDS = 3.5;   // seconds each photo stays before every tile slides on
