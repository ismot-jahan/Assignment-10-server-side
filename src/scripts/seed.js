import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../modules/user/user.model.js";
import { Crop } from "../modules/crop/crop.model.js";
import { Batch } from "../modules/batch/batch.model.js";
import { Order } from "../modules/order/order.model.js";
import { Payment } from "../modules/payment/payment.model.js";

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seed() {
  await connectDB();

  const cropsData = [
    { name: "Himsagar Mango", category: "Fruit", season: "Summer", description: "GI-certified Rajshahi mango.", image: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=80" },
    { name: "Fazli Mango", category: "Fruit", season: "Summer", description: "Large fiberless mango.", image: "https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?auto=format&fit=crop&w=900&q=80" },
    { name: "Cauliflower", category: "Vegetable", season: "Winter", description: "Fresh Bogura winter cauliflower.", image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80" },
    { name: "Miniket Rice", category: "Rice & Grain", season: "Aman", description: "Aromatic parboiled rice.", image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80" },
    { name: "Rui Fish", category: "Fish", season: "Year-round", description: "Pond-raised Rohu.", image: "https://images.unsplash.com/photo-1498654200943-1088dd4438ae?auto=format&fit=crop&w=900&q=80" },
    { name: "Sundarbans Honey", category: "Honey & Dairy", season: "Spring", description: "Raw forest flower honey.", image: "https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=900&q=80" },
    { name: "Lal Teer Chili", category: "Spice", season: "Winter", description: "Sun-dried red chili.", image: "https://images.unsplash.com/photo-1526346698789-22fd84314424?auto=format&fit=crop&w=900&q=80" },
    { name: "Deshi Potato", category: "Vegetable", season: "Winter", description: "Crisp Rangpur potato.", image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&q=80" },
  ];

  const crops = [];
  for (const c of cropsData) {
    // $set (not $setOnInsert) so re-running the seed backfills image on existing crops.
    const doc = await Crop.findOneAndUpdate({ name: c.name }, { $set: c }, { upsert: true, new: true });
    crops.push(doc);
  }

  const operators = [
    { name: "Rafiqul Islam", email: "operator1@krishihaat.bd", role: "operator", district: "Rajshahi", farmName: "Padma Orchard", isVerified: true },
    { name: "Salma Khatun", email: "operator2@krishihaat.bd", role: "operator", district: "Bogura", farmName: "Karatoa Agro", isVerified: true },
  ];

  const buyers = [
    { name: "Nadia Rahman", email: "buyer1@krishihaat.bd", role: "user", district: "Dhaka", isVerified: false },
    { name: "Tanvir Ahmed", email: "buyer2@krishihaat.bd", role: "user", district: "Chattogram", isVerified: false },
  ];

  for (const u of [...operators, ...buyers]) {
    await User.findOneAndUpdate({ email: u.email }, { $setOnInsert: u }, { upsert: true });
  }

  const cropByName = Object.fromEntries(crops.map((c) => [c.name, c]));

  const batchesSpec = [
    { crop: "Himsagar Mango", title: "Rajshahi Himsagar Batch #1", district: "Rajshahi", harvestDate: daysFromNow(30), totalKg: 2000, availableKg: 1850, pricePerKg: 120, minOrderKg: 5, deliveryCharge: 150, status: "open", op: operators[0] },
    { crop: "Fazli Mango", title: "Chapainawabganj Fazli Harvest", district: "Chapainawabganj", harvestDate: daysFromNow(45), totalKg: 1500, availableKg: 1500, pricePerKg: 95, minOrderKg: 10, deliveryCharge: 180, status: "open", op: operators[0] },
    { crop: "Cauliflower", title: "Bogura Fresh Cauliflower", district: "Bogura", harvestDate: daysFromNow(18), totalKg: 800, availableKg: 600, pricePerKg: 45, minOrderKg: 5, deliveryCharge: 100, status: "open", op: operators[1] },
    { crop: "Miniket Rice", title: "Naogaon Miniket Pre-Order", district: "Naogaon", harvestDate: daysFromNow(60), totalKg: 5000, availableKg: 4500, pricePerKg: 68, minOrderKg: 25, deliveryCharge: 250, status: "open", op: operators[0] },
    { crop: "Rui Fish", title: "Mymensingh Pond Rui", district: "Mymensingh", harvestDate: daysFromNow(12), totalKg: 500, availableKg: 500, pricePerKg: 320, minOrderKg: 3, deliveryCharge: 160, status: "open", op: operators[1] },
    { crop: "Sundarbans Honey", title: "Khulna Raw Forest Honey", district: "Khulna", harvestDate: daysFromNow(25), totalKg: 300, availableKg: 240, pricePerKg: 850, minOrderKg: 1, deliveryCharge: 120, status: "open", op: operators[0] },
    { crop: "Lal Teer Chili", title: "Rangpur Sun-Dried Chili", district: "Rangpur", harvestDate: daysFromNow(40), totalKg: 600, availableKg: 600, pricePerKg: 260, minOrderKg: 2, deliveryCharge: 120, status: "open", op: operators[1] },
    { crop: "Deshi Potato", title: "Sold-Out Munshiganj Potato", district: "Munshiganj", harvestDate: daysFromNow(15), totalKg: 400, availableKg: 0, pricePerKg: 38, minOrderKg: 10, deliveryCharge: 100, status: "open", op: operators[1] },
    { crop: "Himsagar Mango", title: "Dispatched Early Mango Lot", district: "Rajshahi", harvestDate: daysFromNow(-5), totalKg: 1000, availableKg: 0, pricePerKg: 115, minOrderKg: 5, deliveryCharge: 150, status: "dispatched", op: operators[0] },
    { crop: "Cauliflower", title: "Delivered Winter Vegetable Lot", district: "Bogura", harvestDate: daysFromNow(-20), totalKg: 500, availableKg: 0, pricePerKg: 40, minOrderKg: 5, deliveryCharge: 100, status: "delivered", op: operators[1] },
  ];

  const seededBatches = [];
  for (const b of batchesSpec) {
    const crop = cropByName[b.crop];
    const doc = await Batch.findOneAndUpdate(
      { title: b.title },
      {
        // Backfill image on existing batches without touching other fields.
        $set: { image: crop.image || "" },
        $setOnInsert: {
          cropId: crop._id,
          cropName: crop.name,
          category: crop.category,
          title: b.title,
          description: `${crop.description} Direct farm pre-order from ${b.op.farmName}.`,
          district: b.district,
          harvestDate: b.harvestDate,
          totalKg: b.totalKg,
          availableKg: b.availableKg,
          pricePerKg: b.pricePerKg,
          minOrderKg: b.minOrderKg,
          deliveryCharge: b.deliveryCharge,
          status: b.status,
          operatorName: b.op.name,
          operatorEmail: b.op.email,
          farmName: b.op.farmName,
        },
      },
      { upsert: true, new: true }
    );
    seededBatches.push(doc);
  }

  const paidOrdersSpec = [
    { tranId: "KSH-SEED-001", batch: seededBatches[0], buyer: buyers[0], qty: 10, status: "confirmed" },
    { tranId: "KSH-SEED-002", batch: seededBatches[9], buyer: buyers[1], qty: 15, status: "delivered" },
  ];

  for (const o of paidOrdersSpec) {
    const totalAmount = o.qty * o.batch.pricePerKg + o.batch.deliveryCharge;
    const order = await Order.findOneAndUpdate(
      { tranId: o.tranId },
      {
        $setOnInsert: {
          batchId: o.batch._id,
          batchTitle: o.batch.title,
          cropName: o.batch.cropName,
          image: o.batch.image,
          harvestDate: o.batch.harvestDate,
          operatorEmail: o.batch.operatorEmail,
          farmName: o.batch.farmName,
          buyerName: o.buyer.name,
          buyerEmail: o.buyer.email,
          buyerPhone: "01700000000",
          deliveryAddress: "House 12, Road 4, Dhanmondi",
          deliveryDistrict: o.buyer.district,
          quantityKg: o.qty,
          pricePerKg: o.batch.pricePerKg,
          deliveryCharge: o.batch.deliveryCharge,
          totalAmount,
          status: o.status,
          paymentStatus: "paid",
          tranId: o.tranId,
        },
      },
      { upsert: true, new: true }
    );

    await Payment.findOneAndUpdate(
      { tranId: o.tranId },
      {
        $setOnInsert: {
          orderId: order._id,
          batchId: o.batch._id,
          tranId: o.tranId,
          valId: `VAL-${o.tranId}`,
          amount: totalAmount,
          currency: "BDT",
          status: "VALID",
          cardType: "BKASH-BKash",
          buyerEmail: o.buyer.email,
          operatorEmail: o.batch.operatorEmail,
          cropName: o.batch.cropName,
        },
      },
      { upsert: true }
    );
  }

  console.log("Seed complete.");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
