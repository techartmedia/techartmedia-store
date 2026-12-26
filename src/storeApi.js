import { supabase } from './supabase';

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
  customerName,
  customerPhone,
  customerGstin,
  notes,
  paymentMethod,
  items
}) {
  const isPayOnDelivery = paymentMethod === 'Pay on Delivery / Credit';
  let totalEst = 0;
  for (const it of items) {
    const base = it.qty * Number(it.sell_price);
    const tax = base * (Number(it.tax_rate) / 100);
    totalEst += base + tax;
  }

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
    p_discount: 0,
    p_paid_amount: isPayOnDelivery ? 0 : +totalEst.toFixed(2),
    p_payment_method: isPayOnDelivery ? 'Credit' : paymentMethod,
    p_payment_reference: 'WEB-STORE',
    p_notes: notes || 'Online Store Order'
  });

  if (error) throw new Error(error.message);
  return data;
}

export function formatRs(val, symbol = '₹') {
  const num = Number(val) || 0;
  return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
