import { useState } from 'react';
import PromoBar from './components/PromoBar.jsx';
import Hero from './components/Hero.jsx';
import { TrustGrid, Pricing, Features, Experience, Description, SizeGuide, Warranty, WarrantyCard, Footer } from './components/Sections.jsx';
import Compare from './components/Compare.jsx';
import ShopCard from './components/ShopCard.jsx';
import Offers from './components/Offers.jsx';
import Reviews from './components/Reviews.jsx';
import { OtherProducts } from './components/Products.jsx';
import OrderForm from './components/OrderForm.jsx';
import OfferToast from './components/OfferToast.jsx';
import { scrollToOrder } from './utils.js';

export default function ProductPage({ product, products }) {
  const [orderOpen, setOrderOpen] = useState(false); // modal form đặt hàng mở từ nút ở header
  const [color, setColor] = useState(product.colors[0]?.id ?? '');
  const [size, setSize] = useState(product.sizes[Math.floor((product.sizes.length - 1) / 2)] ?? '');
  const [quantity, setQuantity] = useState((product.tiers.find((t) => t.best) ?? product.tiers[0])?.qty);

  const pickTier = (qty) => {
    setQuantity(qty);
    scrollToOrder();
  };

  return (
    <div className="app">
      <PromoBar product={product} products={products} onOrder={() => setOrderOpen(true)} />
      <main>
        <Hero product={product} />
        <TrustGrid product={product} />
        {/* Bảng gói 1-4 đôi đang ẩn: bỏ comment dòng dưới để hiện lại */}
        {/* <Pricing product={product} onPick={pickTier} /> */}
        <Experience product={product} />
        <Compare product={product} />
        <Offers product={product} />
        <Description product={product} />
        <Features product={product} />
        <SizeGuide product={product} />
        <Warranty product={product} />
        <OrderForm
          product={product}
          color={color}
          setColor={setColor}
          size={size}
          setSize={setSize}
          quantity={quantity}
          setQuantity={setQuantity}
        />
      {orderOpen && <OrderForm modal onClose={() => setOrderOpen(false)}
          product={product}
          color={color}
          setColor={setColor}
          size={size}
          setSize={setSize}
          quantity={quantity}
          setQuantity={setQuantity}
        />}
        <Reviews product={product} />
        <OtherProducts products={products} current={product.slug} />
        <ShopCard contact={product.contact} />
        <WarrantyCard product={product} />
      </main>
      <Footer product={product} />
      <OfferToast product={product} />
    </div>
  );
}
