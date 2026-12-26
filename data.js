const { getSupabase, requireAdmin, readJsonBody, ALLOWED_STATUSES } = require('../_lib');

module.exports = async function handler(req, res) {
  if (!requireAdmin(req)) {
    return res.status(401).json({ error: 'Avtorizatsiya talab qilinadi.' });
  }

  const supabase = getSupabase();

  try {
    if (req.method === 'GET') {
      const [products, cargos, orders, logs] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('cargos').select('*').order('sort_order', { ascending: true }),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('order_logs').select('*').order('created_at', { ascending: false })
      ]);
      if (products.error) throw products.error;
      if (cargos.error) throw cargos.error;
      if (orders.error) throw orders.error;
      if (logs.error) throw logs.error;

      const logMap = new Map();
      for (const l of logs.data || []) {
        if (!logMap.has(l.order_id)) logMap.set(l.order_id, []);
        logMap.get(l.order_id).push(l);
      }

      return res.status(200).json({
        products: products.data || [],
        cargos: cargos.data || [],
        orders: (orders.data || []).map((o) => ({ ...o, logs: logMap.get(o.id) || [] }))
      });
    }

    const body = readJsonBody(req);
    const entity = String(body.entity || '');
    const action = String(body.action || '');
    const payload = body.payload || {};

    if (entity === 'product') {
      if (action === 'create') {
        const deliveryDays = [3, 4, 5, 15].includes(Number(payload.delivery_days)) ? Number(payload.delivery_days) : 5;
        const { data, error } = await supabase.from('products').insert({
          title: String(payload.title || '').trim(),
          category: String(payload.category || 'Elektronika').trim(),
          image_url: String(payload.image_url || '').trim(),
          base_price: Math.max(0, Number(payload.base_price) || 0),
          weight_kg: Math.max(0.05, Number(payload.weight_kg) || 0.5),
          extra_cargo_fee: Math.max(0, Number(payload.extra_cargo_fee) || 0),
          delivery_days: deliveryDays,
          description: String(payload.description || '').trim(),
          is_active: true
        }).select('*').single();
        if (error) throw error;
        return res.status(200).json({ product: data });
      }
      if (action === 'update' && payload.id) {
        const deliveryDays = [3, 4, 5, 15].includes(Number(payload.delivery_days)) ? Number(payload.delivery_days) : 5;
        const { data, error } = await supabase.from('products').update({
          title: String(payload.title || '').trim(),
          category: String(payload.category || 'Elektronika').trim(),
          image_url: String(payload.image_url || '').trim(),
          base_price: Math.max(0, Number(payload.base_price) || 0),
          weight_kg: Math.max(0.05, Number(payload.weight_kg) || 0.5),
          extra_cargo_fee: Math.max(0, Number(payload.extra_cargo_fee) || 0),
          delivery_days: deliveryDays,
          description: String(payload.description || '').trim(),
          is_active: payload.is_active !== false
        }).eq('id', payload.id).select('*').single();
        if (error) throw error;
        return res.status(200).json({ product: data });
      }
      if (action === 'delete' && payload.id) {
        const { error } = await supabase.from('products').delete().eq('id', payload.id);
        if (error) throw error;
        return res.status(200).json({ ok: true });
      }
    }

    if (entity === 'cargo') {
      if (action === 'update' && payload.id) {
        const { data, error } = await supabase.from('cargos').update({
          name: String(payload.name || '').trim(),
          price_per_kg: Math.max(0, Number(payload.price_per_kg) || 0),
          min_days: Math.max(1, Number(payload.min_days) || 3),
          max_days: Math.max(1, Number(payload.max_days) || 5),
          description: String(payload.description || '').trim(),
          is_active: payload.is_active !== false
        }).eq('id', payload.id).select('*').single();
        if (error) throw error;
        return res.status(200).json({ cargo: data });
      }
      if (action === 'create') {
        const code = String(payload.code || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!code) return res.status(400).json({ error: 'Kargo kodi kerak (masalan: ipost).' });
        const { data, error } = await supabase.from('cargos').insert({
          code,
          name: String(payload.name || code).trim(),
          price_per_kg: Math.max(0, Number(payload.price_per_kg) || 0),
          min_days: Math.max(1, Number(payload.min_days) || 3),
          max_days: Math.max(1, Number(payload.max_days) || 5),
          description: String(payload.description || '').trim(),
          is_active: true
        }).select('*').single();
        if (error) throw error;
        return res.status(200).json({ cargo: data });
      }
    }

    if (entity === 'order' && action === 'status' && payload.id) {
      const nextStatus = ALLOWED_STATUSES.includes(payload.status) ? payload.status : null;
      if (!nextStatus) return res.status(400).json({ error: 'Noto\'g\'ri status.' });
      const note = String(payload.note || '').trim();
      const { data, error } = await supabase.from('orders').update({
        status: nextStatus,
        updated_at: new Date().toISOString()
      }).eq('id', payload.id).select('*').single();
      if (error) throw error;
      if (note) {
        await supabase.from('order_logs').insert({
          order_id: payload.id,
          status: nextStatus,
          note
        });
      }
      return res.status(200).json({ order: data });
    }

    return res.status(400).json({ error: 'Noto\'g\'ri so\'rov.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server xatoligi' });
  }
};
