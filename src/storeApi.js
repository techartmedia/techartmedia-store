import { supabase } from './supabase';

export function calculateOrderFinancials(
  items,
  { shippingCharge = 0, discount = 0, shippingState = 'Maharashtra', sellerState = 'Maharashtra' } = {}
) {
  let subtotal = 0;
  let tax = 0;
  for (const item of items) {
    const qty = Number(item.qty) || 0;
    const price = Number(item.sell_price) || 0;
    const rate = Number(item.tax_rate) || 0;
    const base = +(qty * price).toFixed(2);
    const t = +(base * (rate / 100)).toFixed(2);
    subtotal += base;
    tax += t;
  }
  subtotal = +subtotal.toFixed(2);
  tax = +tax.toFixed(2);
  const shipping = Math.max(0, +(Number(shippingCharge) || 0).toFixed(2));
  const disc = Math.max(0, +(Number(discount) || 0).toFixed(2));
  const isInterState =
    shippingState && sellerState && shippingState.trim().toLowerCase() !== sellerState.trim().toLowerCase();

  const cgst = isInterState ? 0 : +(tax / 2).toFixed(2);
  const sgst = isInterState ? 0 : +(tax - cgst).toFixed(2);
  const igst = isInterState ? tax : 0;

  const grandTotal = Math.max(0, +(subtotal + tax + shipping - disc).toFixed(2));

  return {
    subtotal,
    tax,
    cgst,
    sgst,
    igst,
    isInterState,
    shipping,
    discount: disc,
    grandTotal
  };
}

export async function fetchStoreData() {
  const [compRes, setRes] = await Promise.all([
    supabase.from('components').select('*').order('id', { ascending: false }),
    supabase.from('settings').select('*')
  ]);

  if (compRes.error) throw new Error(compRes.error.message);
  const settings = {};
  for (const row of setRes.data || []) settings[row.key] = row.value;

  return {
    components: compRes.data || [],
    settings
  };
}

export async function placeStoreOrder({
  authUserId = null,
  customerName,
  customerPhone,
  customerEmail,
  customerGstin,
  shippingAddress,
  shippingCity,
  shippingState,
  shippingPincode,
  shippingMethod,
  shippingCharge,
  discount = 0,
  notes,
  paymentMethod,
  paymentReference = '',
  items
}) {
  const isPayOnDelivery = paymentMethod === 'Pay on Delivery / Credit';
  const fin = calculateOrderFinancials(items, { shippingCharge, discount, shippingState });

  const { data, error } = await supabase.rpc('create_erp_invoice', {
    p_customer_id: null,
    p_customer_name: customerName,
    p_customer_phone: customerPhone,
    p_customer_gstin: customerGstin || '',
    p_items: items.map((i) => ({
      component_id: i.id,
      qty: i.qty,
      unit_price: Number(i.sell_price),
      tax_rate: Number(i.tax_rate)
    })),
    p_discount: fin.discount,
    p_paid_amount: isPayOnDelivery ? 0 : fin.grandTotal,
    p_payment_method: isPayOnDelivery ? 'Pay on Delivery' : paymentMethod,
    p_payment_reference: paymentReference || 'WEB-STORE',
    p_notes: notes || 'Online Store Order',
    p_customer_email: customerEmail || '',
    p_shipping_address: shippingAddress || '',
    p_shipping_city: shippingCity || '',
    p_shipping_state: shippingState || '',
    p_shipping_pincode: shippingPincode || '',
    p_shipping_method: shippingMethod || 'Standard Courier',
    p_shipping_charge: fin.shipping,
    p_auth_user_id: authUserId || null
  });

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchUserOrders(userId, email) {
  if (!userId && !email) return [];
  let query = supabase
    .from('invoices')
    .select('*, invoice_items(*)')
    .order('created_at', { ascending: false });

  if (userId && email) {
    query = query.or(`auth_user_id.eq.${userId},customer_email.eq.${email}`);
  } else if (userId) {
    query = query.eq('auth_user_id', userId);
  } else {
    query = query.eq('customer_email', email);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function fetchOrders() {
  const { data, error } = await supabase
    .from('invoices')
    .select('*, invoice_items(*)')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function fetchPayments() {
  const { data, error } = await supabase
    .from('payments')
    .select('*, invoices(invoice_no, customer_name, customer_phone, status, order_status)')
    .order('id', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function recordOrderPayment(order, { amount, method, reference, notes }) {
  const { error } = await supabase.from('payments').insert({
    invoice_id: order.id,
    customer_id: order.customer_id || null,
    amount: Number(amount) || 0,
    method: method || order.payment_method || 'UPI',
    reference: reference || order.payment_reference || 'ADMIN-VERIFIED',
    notes: notes || `Payment verified for ${order.invoice_no}`
  });
  if (error) throw new Error(error.message);
}

export async function updateOrder(id, updates) {
  const { data, error } = await supabase
    .from('invoices')
    .update(updates)
    .eq('id', id)
    .select('*, invoice_items(*)')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function advanceOrderStatus(order, nextStatus, { note = '', courierName, trackingNumber } = {}) {
  const existingEvents = Array.isArray(order.order_events) ? order.order_events : [];
  const defaultNotes = {
    PLACED: 'Order placed',
    CONFIRMED: 'Order verified & confirmed',
    PACKED: 'Components packed & ESD-sealed',
    SHIPPED: trackingNumber ? `Dispatched (${trackingNumber})` : 'Dispatched via courier',
    DELIVERED: 'Delivered to customer',
    CANCELLED: 'Order cancelled & stock restored'
  };
  const newEvent = {
    status: nextStatus,
    note: note || defaultNotes[nextStatus] || `Status updated to ${nextStatus}`,
    timestamp: new Date().toISOString()
  };

  const patch = {
    order_status: nextStatus,
    order_events: [...existingEvents, newEvent]
  };
  if (courierName !== undefined) patch.courier_name = courierName;
  if (trackingNumber !== undefined) patch.tracking_number = trackingNumber;

  const updated = await updateOrder(order.id, patch);

  if (nextStatus === 'CANCELLED' && order.order_status !== 'CANCELLED') {
    for (const item of order.invoice_items || []) {
      const { data: comp } = await supabase
        .from('components')
        .select('id, stock_qty, cost_price')
        .eq('id', item.component_id)
        .single();
      if (comp) {
        const restored = Number(comp.stock_qty) + Number(item.qty);
        await supabase
          .from('components')
          .update({ stock_qty: restored, updated_at: new Date().toISOString() })
          .eq('id', comp.id);
        await supabase.from('stock_movements').insert({
          component_id: comp.id,
          type: 'IN',
          qty_change: Number(item.qty),
          balance_after: restored,
          unit_cost: comp.cost_price || 0,
          reference: order.invoice_no,
          notes: `Restored on cancellation of ${order.invoice_no}`
        });
      }
    }
  }

  return updated;
}

export async function upsertComponent(payload, id = null) {
  const row = {
    name: payload.name.trim(),
    sku: payload.sku.trim(),
    mpn: (payload.mpn || '').trim(),
    category: payload.category.trim() || 'Microcontrollers',
    manufacturer: (payload.manufacturer || '').trim(),
    package_type: (payload.package_type || '').trim(),
    bin_location: (payload.bin_location || '').trim(),
    unit: (payload.unit || 'pcs').trim(),
    cost_price: Number(payload.cost_price) || 0,
    sell_price: Number(payload.sell_price) || 0,
    tax_rate: Number(payload.tax_rate) ?? 18,
    stock_qty: Math.max(0, parseInt(payload.stock_qty, 10) || 0),
    min_stock: Math.max(0, parseInt(payload.min_stock, 10) || 5),
    is_active: payload.is_active !== false,
    image_url: (payload.image_url || '').trim(),
    notes: (payload.notes || '').trim(),
    updated_at: new Date().toISOString()
  };

  if (id) {
    const { data, error } = await supabase
      .from('components')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await supabase
    .from('components')
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function adjustComponentStock(comp, newQty, note = 'Admin stock adjustment') {
  const clamped = Math.max(0, parseInt(newQty, 10) || 0);
  const diff = clamped - Number(comp.stock_qty || 0);

  const { data, error } = await supabase
    .from('components')
    .update({ stock_qty: clamped, updated_at: new Date().toISOString() })
    .eq('id', comp.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (diff !== 0) {
    await supabase.from('stock_movements').insert({
      component_id: comp.id,
      type: diff > 0 ? 'IN' : 'OUT',
      qty_change: diff,
      balance_after: clamped,
      unit_cost: comp.cost_price || 0,
      reference: 'ADMIN-ADJ',
      notes: note
    });
  }
  return data;
}

export async function toggleComponentVisibility(comp) {
  const nextActive = comp.is_active === false;
  const { data, error } = await supabase
    .from('components')
    .update({ is_active: nextActive, updated_at: new Date().toISOString() })
    .eq('id', comp.id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteComponent(id) {
  const { error } = await supabase.from('components').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function uploadComponentImage(file) {
  const ext = (file.name.split('.').pop() || 'png').toLowerCase();
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('component-images')
    .upload(safeName, file, { upsert: false });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from('component-images').getPublicUrl(safeName);
  return data.publicUrl;
}

export function formatRs(val, symbol = '₹') {
  const num = Number(val) || 0;
  return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function fetchProjects(activeOnly = false) {
  let query = supabase.from('projects').select('*').order('id', { ascending: false });
  if (activeOnly) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function upsertProject(payload, id = null) {
  const row = {
    title: payload.title.trim(),
    category: (payload.category || 'Embedded & IoT').trim(),
    author: (payload.author || 'TechArtMedia Engineering').trim(),
    summary: (payload.summary || '').trim(),
    components_used: (payload.components_used || '').trim(),
    content: (payload.content || '').trim(),
    is_active: payload.is_active !== false
  };
  if (id) {
    const { data, error } = await supabase.from('projects').update(row).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data;
  }
  const { data, error } = await supabase.from('projects').insert(row).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteProject(id) {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function incrementProjectHits(project) {
  const nextHits = (Number(project.hits) || 0) + 1;
  await supabase.from('projects').update({ hits: nextHits }).eq('id', project.id);
}

export async function submitContactEnquiry({ name, email, phone, subject, message }) {
  const { data, error } = await supabase
    .from('contact_enquiries')
    .insert({
      name: name.trim(),
      email: email.trim(),
      phone: (phone || '').trim(),
      subject: (subject || 'General Enquiry').trim(),
      message: message.trim()
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchEnquiries() {
  const { data, error } = await supabase.from('contact_enquiries').select('*').order('id', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}
