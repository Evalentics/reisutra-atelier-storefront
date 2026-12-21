# Custom orders: 50% advance and 50% at approval
How to take the two payments for a custom embroidery order with Shopify draft orders. The site
(custom order page, FAQ, shipping and refund policies) tells customers this flow from v2.4.

The flow customers see:
1. Share your idea on WhatsApp. We confirm the final price, and you pay a 50% advance.
2. We send the mockup on WhatsApp within 24 hours of the advance.
3. You approve the mockup and pay the remaining 50%. Stitching starts only after this.
4. We stitch and deliver within 7 to 10 days of approval. Shipping is free across India.

## Step 1: advance invoice (50%)
1. Shopify admin > Orders > Drafts > Create order.
2. Add the product **Custom Embroidery** with the agreed size, or add a custom item named after the
   design (for example "Custom pet portrait, oversized tee, size M").
3. Set the price to **the full agreed price**.
4. Add the customer (name, phone, email, address).
5. Under Payment, choose **Payment due later** (payment terms) and pick **Due on receipt**, or keep
   it simple with the deposit option if your admin shows "Request deposit": set it to 50%.
   If neither option is shown, use the alternative below.
6. Click **Send invoice**. The customer gets a checkout link by email; copy the link from the draft
   (More actions > Copy checkout link) and send it on WhatsApp as well.
7. When the customer pays, the draft becomes an order marked **Partially paid** (deposit) or
   **Paid** (alternative below).

**Alternative if your admin has no deposit option:** make two draft orders.
- Draft A: custom item "Advance (50%) for <design>", price = half of the agreed price.
- Draft B (at approval): custom item "Balance (50%) for <design>", price = the other half,
  shipping set to free. Note the order number of Draft A in Draft B's notes.
Mark draft A's item as not requiring shipping, so only order B is fulfilled.

## Step 2: mockup
Send the mockup on WhatsApp within 24 hours of the advance payment. Record the approval in the
order's notes or timeline ("Mockup approved on WhatsApp, <date>").

## Step 3: balance at approval (50%)
- Deposit order: open the order > **Collect payment** > **Send invoice**. Send the link on
  WhatsApp too. The order becomes **Paid** when the customer pays.
- Two-draft alternative: send Draft B's invoice.
Start stitching only after the balance is paid.

## Step 4: stitch and ship
Fulfil the order with the tracking number. The promise is delivery within 7 to 10 days of approval.

## Notes
- Shipping inside India is free, so set shipping to **Free shipping** on the draft. For an
  international customer, add the shipping rate shown in your shipping settings.
- Refunds: custom pieces are not refunded unless damaged or different from the approved design
  (see `docs/policies/return-exchange-refund.md`).
- Payment links from Razorpay (Razorpay dashboard > Payment Links) also work for the balance.
  Record the payment on the Shopify order with **Collect payment > Mark as paid** so the order
  shows the correct status.
