// Meet the data: open the nine real files, tap any column to learn what it means, then find which file knows what.
import { h, P, btn, fmt, svg } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

// file: [plain name, what one line is, file name on disk, { column: what it means }]
export const FILES = {
  orders: ['Orders', 'One line for each order: when it was bought, sent and delivered.', 'olist_orders_dataset.csv', {
    order_id: 'The order’s own number. It’s long so that no two orders ever share one.', customer_id: 'Points to a line in the Customers file. That’s how we find out who bought it.', order_status: 'Where the order is now: shipped, delivered, canceled…',
    order_purchase_timestamp: 'The moment the customer pressed “buy”.', order_approved_at: 'The moment the payment went through.', order_delivered_carrier_date: 'The moment the shop handed the parcel to the delivery company.', order_delivered_customer_date: 'The moment the parcel arrived.', order_estimated_delivery_date: 'The day the shop promised. Compare it with the arrival and you know if it was late.' }],
  customers: ['Customers', 'One line for each order’s buyer, and where they live. No names: the shop removed them.', 'olist_customers_dataset.csv', {
    customer_id: 'A new number for every order, even if the same person buys twice. A famous trap in this data!', customer_unique_id: 'The real person. This one stays the same each time they come back.', customer_zip_code_prefix: 'The first five digits of the zip code.', customer_city: 'The customer’s town.', customer_state: 'Two letters for the state. BA is Bahia, SP is São Paulo.' }],
  order_items: ['Items', 'One line for each thing in the box. Two things in one order means two lines.', 'olist_order_items_dataset.csv', {
    order_id: 'Which order this thing belongs to.', order_item_id: 'First thing in the box, second thing, and so on.', product_id: 'Points to the Products file.', seller_id: 'Points to the Sellers file. Olist is a marketplace, so many small shops sell on it.', shipping_limit_date: 'The seller’s deadline for posting it.', price: 'What it cost, in Brazilian reais (R$).', freight_value: 'The delivery fee.' }],
  order_payments: ['Payments', 'One line for each payment. Some people split an order over two cards.', 'olist_order_payments_dataset.csv', {
    order_id: 'Which order was paid for.', payment_sequential: 'First payment, second payment, and so on.', payment_type: 'Card, voucher, or boleto: a slip you pay at a bank or a shop, very common in Brazil.', payment_installments: 'How many monthly parts it was split into.', payment_value: 'How much was paid.' }],
  order_reviews: ['Reviews', 'One line for each review: the stars and the comment.', 'olist_order_reviews_dataset.csv', {
    review_id: 'The review’s own number.', order_id: 'Which order it’s about.', review_score: 'The stars, from 1 to 5. This is the number the whole project tries to explain.', review_comment_title: 'A title, if the customer wrote one. Most didn’t.', review_comment_message: 'What the customer wrote, in Portuguese.', review_creation_date: 'The day the shop asked for a review.', review_answer_timestamp: 'The moment the customer answered.' }],
  products: ['Products', 'One line for each product: its kind, size and weight. No product names.', 'olist_products_dataset.csv', {
    product_id: 'The product’s own number.', product_category_name: 'What kind of thing it is, in Portuguese.', product_name_lenght: 'How many letters are in the product’s name. The spelling mistake in “lenght” is really in the file.', product_description_lenght: 'How many letters are in its description.', product_photos_qty: 'How many photos the shop page has.', product_weight_g: 'Weight in grams.', product_length_cm: 'Length in centimetres.', product_height_cm: 'Height in centimetres.', product_width_cm: 'Width in centimetres.' }],
  sellers: ['Sellers', 'One line for each small shop that sells on Olist.', 'olist_sellers_dataset.csv', {
    seller_id: 'The seller’s own number.', seller_zip_code_prefix: 'The first five digits of their zip code.', seller_city: 'Their town, typed by hand. Look at the first one: somebody typed an email address!', seller_state: 'Two letters for the state.' }],
  geolocation: ['Map points', 'GPS points for each zip code, so we can work out how far a parcel travels.', 'olist_geolocation_dataset.csv', {
    geolocation_zip_code_prefix: 'The first five digits of the zip code.', geolocation_lat: 'How far north or south it is.', geolocation_lng: 'How far east or west it is.', geolocation_city: 'The town.', geolocation_state: 'Two letters for the state.' }],
  product_category_translation: ['Translations', 'A tiny dictionary: product kinds in Portuguese and in English.', 'product_category_name_translation.csv', {
    product_category_name: 'The Portuguese name.', product_category_name_english: 'The same thing in English.' }],
};
const ENGLISH = ['“My purchase still hasn’t arrived. They don’t respect the delivery deadline, they don’t answer me. A total lack of respect.”', '“I haven’t received the product yet.”', '“You need to be responsible.”', '“The product came as described.”', '“The shop said it was out of stock, three weeks after I ordered, and simply cancelled it!”'];
const SEE = { customer_id: 'customers', product_id: 'products', seller_id: 'sellers', order_id: 'orders', product_category_name: 'product_category_translation', customer_zip_code_prefix: 'geolocation', seller_zip_code_prefix: 'geolocation' };
const isId = (v) => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v), short = (v) => (isId(v) ? `${v.slice(0, 6)}…` : v);

const icon = (k) => {
  const s = svg('svg', { viewBox: '0 0 34 34', width: 34, height: 34, 'aria-hidden': 'true' }), I = { fill: 'none', stroke: '#111a22', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  const d = { orders: 'M5 10h24v18H5zM5 10l4-5h16l4 5M14 10v7h6v-7', customers: 'M17 16a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM6 29a11 9 0 0 1 22 0z', order_items: 'M4 14h12v13H4zM18 6h12v21H18zM4 20h12M18 13h12', order_payments: 'M4 8h26v18H4zM4 14h26M8 21h7', order_reviews: 'M17 4l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z', products: 'M17 4l12 6v14l-12 6-12-6V10zM5 10l12 6 12-6M17 16v14', sellers: 'M5 14v15h24V14M3 14l4-9h20l4 9zM13 29v-9h8v9', geolocation: 'M17 30s10-10 10-17a10 10 0 0 0-20 0c0 7 10 17 10 17zM17 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', product_category_translation: 'M4 6h16v12H4zM14 18h16v11H14zM8 12h8M18 24h8' }[k];
  svg('path', { d, ...I }, s); return s;
};
const tile = (k, total, onclick) => h('button', { type: 'button', class: 'file', 'data-file': k, onclick }, icon(k), h('b', { text: FILES[k][0] }), total != null && h('span', { text: `${fmt.int(total)} lines` }));

export function explorer(files) {
  const keys = Object.keys(FILES), opened = new Set(); let cur = 'orders', col = null, raw = false;
  const tiles = keys.map((k) => tile(k, files[k].rows_total, () => { cur = k; col = null; draw(); })), left = h('span', { class: 'small muted' }), view = h('div', { class: 'panel stack', role: 'region', 'aria-label': 'The open file' });
  const rowsOf = (k) => files[k].rows.filter((r, i, a) => a.findIndex((q) => q.join() === r.join()) === i);
  function draw() {
    opened.add(cur); tiles.forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.file === cur)); b.classList.toggle('seen', opened.has(b.dataset.file)); });
    left.textContent = opened.size < 9 ? `You’ve opened ${opened.size} of 9` : 'You’ve opened all nine';
    const [name, what, file, means] = FILES[cur], { cols, rows_total } = files[cur], rows = rowsOf(cur), note = h('div', { class: 'colnote', role: 'status' });
    const sw = [['Easy view', false], ['How the file really looks', true]].map(([t, v]) => { const b = btn(t, () => { raw = v; draw(); }, 'slim'); b.setAttribute('aria-pressed', String(raw === v)); return b; });
    const pick = (c) => {
      col = c; const i = cols.indexOf(c), v = rows[0][i], to = SEE[c] && SEE[c] !== cur ? SEE[c] : null;
      body.querySelectorAll('[data-c]').forEach((e) => e.classList.toggle('on', e.dataset.c === c));
      note.replaceChildren(h('b', { class: 'mono', text: c }), P(means[c]), P(`In our row: ${v == null ? 'nothing was filled in.' : `\`${short(v)}\``}`, 'small'), c === 'review_comment_message' ? P(`In English: ${ENGLISH[0]}`, 'small') : '', to ? btn(`Follow it to ${FILES[to][0]}`, () => { cur = to; col = null; draw(); }, 'slim') : '');
    };
    const body = raw ? h('div', { class: 'scroller', tabindex: 0, role: 'region', 'aria-label': 'Raw file' }, h('pre', { class: 'rawfile' }, [cols, ...rows].map((r, i) => h('div', { class: i === 1 ? 'hot' : null, text: r.map((v) => v ?? '').join(',') }))))
      : h('div', { class: 'scroller', tabindex: 0, role: 'region', 'aria-label': name }, h('table', { class: 'data pickable', style: '--c:var(--raw)' }, h('thead', {}, h('tr', {}, cols.map((c) => h('th', { 'data-c': c }, h('button', { type: 'button', text: c, onclick: () => pick(c) }))))), h('tbody', {}, rows.map((r, ri) => h('tr', { class: ri === 0 ? 'hot' : null }, r.map((v, i) => h('td', { 'data-c': cols[i], class: v == null ? 'none' : null, text: v == null ? 'empty' : short(v), onclick: () => pick(cols[i]) })))))));
    view.replaceChildren(h('div', { style: 'display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;align-items:center' }, h('div', {}, h('h3', { text: name }), h('span', { class: 'mono small muted', text: file })), h('div', { class: 'row' }, sw)), P(what), body,
      h('p', { class: 'small muted', text: `${rows.length} real lines out of ${fmt.int(rows_total)}. ${cur === 'geolocation' || cur === 'product_category_translation' ? 'Yellow belongs to our late order.' : 'Yellow is our late order.'}${raw ? ' Commas separate the columns. Two commas in a row mean nothing was filled in.' : ''}` }));
    if (!raw) { view.append(note); if (col) pick(col); else note.replaceChildren(h('p', { text: 'Tap any column to find out what it means.' })); }
  }
  draw();
  return h('div', { class: 'stack' }, h('div', { class: 'files' }, tiles), left, view);
}

const ASK = [
  ['How many stars did the customer give?', ['order_reviews'], 'Reviews holds the stars and the comments.'],
  ['Did the parcel arrive after the promised day?', ['orders'], 'Orders holds both dates: promised and arrived.'],
  ['Did they pay by card?', ['order_payments'], 'Payments knows how, and how much.'],
  ['How heavy is the thing they bought?', ['products'], 'Products knows the size and the weight.'],
  ['Which town does the customer live in?', ['customers'], 'Customers knows the town, but not the name.'],
  ['What was the delivery fee for each thing in the box?', ['order_items'], 'Items has one line per thing, with its price and its delivery fee.'],
  ['The big one: do late orders get fewer stars? You need **two** files.', ['orders', 'order_reviews'], 'Orders knows what was late. Reviews knows the stars. The answer only appears when you put them together.'],
];
export function whichFile() {
  return game({ id: 'start-2', title: 'Which file knows?', how: 'Someone asks a question. **Tap the file that has the answer.** Stuck? Open the files above and look inside.',
    start({ body, finish }) {
      let i = 0, slips = 0, got = [];
      const hud = h('div', { class: 'hud' }), q = h('h3', { style: 'margin-bottom:12px' }), msg = line(), more = h('div', { style: 'margin-top:10px' });
      const tiles = Object.keys(FILES).map((k) => tile(k, null, () => {
        const [, want, why] = ASK[i], b = tiles.find((x) => x.dataset.file === k);
        if (got.includes(k)) return;
        if (!want.includes(k)) { slips++; shake(b); msg.set(`${FILES[k][0]}? ${FILES[k][1]} Not this.`, 'bad'); show(); return; }
        got.push(k); b.classList.add('right');
        if (got.length < want.length) { msg.set(`Yes, ${FILES[k][0]} is one of them. Which other one?`, 'good'); return; }
        tiles.forEach((x) => { x.disabled = true; }); msg.set(`Yes. ${why}`, 'good');
        more.replaceChildren(btn(i < ASK.length - 1 ? 'Next question' : 'Finish', () => { if (++i < ASK.length) next(); else finish(slips === 0 ? 3 : slips <= 3 ? 2 : 1, slips ? `You know your way around, with ${slips} wrong turn${slips === 1 ? '' : 's'}` : 'You know your way around these files', 'Each file knows one part of the story. The hard questions need several files at once, joined by their id numbers. That’s exactly what this project builds.'); }, 'go')); more.firstChild.focus({ preventScroll: true });
      }));
      const show = () => hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/${ASK.length}` }), 'questions'), h('span', {}, h('b', { text: slips }), slips === 1 ? 'wrong turn' : 'wrong turns'));
      const next = () => { got = []; show(); q.replaceChildren(...P(ASK[i][0]).childNodes); msg.set(''); more.replaceChildren(); tiles.forEach((b) => { b.disabled = false; b.classList.remove('right'); }); };
      body.append(hud, q, h('div', { class: 'files' }, tiles), msg.el, more); next();
    } });
}
