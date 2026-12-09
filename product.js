// Product data shared by index.html and product.html
const P = {
    tee: { n: 'Pirara Logo Print Oversized', p: 760, was: 950 },
    hoodie: { n: 'Oversized hoodie', p: 850 },
    hat: { n: 'Bucket hat', p: 280 }
};

// Sizes shown on the product page
const SIZES = ['S', 'M', 'L', 'XL'];

// Each tee: n = name, d = description (optional), v = photos/colours
const TEES = [
    { n: 'chelete', v: [{ a: 'tee1_front.jpg', b: 'tee1-back.jpg' }] },
    { n: 'ka lezaza', v: [{ a: 'tee2-front.jpg', b: 'tee2-back.jpg' }] },
    { n: 'chomi tsa bahumi', v: [{ c: 'B', a: 'tee3-back_B.jpg' }, { c: 'W', a: 'tee3-back_W.jpg' }] },
    { n: 'tee 4', v: [{ c: 'B', a: 'tee4-back_B.jpg' }, { c: 'W', a: 'tee4-back_W.jpg' }] },
    { n: 'strata ke office', v: [{ a: 'tee5-front.jpg', b: 'tee5-back.jpg' }] },
    { n: 'manyikinyoso', v: [{ c: 'B', a: 'tee6-front_B.jpg', b: 'tee6-back_B.jpg' }, { c: 'W', a: 'tee6-back_W.jpg' }] },
    { n: 'ditlo namela runx', v: [{ a: 'tee8-front.jpg', b: 'tee8-back.jpg' }] },
    { n: 'kota gaena kotana', v: [{ c: 'B', a: 'tee9-front_B.jpg', b: 'tee9-back_B.jpg' }, { c: 'W', a: 'tee9-front_W.jpg', b: 'tee9-back_W.jpg' }] },
    { n: 'ke chopper bonice', v: [{ a: 'tee10-front.jpg', b: 'tee10-back.jpg' }] },
    { n: 'jacaranda city', v: [{ a: 'tee11-front.jpg', b: 'tee11-back.jpg' }] },
    { n: 'mkhwanazi x motjeka', v: [{ c: 'B', a: 'tee12-front_B.jpg' }, { c: 'W', a: 'tee12-front_W.jpg', b: 'tee12-back_W.jpg' }] },
    { n: 'thapelo di landile', v: [{ c: 'B', a: 'tee13-front_B.jpg', b: 'tee13-back_B.jpg' }, { c: 'W', a: 'tee13-front_W.jpg', b: 'tee13-back_W.jpg' }] }
];

// Accessories (bucket hats, caps, sunglasses): n = name, v = photos (a = main, b = second)
const ACCESSORIES = [
    { n: 'Bucket hat - tan', v: [{ a: 'hat1.jpg' }] },
    { n: 'Bucket hat - beige', v: [{ a: 'hat2.jpg' }] },
    { n: 'Bucket hat - pink', v: [{ a: 'hat3.jpg' }] },
    { n: 'Suede cap - mustard', v: [{ a: 'cap1-front.jpg', b: 'cap1-side.jpg' }] },
    { n: 'Suede cap - brown', v: [{ a: 'cap2.jpg' }] },
    { n: 'Sunglasses', v: [{ a: 'sunglasses1.jpg' }] }
];
