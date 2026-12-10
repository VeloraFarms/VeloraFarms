# E-commerce Responsive Guidelines (Product Cards, Stat Cards, Grids)

`RESPONSIVE_GUIDELINES.md` ke saath use karo. Yeh file sirf e-commerce UI ke liye hai: product grid, product card, stat cards, filters, cart.

---

## 1. Product Grid: Column Rules

| Screen                      | Width        | Columns |
|-----------------------------|--------------|---------|
| Mobile                      | < 640px      | **2**   |
| Tablet                      | 640–1023px   | **3**   |
| Laptop / Desktop            | 1024px+      | **4**   |
| Widescreen / 4K (1920px+)   | 1920px+      | **4** (container bada, columns same) |

Rules:
1. **Mobile pe hamesha 2 columns** (1 column nahi). Gap chhota: `0.75rem`.
2. **Laptop se widescreen tak hamesha 4 columns.** Widescreen pe 5-6 mat karo, sirf container ki max-width thodi badhao (1680px), taaki cards bade aur clear dikhein.
3. Tablet pe 3 columns beech ka smooth step hai. Agar sirf 2 aur 4 chahiye to `md` pe 4 kar do.
4. **Grid mein hamesha `minmax(0, 1fr)` use karo**, nahi to lambe product name ya image cards ko bahar phaila dete hain.
5. Sab cards ki height barabar dikhe (`h-full` + flex column).

### CSS

```css
.product-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));   /* mobile: 2 */
  gap: 0.75rem;
}

@media (min-width: 640px) {
  .product-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr)); /* tablet: 3 */
    gap: 1rem;
  }
}

@media (min-width: 1024px) {
  .product-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr)); /* laptop+: 4 */
    gap: clamp(1rem, 1.5vw, 2rem);
  }
}
/* 1920px+ pe columns 4 hi rahenge; container 1680px tak badhta hai */
```

### Tailwind

```jsx
<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
  {products.map(p => <ProductCard key={p.id} product={p} />)}
</div>
```

---

## 2. Product Card Design

### Rules
1. **Image ka ratio fix rakho** (`aspect-[3/4]` fashion/streetwear ke liye, `aspect-square` baaki products ke liye). Isse saare cards align rehte hain aur layout shift nahi hota.
2. **Image crop na ho:** product photo ke liye `object-cover` + `object-position` ya poora dikhana ho to `object-contain` with light bg. Product ka important hissa (print, logo, chehra) kata nahi hona chahiye.
3. **Title max 2 lines** (`line-clamp-2`), price hamesha ek line mein, kabhi wrap nahi.
4. Text sizes mobile pe bhi padhne layak: title `14px+`, price `15–16px+` (bold), discount/MRP `12px+`.
5. **Mobile cards pe padding kam** (`0.5–0.75rem`), desktop pe zyada (`1rem`).
6. **Add to Cart / Wishlist button tap-friendly**: minimum `44px` height. Mobile pe full-width button ya sirf icon.
7. Badges (Sale, New, % OFF) image ke upar corner mein, chhote par readable.
8. Hover effects (zoom, quick view) sirf `@media (hover: hover)` mein, taaki mobile pe atke nahi.

### Card component (Tailwind)

```jsx
function ProductCard({ product }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border bg-white">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-100">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover object-center transition-transform duration-300 hover:scale-105"
        />
        {product.discount && (
          <span className="absolute left-2 top-2 rounded bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
            {product.discount}% OFF
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2 sm:p-3 lg:p-4">
        <h3 className="line-clamp-2 text-sm font-medium text-gray-900 sm:text-base">
          {product.name}
        </h3>

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-bold text-gray-900 sm:text-lg">₹{product.price}</span>
          {product.mrp > product.price && (
            <span className="text-xs text-gray-500 line-through sm:text-sm">₹{product.mrp}</span>
          )}
        </div>

        <button className="mt-2 h-11 w-full rounded-lg bg-black text-sm font-semibold text-white">
          Add to Cart
        </button>
      </div>
    </article>
  );
}
```

`sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"` grid ke columns se match karta hai, isse sahi size ki image load hoti hai (widescreen pe blurry nahi, mobile pe heavy nahi).

---

## 3. Stat Cards (Dashboard / Admin Panel)

Stat cards (Total Orders, Revenue, Customers, Pending, etc.) **mobile pe bhi grid mein rahein, ek ke neeche ek lambi list nahi.**

| Screen          | Columns |
|-----------------|---------|
| Mobile (< 640)  | **2**   |
| Tablet (640+)   | **2–3** |
| Laptop (1024+)  | **4**   |
| Widescreen      | **4** (ya 5-6 agar cards zyada hon) |

Rules:
1. **Mobile pe 2-column grid**, gap `0.75rem`.
2. Agar total cards **odd** hain (5, 7), to aakhri card ko `col-span-2` do taaki khaali jagah na bache.
3. **Numbers fluid**: value `clamp(1.25rem, 1rem + 1.5vw, 2rem)`, bold. Label `0.75rem–0.875rem`, muted par readable color.
4. **Bade numbers wrap/overflow na karein:** `truncate` ya `text-ellipsis`, aur `tabular-nums` ka use. Currency ke liye compact format (₹1.2L, 12.5K) mobile pe.
5. Icon chhota, card ke corner mein; text priority mein.
6. Cards ki **height barabar** (`h-full`), padding `0.75rem` mobile, `1.25rem` desktop.
7. Trend (+12%) chhota badge ke roop mein, green/red, text bhi sath (sirf colour pe depend nahi).

### Tailwind

```jsx
<div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
  {stats.map((s, i) => (
    <div
      key={s.label}
      className={`rounded-xl border bg-white p-3 sm:p-4 lg:p-5
        ${stats.length % 2 === 1 && i === stats.length - 1 ? 'col-span-2 md:col-span-1' : ''}`}
    >
      <p className="text-xs text-gray-600 sm:text-sm">{s.label}</p>
      <p className="mt-1 truncate text-xl font-bold tabular-nums text-gray-900 sm:text-2xl lg:text-3xl">
        {s.value}
      </p>
      {s.trend && <span className="text-xs font-medium text-green-700">{s.trend}</span>}
    </div>
  ))}
</div>
```

### Plain CSS (auto-fit alternative)

```css
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
  gap: 0.75rem;
}
```
`150px` min width mobile pe 2 columns deta hai (360px screen pe), aur badi screen pe apne aap zyada columns.

---

## 4. Baaki E-commerce Sections

### Category / Collection tiles
- Mobile 2 columns, laptop+ 4 columns (product grid jaisa). Image `aspect-square` ya `aspect-[4/5]`, `object-cover`.

### Product Detail Page
- **Mobile:** single column. Image gallery upar (swipe/carousel), title, price, size, buttons neeche.
- **Laptop+:** 2 columns (`lg:grid-cols-2`): left gallery, right details. Details side `lg:sticky lg:top-24`.
- Image gallery: main image `object-contain` (poora dikhe), thumbnails `object-cover`.
- **Mobile pe sticky bottom bar**: Add to Cart + Buy Now (`fixed bottom-0`), content ke neeche padding do taaki kuch chhupe nahi.

### Filters / Sort
- **Mobile:** filter ek button ke peeche drawer/bottom-sheet mein.
- **Laptop+:** left sidebar (`240–280px`), baaki jagah product grid. Sidebar ke saath bhi grid **4 columns** rahe: container `1440px` hone par cards `~270px` ke hote hain, theek hai.

### Cart
- **Mobile:** item cards stacked, order summary neeche (ya sticky bar).
- **Laptop+:** 2 columns (items `2fr`, summary `1fr` sticky).

### Horizontal scroll rows (Trending, Recently viewed)
- Mobile pe scroll-snap carousel: `flex overflow-x-auto snap-x snap-mandatory gap-3`, har card `w-[45%]` taaki agla card thoda jhalke.
- Laptop+ pe wahi 4-column grid.

### Tables (Admin orders, products)
- Mobile pe table ko `overflow-x-auto` wrapper mein rakho, ya rows ko cards bana do. Page ko horizontal scroll mat karne do.

---

## 5. Do / Don't

**Do**
- Mobile: product 2, stat 2. Laptop/desktop/widescreen: product 4.
- `minmax(0, 1fr)`, `aspect-ratio`, `line-clamp`, `sizes` prop.
- Cards equal height, price hamesha ek line mein.
- Tap targets 44px+.

**Don't**
- Widescreen pe 5-6 product columns (cards kheench jate hain, ya bahut chhote ho jate hain).
- Mobile pe product ko 1 column mein lambi list banana.
- Fixed `height` card/image pe (crop hota hai).
- Stat cards mobile pe full-width stack karna.
- `hover`-only actions (quick view, wishlist) jo mobile pe mil hi na paye.

---

## 6. Testing Checklist

Widths: **360, 390, 768, 1024, 1280, 1440, 1920, 2560**.

- [ ] Mobile (360/390) pe product grid **2 columns**, laptop se upar **4 columns**
- [ ] 1920 aur 2560 pe bhi 4 columns, cards stretch ya faint nahi
- [ ] Sabhi product images poori/sahi crop mein, kisi screen pe subject cut nahi
- [ ] Lambe product name 2 lines pe clamp, card ki height barabar
- [ ] Price kabhi wrap ya overflow nahi karta
- [ ] Stat cards mobile pe 2-column grid mein, odd card `col-span-2`
- [ ] Bade numbers (₹12,45,000) card se bahar nahi nikalte
- [ ] Mobile pe sticky Add to Cart bar content ko cover nahi karta
- [ ] Koi horizontal page scroll nahi

---

## 7. AI Assistant ke liye instruction (copy-paste)

> E-commerce UI `ECOMMERCE_RESPONSIVE_GUIDELINES.md` ke hisaab se banao. Product grid: mobile 2 columns, tablet 3, laptop/desktop/widescreen 4 (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`, `minmax(0,1fr)`). Stat cards mobile pe bhi 2-column grid mein rahein (odd last card `col-span-2`). Product images `aspect-ratio` + `object-cover`/`object-position` ke saath, crop na ho, aur `sizes` prop grid se match kare. Title 2 lines clamp, price ek line, buttons 44px+. Verify karo 360, 768, 1024, 1440, 1920, 2560 widths pe.
