import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  try {
    // 1. Dapatkan data pembayaran dari Lynk.id
    let email = req.body.email;
    let status = req.body.status;

    if (req.body.data) {
      if (req.body.data.message_data && req.body.data.message_data.customer) {
        email = req.body.data.message_data.customer.email;
      }
      if (req.body.data.message_action) {
        status = req.body.data.message_action;
      }
    }

    // Jika ini adalah test ping dari Lynk.id (biasanya tidak mengirim email)
    if (!email) {
      return res.status(200).json({ success: true, message: 'Webhook connection active' });
    }

    if (status && status !== 'PAID' && status !== 'SUCCESS') {
      return res.status(200).json({ message: 'Ignore unpaid status: ' + status });
    }

    // 2. Generate License Key acak (Contoh format: STARTER-XXXX-XXXX-XXXX)
    const randomHex = () => Math.random().toString(16).substr(2, 4).toUpperCase();
    const licenseKey = `STARTER-${randomHex()}-${randomHex()}-${randomHex()}`;

    // 3. Simpan ke database Supabase
    const { data, error } = await supabase
      .from('licenses')
      .insert([{ license_key: licenseKey, buyer_email: email, max_activations: 1 }])
      .select();

    if (error) throw error;

    return res.status(200).json({ success: true, message: 'License generated successfully', licenseKey });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
